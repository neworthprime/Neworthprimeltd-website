import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
} from './src/data/companyData.ts';
import type {
  DivisionItem,
  FarmActivityPost,
  InquiryRecord,
  SiteSettingsData,
} from './src/data/companyData.ts';

interface StoredInquiry extends InquiryRecord {
  createdAtIso: string;
}

interface StoreData {
  siteSettings: SiteSettingsData;
  divisions: DivisionItem[];
  farmActivities: FarmActivityPost[];
  inquiries: StoredInquiry[];
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'neworth-store.json');
const TEMP_STORE_PATH = path.resolve(DATA_DIR, 'neworth-store.tmp.json');

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

function buildInitialStore(): StoreData {
  return {
    siteSettings: { ...DEFAULT_SITE_SETTINGS },
    divisions: DEFAULT_DIVISIONS.map((d) => ({ ...d, capabilities: [...d.capabilities] })),
    farmActivities: DEFAULT_FARM_ACTIVITIES.map((p) => ({ ...p })),
    inquiries: [],
  };
}

function loadStore(): StoreData {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const defaults = buildInitialStore();
  if (!fs.existsSync(STORE_PATH)) {
    saveStore(defaults);
    return defaults;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      siteSettings: defaults.siteSettings,
      divisions: defaults.divisions,
      farmActivities: defaults.farmActivities,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    saveStore(defaults);
    return defaults;
  }
}

function saveStore(store: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TEMP_STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(TEMP_STORE_PATH, STORE_PATH);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'Invalid JSON payload.' });
      return;
    }
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Request payload is too large.' });
      return;
    }
    next(err);
  });

  loadStore();

  // --- Public Site Content & Enquiries ---
  app.get('/api/public/site-content', (_req, res) => {
    const store = loadStore();
    const sortedDivisions = [...store.divisions].sort((a, b) => a.order - b.order);
    const sortedFarmPosts = [...store.farmActivities].sort((a, b) => a.sortOrder - b.sortOrder);
    res.json({
      settings: store.siteSettings,
      divisions: sortedDivisions,
      farmPosts: sortedFarmPosts,
    });
  });

  app.post('/api/public/inquiries', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`inquiry:${ip}`, 10, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many enquiries submitted. Please try again shortly.' });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
    const division =
      typeof body.division === 'string' && body.division.trim()
        ? body.division.trim()
        : 'General Corporate Enquiry';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const looksLikePhone = /^[+\d\s()-]{7,20}$/.test(contact);
    if ((!looksLikeEmail && !looksLikePhone) || contact.length > 140) {
      res.status(400).json({ error: 'Please provide a valid phone number or email address.' });
      return;
    }
    if (message.length < 10 || message.length > 2000) {
      res.status(400).json({ error: 'Enquiry details must be between 10 and 2000 characters.' });
      return;
    }

    const store = loadStore();
    const record: StoredInquiry = {
      id: `inq_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      name: name.slice(0, 120),
      organization: organization.slice(0, 140),
      contact: contact.slice(0, 140),
      division: division.slice(0, 120),
      message: message.slice(0, 2000),
      status: 'new',
      createdAtText: new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      createdAtIso: new Date().toISOString(),
    };

    store.inquiries.unshift(record);
    saveStore(store);
    res.status(201).json({ ok: true, id: record.id });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // --- Vite Dev Middleware or Static Production Build ---
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Neworth Prime Limited server listening on http://0.0.0.0:${PORT}`);
  });
  server.on('error', (error) => {
    console.error('Server failed to start:', error);
    process.exitCode = 1;
  });
}

void startServer();
