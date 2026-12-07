import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAFF_ACCOUNTS,
  isSafeAssetUrl,
  isSafePhotoOrAssetUrl,
  STAFF_DOMAIN,
  upgradeLegacyPhotoPath,
} from './src/data/companyData.ts';
import type {
  DivisionItem,
  FarmActivityPost,
  InquiryRecord,
  SiteSettingsData,
  StaffAccount,
  StaffMessage,
} from './src/data/companyData.ts';

interface StoredStaffAccount extends StaffAccount {
  passwordHash?: string;
  tokenVersion?: number;
}

interface StoredInquiry extends InquiryRecord {
  createdAtIso: string;
}

interface StoredStaffMessage extends StaffMessage {
  createdAtIso: string;
}

interface AdminAuthState {
  passwordHash: string;
  tokenVersion: number;
  updatedAt: string | null;
}

interface StoreData {
  siteSettings: SiteSettingsData;
  divisions: DivisionItem[];
  farmActivities: FarmActivityPost[];
  inquiries: StoredInquiry[];
  staffAccounts: StoredStaffAccount[];
  staffMessages: StoredStaffMessage[];
  adminAuth: AdminAuthState;
}

interface SessionPayload {
  sub: string;
  role: 'admin' | 'staff';
  email: string;
  displayName: string;
  tokenVersion: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  session?: SessionPayload;
}

interface PendingOtp {
  channel: 'sms' | 'email';
  codeHash: string;
  expiresAt: number;
  attemptsRemaining: number;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'neworth-store.json');
const TEMP_STORE_PATH = path.resolve(DATA_DIR, 'neworth-store.tmp.json');

const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'admin@neworthprimeltd.com').trim().toLowerCase();
const ADMIN_RECOVERY_PHONE = normalizeGhanaPhone(process.env.ADMIN_RECOVERY_PHONE || '+233243002250');
const ADMIN_RECOVERY_EMAIL = (process.env.ADMIN_RECOVERY_EMAIL || 'charles.entsuah@live.com')
  .trim()
  .toLowerCase();

const SESSION_SECRET = process.env.AUTH_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;

let pendingResetOtp: PendingOtp | null = null;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function normalizeGhanaPhone(raw: string): string {
  const trimmed = raw.trim().replace(/^±/, '+').replace(/[\s\-()]/g, '');
  if (trimmed.startsWith('+233')) return trimmed;
  if (trimmed.startsWith('233')) return `+${trimmed}`;
  if (trimmed.startsWith('0') && trimmed.length === 10) return `+233${trimmed.slice(1)}`;
  return trimmed;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function isAdminInitialized(store: StoreData): boolean {
  return Boolean(getEnvAdminPassword() || store.adminAuth.passwordHash);
}

function verifyAdminPassword(password: string, store: StoreData): boolean {
  const envPass = getEnvAdminPassword();
  if (envPass) {
    return timingSafeStringEqual(password, envPass);
  }
  if (!store.adminAuth.passwordHash) return false;
  return verifyPasswordHash(password, store.adminAuth.passwordHash);
}

function maskPhone(phone: string): string {
  const normalized = normalizeGhanaPhone(phone);
  if (normalized.length < 7) return '••••••';
  return `${normalized.slice(0, 4)} ••• ••• ${normalized.slice(-4)}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '•••@•••';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}••••••@${domain}`;
}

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

function createSignedToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySignedToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'staff') return null;
    if (typeof parsed.email !== 'string' || typeof parsed.tokenVersion !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildInitialStore(): StoreData {
  return {
    siteSettings: { ...DEFAULT_SITE_SETTINGS },
    divisions: DEFAULT_DIVISIONS.map((d) => ({ ...d, capabilities: [...d.capabilities] })),
    farmActivities: DEFAULT_FARM_ACTIVITIES.map((p) => ({ ...p })),
    inquiries: [],
    staffAccounts: DEFAULT_STAFF_ACCOUNTS.map((acc) => ({
      ...acc,
      tokenVersion: 1,
    })),
    staffMessages: [],
    adminAuth: {
      passwordHash: '',
      tokenVersion: 1,
      updatedAt: null,
    },
  };
}

function loadStore(): StoreData {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildInitialStore();
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const defaults = buildInitialStore();
    const mergedSiteSettings: SiteSettingsData = {
      ...defaults.siteSettings,
      ...(parsed.siteSettings || {}),
    };
    mergedSiteSettings.heroPhoto = upgradeLegacyPhotoPath(mergedSiteSettings.heroPhoto);

    const loadedDivisions =
      Array.isArray(parsed.divisions) && parsed.divisions.length > 0
        ? parsed.divisions.map((div) => ({
            ...div,
            photo: upgradeLegacyPhotoPath(String(div.photo || '')),
          }))
        : defaults.divisions;

    const loadedFarmActivities = Array.isArray(parsed.farmActivities)
      ? parsed.farmActivities.map((act) => ({
          ...act,
          photoUrl: upgradeLegacyPhotoPath(String(act.photoUrl || '')),
        }))
      : defaults.farmActivities;

    return {
      siteSettings: mergedSiteSettings,
      divisions: loadedDivisions,
      farmActivities: loadedFarmActivities,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      staffAccounts:
        Array.isArray(parsed.staffAccounts) && parsed.staffAccounts.length > 0
          ? parsed.staffAccounts.map((acc) => ({
              id: String(acc.id || ''),
              handle: String(acc.handle || ''),
              email: String(acc.email || ''),
              displayName: String(acc.displayName || ''),
              title: String(acc.title || ''),
              division: String(acc.division || ''),
              active: Boolean(acc.active),
              passwordHash: typeof acc.passwordHash === 'string' ? acc.passwordHash : undefined,
              tokenVersion: typeof acc.tokenVersion === 'number' ? acc.tokenVersion : 1,
            }))
          : defaults.staffAccounts,
      staffMessages: Array.isArray(parsed.staffMessages) ? parsed.staffMessages : [],
      adminAuth: {
        passwordHash: parsed.adminAuth?.passwordHash || '',
        tokenVersion:
          typeof parsed.adminAuth?.tokenVersion === 'number' ? parsed.adminAuth.tokenVersion : 1,
        updatedAt: parsed.adminAuth?.updatedAt || null,
      },
    };
  } catch {
    const initial = buildInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TEMP_STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(TEMP_STORE_PATH, STORE_PATH);
}

function toPublicStaffAccount(acc: StoredStaffAccount): StaffAccount {
  return {
    id: acc.id,
    handle: acc.handle,
    email: acc.email,
    displayName: acc.displayName,
    title: acc.title,
    division: acc.division,
    active: acc.active,
    hasPassword: Boolean(acc.passwordHash) || acc.email.toLowerCase() === ADMIN_USERNAME,
  };
}

function sanitizeSettingsInput(input: Partial<SiteSettingsData>, current: SiteSettingsData): SiteSettingsData {
  const str = (val: unknown, fallback: string, maxLen: number) =>
    typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;

  const heroPhoto =
    typeof input.heroPhoto === 'string' && isSafeAssetUrl(input.heroPhoto)
      ? upgradeLegacyPhotoPath(input.heroPhoto).slice(0, 600)
      : current.heroPhoto;
  const mainLogo =
    typeof input.mainLogo === 'string' && isSafeAssetUrl(input.mainLogo)
      ? input.mainLogo.trim().slice(0, 600)
      : current.mainLogo;

  const priorities = Array.isArray(input.strategicPriorities)
    ? input.strategicPriorities
        .map((x) => (typeof x === 'string' ? x.trim() : ''))
        .filter(Boolean)
        .slice(0, 10)
    : current.strategicPriorities;

  return {
    companyName: str(input.companyName, current.companyName, 120),
    shortName: str(input.shortName, current.shortName, 80),
    welcomeGreeting: str(input.welcomeGreeting, current.welcomeGreeting, 140),
    heroHeadline: str(input.heroHeadline, current.heroHeadline, 220),
    heroSubheadline: str(input.heroSubheadline, current.heroSubheadline, 500),
    heroPhoto,
    mainLogo,
    tagline: str(input.tagline, current.tagline, 200),
    vision: str(input.vision, current.vision, 600),
    mission: str(input.mission, current.mission, 600),
    footprintTitle: str(input.footprintTitle, current.footprintTitle, 200),
    footprintSummary: str(input.footprintSummary, current.footprintSummary, 600),
    centralRegionTitle: str(input.centralRegionTitle, current.centralRegionTitle, 120),
    centralRegionSummary: str(input.centralRegionSummary, current.centralRegionSummary, 400),
    greaterAccraTitle: str(input.greaterAccraTitle, current.greaterAccraTitle, 120),
    greaterAccraSummary: str(input.greaterAccraSummary, current.greaterAccraSummary, 400),
    registrationNo: str(input.registrationNo, current.registrationNo, 60),
    tin: str(input.tin, current.tin, 60),
    companyType: str(input.companyType, current.companyType, 80),
    incorporatedDate: str(input.incorporatedDate, current.incorporatedDate, 60),
    registeredIn: str(input.registeredIn, current.registeredIn, 80),
    isicCode: str(input.isicCode, current.isicCode, 180),
    registeredAddress: str(input.registeredAddress, current.registeredAddress, 250),
    digitalAddress: str(input.digitalAddress, current.digitalAddress, 40),
    postalAddress: str(input.postalAddress, current.postalAddress, 120),
    email: str(input.email, current.email, 120),
    primaryPhoneDisplay: str(input.primaryPhoneDisplay, current.primaryPhoneDisplay, 40),
    primaryPhoneRaw:
      (typeof input.primaryPhoneRaw === 'string'
        ? input.primaryPhoneRaw.replace(/[^\d]/g, '').slice(0, 30)
        : current.primaryPhoneRaw) || '233244100909',
    secondaryPhoneDisplay: str(input.secondaryPhoneDisplay, current.secondaryPhoneDisplay, 40),
    secondaryPhoneRaw:
      (typeof input.secondaryPhoneRaw === 'string'
        ? input.secondaryPhoneRaw.replace(/[^\d]/g, '').slice(0, 30)
        : current.secondaryPhoneRaw) || '233559194142',
    founderName: str(input.founderName, current.founderName, 120),
    founderRole: str(input.founderRole, current.founderRole, 120),
    founderBio: str(input.founderBio, current.founderBio, 500),
    secretaryName: str(input.secretaryName, current.secretaryName, 120),
    secretaryRole: str(input.secretaryRole, current.secretaryRole, 120),
    secretaryBio: str(input.secretaryBio, current.secretaryBio, 500),
    estateAcreageLabel: str(input.estateAcreageLabel, current.estateAcreageLabel, 40),
    estateAcreageDesc: str(input.estateAcreageDesc, current.estateAcreageDesc, 120),
    strategicPriorities: priorities.length > 0 ? priorities : current.strategicPriorities,
  };
}

function sanitizeDivisionInput(id: string, input: Partial<DivisionItem>): DivisionItem {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `division-${Date.now()}`;
  const str = (val: unknown, fallback: string, maxLen: number) =>
    typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;
  const capabilities = Array.isArray(input.capabilities)
    ? input.capabilities
        .map((c) => (typeof c === 'string' ? c.trim() : ''))
        .filter(Boolean)
        .slice(0, 12)
    : ['Core service operations'];

  return {
    id: safeId,
    order: typeof input.order === 'number' && Number.isFinite(input.order) ? Math.max(0, Math.min(100, input.order)) : 1,
    index: str(input.index, '01', 10),
    name: str(input.name, 'Business Division', 120),
    shortName: str(input.shortName, 'Division', 60),
    sector: str(input.sector, 'Operations', 120),
    location: str(input.location, 'Accra', 120),
    region: str(input.region, 'Greater Accra, Ghana', 120),
    tagline: str(input.tagline, 'Dependable Service.', 180),
    logo:
      typeof input.logo === 'string' && isSafeAssetUrl(input.logo)
        ? input.logo.trim().slice(0, 600)
        : DEFAULT_SITE_SETTINGS.mainLogo,
    photo:
      typeof input.photo === 'string' && isSafeAssetUrl(input.photo)
        ? upgradeLegacyPhotoPath(input.photo).slice(0, 600)
        : DEFAULT_SITE_SETTINGS.heroPhoto,
    photoAlt: str(input.photoAlt, str(input.name, 'Neworth Prime Division', 120), 240),
    summary: str(input.summary, 'Division operations overview.', 700),
    keyMetricLabel: str(input.keyMetricLabel, 'Operations', 80),
    keyMetricValue: str(input.keyMetricValue, 'Ghana', 120),
    capabilities: capabilities.length > 0 ? capabilities : ['Core service delivery'],
  };
}

function sanitizeFarmPostInput(id: string, input: Partial<FarmActivityPost>): FarmActivityPost {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `farm_${Date.now()}`;
  const validCategories: FarmActivityPost['category'][] = [
    'Pineapple Cultivation',
    'Livestock & Animal Care',
    'Harvest & Processing',
    'General Farm Update',
  ];
  const category =
    typeof input.category === 'string' &&
    validCategories.includes(input.category as FarmActivityPost['category'])
      ? (input.category as FarmActivityPost['category'])
      : 'General Farm Update';

  const photoUrl =
    typeof input.photoUrl === 'string' && isSafePhotoOrAssetUrl(input.photoUrl)
      ? upgradeLegacyPhotoPath(input.photoUrl).slice(0, 350000)
      : DEFAULT_FARM_ACTIVITIES[0].photoUrl;

  const str = (val: unknown, fallback: string, maxLen: number) =>
    typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;

  return {
    id: safeId,
    title: str(input.title, 'Farm Activity Update', 140),
    category,
    activityDate: str(input.activityDate, 'Recent', 40),
    location: str(input.location, 'Agona Asafo Odumase, Central Region', 120),
    caption: str(input.caption, 'Modernized field operations update from Cake Farms.', 600),
    photoUrl,
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? Math.max(0, Math.min(1000, input.sortOrder))
        : 1,
    updatedAtText: new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
}

function extractBearerSession(req: AuthenticatedRequest, store: StoreData): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const payload = verifySignedToken(token);
  if (!payload) return null;

  if (payload.role === 'admin') {
    if (payload.email !== ADMIN_USERNAME) return null;
    if (payload.tokenVersion !== store.adminAuth.tokenVersion) return null;
    return payload;
  }

  const staff = store.staffAccounts.find(
    (s) => s.email.toLowerCase() === payload.email.toLowerCase() && s.active
  );
  if (!staff) return null;
  if ((staff.tokenVersion || 1) !== payload.tokenVersion) return null;
  return payload;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const store = loadStore();
  const session = extractBearerSession(req, store);
  if (!session || session.role !== 'admin') {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  req.session = session;
  next();
}

function requireStaffOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const store = loadStore();
  const session = extractBearerSession(req, store);
  if (!session) {
    res.status(401).json({ error: 'Official staff or administrator sign-in required.' });
    return;
  }
  req.session = session;
  next();
}

async function sendTwilioSms(toPhone: string, code: string): Promise<boolean> {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const from = (process.env.TWILIO_FROM_NUMBER || '').trim();
  if (!sid || !token || !from) return false;

  const body = new URLSearchParams({
    To: toPhone,
    From: from,
    Body: `Neworth Prime Limited Admin Password Reset Code: ${code}. Expires in 10 minutes. Do not share this code.`,
  });

  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  return response.ok;
}

async function sendResendEmail(toEmail: string, code: string): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return false;
  const from =
    (process.env.RESET_EMAIL_FROM || '').trim() ||
    'Neworth Prime Security <onboarding@resend.dev>';

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [toEmail],
      subject: 'Neworth Prime Limited — Admin Password Reset Code',
      text: `Your Neworth Prime Limited administrator password reset code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this reset, please disregard this message.`,
    }),
  });
  return response.ok;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure initial persistent store exists on startup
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

    const body = req.body as Record<string, unknown>;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const organization = typeof body?.organization === 'string' ? body.organization.trim() : '';
    const contact = typeof body?.contact === 'string' ? body.contact.trim() : '';
    const division = typeof body?.division === 'string' ? body.division.trim() : 'General Corporate Enquiry';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (contact.length < 5 || contact.length > 140) {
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

  // --- Admin Authentication & Password Recovery ---
  app.get('/api/admin/auth-status', (_req, res) => {
    const store = loadStore();
    const smsConfigured = Boolean(
      process.env.TWILIO_ACCOUNT_SID?.trim() &&
        process.env.TWILIO_AUTH_TOKEN?.trim() &&
        process.env.TWILIO_FROM_NUMBER?.trim()
    );
    const emailConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

    res.json({
      initialized: isAdminInitialized(store),
      envPasswordActive: Boolean(getEnvAdminPassword()),
      username: ADMIN_USERNAME,
      maskedPhone: maskPhone(ADMIN_RECOVERY_PHONE),
      maskedEmail: maskEmail(ADMIN_RECOVERY_EMAIL),
      smsConfigured,
      emailConfigured,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const store = loadStore();
    if (isAdminInitialized(store)) {
      res.status(409).json({ error: 'Administrator credentials are already initialized.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (username !== ADMIN_USERNAME) {
      res.status(400).json({ error: `Administrator username must be ${ADMIN_USERNAME}.` });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    store.adminAuth.passwordHash = hashPassword(password);
    store.adminAuth.tokenVersion += 1;
    store.adminAuth.updatedAt = new Date().toISOString();
    saveStore(store);

    const token = createSignedToken({
      sub: 'admin',
      role: 'admin',
      email: ADMIN_USERNAME,
      displayName: 'Site Administrator',
      tokenVersion: store.adminAuth.tokenVersion,
    });

    res.json({
      token,
      user: {
        email: ADMIN_USERNAME,
        displayName: 'Site Administrator',
        role: 'admin',
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
      return;
    }

    const store = loadStore();
    if (!isAdminInitialized(store)) {
      res.status(409).json({ error: 'Administrator account must be activated first.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!timingSafeStringEqual(username, ADMIN_USERNAME) || !verifyAdminPassword(password, store)) {
      res.status(401).json({ error: 'Invalid administrator username or password.' });
      return;
    }

    const token = createSignedToken({
      sub: 'admin',
      role: 'admin',
      email: ADMIN_USERNAME,
      displayName: 'Site Administrator',
      tokenVersion: store.adminAuth.tokenVersion,
    });

    res.json({
      token,
      user: {
        email: ADMIN_USERNAME,
        displayName: 'Site Administrator',
        role: 'admin',
      },
    });
  });

  app.post('/api/admin/change-password', requireAdmin, (req: AuthenticatedRequest, res) => {
    if (getEnvAdminPassword()) {
      res.status(400).json({
        error:
          'Password is currently controlled by the ADMIN_PASSWORD environment secret. Update ADMIN_PASSWORD in project Secrets to change it.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    const store = loadStore();
    if (!verifyAdminPassword(currentPassword, store)) {
      res.status(401).json({ error: 'Current administrator password is incorrect.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    store.adminAuth.passwordHash = hashPassword(newPassword);
    store.adminAuth.tokenVersion += 1;
    store.adminAuth.updatedAt = new Date().toISOString();
    saveStore(store);

    const token = createSignedToken({
      sub: 'admin',
      role: 'admin',
      email: ADMIN_USERNAME,
      displayName: 'Site Administrator',
      tokenVersion: store.adminAuth.tokenVersion,
    });

    res.json({ ok: true, token });
  });

  app.post('/api/admin/reset/request', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-reset-req:${ip}`, 5, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many password reset requests. Please try again later.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const channel = body?.channel === 'sms' || body?.channel === 'email' ? body.channel : null;
    const target = typeof body?.target === 'string' ? body.target.trim() : '';

    if (!channel || !target) {
      res.status(400).json({ error: 'Select SMS or Email and enter the matching recovery contact.' });
      return;
    }

    if (channel === 'sms') {
      const normalized = normalizeGhanaPhone(target);
      if (!timingSafeStringEqual(normalized, ADMIN_RECOVERY_PHONE)) {
        res.status(400).json({ error: 'Phone number does not match the registered SMS recovery number.' });
        return;
      }
    } else {
      const normalized = target.toLowerCase();
      if (!timingSafeStringEqual(normalized, ADMIN_RECOVERY_EMAIL)) {
        res.status(400).json({ error: 'Email address does not match the registered recovery email.' });
        return;
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    pendingResetOtp = {
      channel,
      codeHash: hashPassword(otp),
      expiresAt: Date.now() + OTP_TTL_MS,
      attemptsRemaining: 5,
    };

    try {
      const sent =
        channel === 'sms'
          ? await sendTwilioSms(ADMIN_RECOVERY_PHONE, otp)
          : await sendResendEmail(ADMIN_RECOVERY_EMAIL, otp);

      if (!sent) {
        pendingResetOtp = null;
        res.status(503).json({
          error:
            channel === 'sms'
              ? 'SMS delivery is not configured on this server yet. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER in project Secrets.'
              : 'Email delivery is not configured on this server yet. Add RESEND_API_KEY (and optional RESET_EMAIL_FROM) in project Secrets.',
        });
        return;
      }

      res.json({
        ok: true,
        message:
          channel === 'sms'
            ? `Verification code sent via SMS to ${maskPhone(ADMIN_RECOVERY_PHONE)}.`
            : `Verification code sent via email to ${maskEmail(ADMIN_RECOVERY_EMAIL)}.`,
      });
    } catch {
      pendingResetOtp = null;
      res.status(502).json({ error: 'Unable to dispatch verification code right now. Please try again.' });
    }
  });

  app.post('/api/admin/reset/confirm', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-reset-confirm:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many verification attempts. Request a new code later.' });
      return;
    }

    if (!pendingResetOtp || pendingResetOtp.expiresAt <= Date.now()) {
      pendingResetOtp = null;
      res.status(400).json({ error: 'Verification code has expired. Please request a new code.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Enter the 6-digit verification code.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }

    pendingResetOtp.attemptsRemaining -= 1;
    const isCodeValid = verifyPasswordHash(code, pendingResetOtp.codeHash);
    if (!isCodeValid) {
      if (pendingResetOtp.attemptsRemaining <= 0) {
        pendingResetOtp = null;
        res.status(400).json({ error: 'Too many incorrect codes. Please request a fresh code.' });
        return;
      }
      res.status(400).json({ error: 'Incorrect verification code.' });
      return;
    }

    pendingResetOtp = null;
    const store = loadStore();
    store.adminAuth.passwordHash = hashPassword(newPassword);
    store.adminAuth.tokenVersion += 1;
    store.adminAuth.updatedAt = new Date().toISOString();
    saveStore(store);

    if (getEnvAdminPassword()) {
      res.status(200).json({
        ok: true,
        envOverrideWarning:
          'Password hash updated, but ADMIN_PASSWORD is still set in environment Secrets and takes precedence until updated there.',
      });
      return;
    }

    const token = createSignedToken({
      sub: 'admin',
      role: 'admin',
      email: ADMIN_USERNAME,
      displayName: 'Site Administrator',
      tokenVersion: store.adminAuth.tokenVersion,
    });

    res.json({
      ok: true,
      token,
      user: {
        email: ADMIN_USERNAME,
        displayName: 'Site Administrator',
        role: 'admin',
      },
    });
  });

  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const session = extractBearerSession(req, store);
    if (!session) {
      res.status(401).json({ error: 'Session expired or not signed in.' });
      return;
    }
    res.json({
      user: {
        email: session.email,
        displayName: session.displayName,
        role: session.role,
      },
    });
  });

  // --- Admin Site Content Management ---
  app.put('/api/admin/site-settings', requireAdmin, (req, res) => {
    const store = loadStore();
    store.siteSettings = sanitizeSettingsInput(
      (req.body || {}) as Partial<SiteSettingsData>,
      store.siteSettings
    );
    saveStore(store);
    res.json({ ok: true, settings: store.siteSettings });
  });

  app.put('/api/admin/divisions/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    const division = sanitizeDivisionInput(
      String(req.params.id || ''),
      (req.body || {}) as Partial<DivisionItem>
    );
    const idx = store.divisions.findIndex((d) => d.id === division.id);
    if (idx >= 0) {
      store.divisions[idx] = division;
    } else {
      store.divisions.push(division);
    }
    store.divisions.sort((a, b) => a.order - b.order);
    saveStore(store);
    res.json({ ok: true, divisions: store.divisions });
  });

  app.delete('/api/admin/divisions/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    if (store.divisions.length <= 1) {
      res.status(400).json({ error: 'At least one division must remain on the website.' });
      return;
    }
    store.divisions = store.divisions.filter((d) => d.id !== String(req.params.id || ''));
    saveStore(store);
    res.json({ ok: true, divisions: store.divisions });
  });

  app.put('/api/admin/publish-all', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      siteSettings?: Partial<SiteSettingsData>;
      divisions?: Partial<DivisionItem>[];
    };
    const store = loadStore();
    if (body.siteSettings) {
      store.siteSettings = sanitizeSettingsInput(body.siteSettings, store.siteSettings);
    }
    if (Array.isArray(body.divisions) && body.divisions.length > 0) {
      store.divisions = body.divisions
        .slice(0, 25)
        .map((d) => sanitizeDivisionInput(String(d.id || `div-${Date.now()}`), d))
        .sort((a, b) => a.order - b.order);
    }
    saveStore(store);
    res.json({ ok: true, settings: store.siteSettings, divisions: store.divisions });
  });

  // --- Admin-Only Farm Activities ---
  app.put('/api/admin/farm-activities/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    const post = sanitizeFarmPostInput(
      String(req.params.id || ''),
      (req.body || {}) as Partial<FarmActivityPost>
    );
    const idx = store.farmActivities.findIndex((p) => p.id === post.id);
    if (idx >= 0) {
      store.farmActivities[idx] = post;
    } else {
      store.farmActivities.push(post);
    }
    store.farmActivities.sort((a, b) => a.sortOrder - b.sortOrder);
    saveStore(store);
    res.json({ ok: true, posts: store.farmActivities });
  });

  app.delete('/api/admin/farm-activities/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    store.farmActivities = store.farmActivities.filter((p) => p.id !== String(req.params.id || ''));
    saveStore(store);
    res.json({ ok: true, posts: store.farmActivities });
  });

  app.post('/api/admin/farm-activities/seed', requireAdmin, (_req, res) => {
    const store = loadStore();
    store.farmActivities = DEFAULT_FARM_ACTIVITIES.map((p) => ({ ...p }));
    saveStore(store);
    res.json({ ok: true, posts: store.farmActivities });
  });

  // --- Admin Enquiries ---
  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ inquiries: store.inquiries });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const status = (req.body as Record<string, unknown>)?.status;
    if (status !== 'new' && status !== 'reviewed' && status !== 'archived') {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }
    const store = loadStore();
    const target = store.inquiries.find((i) => i.id === String(req.params.id || ''));
    if (!target) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    target.status = status;
    saveStore(store);
    res.json({ ok: true });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    store.inquiries = store.inquiries.filter((i) => i.id !== String(req.params.id || ''));
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Admin Staff Accounts Management ---
  app.get('/api/admin/staff-accounts', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ accounts: store.staffAccounts.map(toPublicStaffAccount) });
  });

  app.put('/api/admin/staff-accounts/:id', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const rawHandle = typeof body.handle === 'string' ? body.handle : '';
    const cleanHandle = rawHandle
      .trim()
      .toLowerCase()
      .replace(/@neworthprimeltd\.com$/i, '')
      .replace(/[^a-z0-9._-]/g, '')
      .slice(0, 64);

    if (cleanHandle.length < 2) {
      res.status(400).json({ error: `Handle must be at least 2 characters before @${STAFF_DOMAIN}.` });
      return;
    }

    const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 120) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const division = typeof body.division === 'string' ? body.division.trim().slice(0, 120) : '';
    const active = typeof body.active === 'boolean' ? body.active : true;
    const password = typeof body.password === 'string' ? body.password : '';

    if (displayName.length < 2 || title.length < 2 || division.length < 2) {
      res.status(400).json({ error: 'Display name, designation, and division are required.' });
      return;
    }
    if (password && (password.length < 8 || password.length > 128)) {
      res.status(400).json({ error: 'Staff mailbox password must be between 8 and 128 characters.' });
      return;
    }

    const safeId =
      String(req.params.id || '')
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 128) || `staff_${Date.now()}`;

    const store = loadStore();
    const existingIdx = store.staffAccounts.findIndex((s) => s.id === safeId);
    const existing = existingIdx >= 0 ? store.staffAccounts[existingIdx] : null;

    const updated: StoredStaffAccount = {
      id: safeId,
      handle: cleanHandle,
      email: `${cleanHandle}@${STAFF_DOMAIN}`,
      displayName,
      title,
      division,
      active,
      passwordHash: password ? hashPassword(password) : existing?.passwordHash,
      tokenVersion: password ? (existing?.tokenVersion || 1) + 1 : existing?.tokenVersion || 1,
    };

    if (existingIdx >= 0) {
      store.staffAccounts[existingIdx] = updated;
    } else {
      store.staffAccounts.push(updated);
    }

    saveStore(store);
    res.json({ ok: true, account: toPublicStaffAccount(updated) });
  });

  app.delete('/api/admin/staff-accounts/:id', requireAdmin, (req, res) => {
    const targetId = String(req.params.id || '');
    if (targetId === 'admin-office') {
      res.status(400).json({ error: 'The primary administrator mailbox cannot be deleted.' });
      return;
    }
    const store = loadStore();
    store.staffAccounts = store.staffAccounts.filter((s) => s.id !== targetId);
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Staff Mail Sign-In & Messaging ---
  app.post('/api/staff/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`staff-login:${ip}`, 15, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait and try again.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    const store = loadStore();

    // Allow Admin to sign into Staff Mail with admin@neworthprimeltd.com too
    if (timingSafeStringEqual(email, ADMIN_USERNAME)) {
      if (!isAdminInitialized(store) || !verifyAdminPassword(password, store)) {
        res.status(401).json({ error: 'Invalid official email or password.' });
        return;
      }
      const token = createSignedToken({
        sub: 'admin',
        role: 'admin',
        email: ADMIN_USERNAME,
        displayName: 'Site Administrator',
        tokenVersion: store.adminAuth.tokenVersion,
      });
      const adminEntry =
        store.staffAccounts.find((s) => s.email.toLowerCase() === ADMIN_USERNAME) ||
        toPublicStaffAccount(store.staffAccounts[0]);
      res.json({
        token,
        user: { email: ADMIN_USERNAME, displayName: 'Site Administrator', role: 'admin' },
        mailbox: adminEntry,
      });
      return;
    }

    const staff = store.staffAccounts.find(
      (s) => s.email.toLowerCase() === email && s.active && s.passwordHash
    );
    if (!staff || !staff.passwordHash || !verifyPasswordHash(password, staff.passwordHash)) {
      res.status(401).json({ error: 'Invalid @neworthprimeltd.com email or password.' });
      return;
    }

    const token = createSignedToken({
      sub: staff.id,
      role: 'staff',
      email: staff.email.toLowerCase(),
      displayName: staff.displayName,
      tokenVersion: staff.tokenVersion || 1,
    });

    res.json({
      token,
      user: {
        email: staff.email,
        displayName: staff.displayName,
        role: 'staff',
      },
      mailbox: toPublicStaffAccount(staff),
    });
  });

  app.get('/api/staff/directory', requireStaffOrAdmin, (_req, res) => {
    const store = loadStore();
    const directory = store.staffAccounts
      .filter((s) => s.active)
      .map(({ id, handle, email, displayName, title, division, active }) => ({
        id,
        handle,
        email,
        displayName,
        title,
        division,
        active,
      }));
    res.json({ directory });
  });

  app.get('/api/staff/messages', requireStaffOrAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const session = req.session!;
    if (session.role === 'admin') {
      res.json({ messages: store.staffMessages });
      return;
    }
    const mine = store.staffMessages.filter(
      (m) =>
        m.toEmail.toLowerCase() === session.email.toLowerCase() ||
        m.fromEmail.toLowerCase() === session.email.toLowerCase()
    );
    res.json({ messages: mine });
  });

  app.post('/api/staff/messages', requireStaffOrAdmin, (req: AuthenticatedRequest, res) => {
    const session = req.session!;
    const body = (req.body || {}) as Record<string, unknown>;
    const store = loadStore();

    const requestedFrom =
      typeof body.fromEmail === 'string' ? body.fromEmail.trim().toLowerCase() : session.email;
    const effectiveFrom = session.role === 'admin' ? requestedFrom : session.email.toLowerCase();

    if (!/^[a-z0-9._-]+@neworthprimeltd\.com$/.test(effectiveFrom)) {
      res.status(400).json({ error: 'Invalid sender @neworthprimeltd.com address.' });
      return;
    }

    const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim().toLowerCase() : '';
    if (!/^[a-z0-9._-]+@neworthprimeltd\.com$/.test(toEmail)) {
      res.status(400).json({ error: 'Select a valid @neworthprimeltd.com recipient.' });
      return;
    }

    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const messageBody = typeof body.body === 'string' ? body.body.trim() : '';
    if (subject.length < 2 || subject.length > 200) {
      res.status(400).json({ error: 'Subject must be between 2 and 200 characters.' });
      return;
    }
    if (messageBody.length < 2 || messageBody.length > 4000) {
      res.status(400).json({ error: 'Message body must be between 2 and 4000 characters.' });
      return;
    }

    const fromEntry = store.staffAccounts.find(
      (s) => s.email.toLowerCase() === effectiveFrom
    );
    const toEntry = store.staffAccounts.find((s) => s.email.toLowerCase() === toEmail);

    const record: StoredStaffMessage = {
      id: `mail_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      fromEmail: effectiveFrom,
      fromName: fromEntry?.displayName || session.displayName,
      toEmail,
      toName: toEntry?.displayName || toEmail,
      subject,
      body: messageBody,
      readByRecipient: false,
      starred: false,
      createdAtText: new Date().toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtIso: new Date().toISOString(),
    };

    store.staffMessages.unshift(record);
    saveStore(store);
    res.status(201).json({ ok: true, message: record });
  });

  app.patch('/api/staff/messages/:id', requireStaffOrAdmin, (req: AuthenticatedRequest, res) => {
    const session = req.session!;
    const store = loadStore();
    const target = store.staffMessages.find((m) => m.id === String(req.params.id || ''));
    if (!target) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    if (
      session.role !== 'admin' &&
      target.toEmail.toLowerCase() !== session.email.toLowerCase() &&
      target.fromEmail.toLowerCase() !== session.email.toLowerCase()
    ) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    if (typeof body.readByRecipient === 'boolean') {
      target.readByRecipient = body.readByRecipient;
    }
    if (typeof body.starred === 'boolean') {
      target.starred = body.starred;
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.delete('/api/staff/messages/:id', requireAdmin, (req, res) => {
    const store = loadStore();
    store.staffMessages = store.staffMessages.filter((m) => m.id !== String(req.params.id || ''));
    saveStore(store);
    res.json({ ok: true });
  });

  // --- Vite Dev Middleware or Static Production Build ---
  if (process.env.NODE_ENV !== 'production') {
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Neworth Prime Limited server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
