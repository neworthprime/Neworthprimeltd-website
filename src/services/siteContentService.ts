import {
  ADMIN_USERNAME,
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAFF_ACCOUNTS,
  DESIGNATION_PRESETS,
  DivisionItem,
  FarmActivityPost,
  InquiryRecord,
  SiteSettingsData,
  STAFF_DOMAIN,
  StaffAccount,
  StaffAccountWritePayload,
  StaffDirectoryEntry,
  StaffMessage,
} from '../data/companyData';

export interface AuthUser {
  email: string;
  displayName: string;
  role: 'admin' | 'staff';
}

export interface AdminAuthStatus {
  initialized: boolean;
  envPasswordActive: boolean;
  username: string;
  maskedPhone: string;
  maskedEmail: string;
  smsConfigured: boolean;
  emailConfigured: boolean;
}

// Held strictly in JS memory (never written to localStorage or sessionStorage)
let activeBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  activeBearerToken = token;
}

export function getAuthToken(): string | null {
  return activeBearerToken;
}

async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    body?: unknown;
    requireAuth?: boolean;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.requireAuth !== false && activeBearerToken) {
    headers.Authorization = `Bearer ${activeBearerToken}`;
  }

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

// --- Admin & Staff Authentication ---

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/admin/auth-status', { requireAuth: false });
}

export async function bootstrapAdminAccount(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  const res = await apiRequest<{ token: string; user: AuthUser }>('/api/admin/bootstrap', {
    method: 'POST',
    body: { username, password },
    requireAuth: false,
  });
  setAuthToken(res.token);
  return res;
}

export async function loginAdminAccount(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  const res = await apiRequest<{ token: string; user: AuthUser }>('/api/admin/login', {
    method: 'POST',
    body: { username, password },
    requireAuth: false,
  });
  setAuthToken(res.token);
  return res;
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const res = await apiRequest<{ ok: boolean; token?: string }>('/api/admin/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
  if (res.token) {
    setAuthToken(res.token);
  }
}

export async function requestAdminPasswordReset(
  channel: 'sms' | 'email',
  target: string
): Promise<{ ok: boolean; message: string }> {
  return apiRequest<{ ok: boolean; message: string }>('/api/admin/reset/request', {
    method: 'POST',
    body: { channel, target },
    requireAuth: false,
  });
}

export async function confirmAdminPasswordReset(
  channel: 'sms' | 'email',
  code: string,
  newPassword: string
): Promise<{
  ok: boolean;
  token?: string;
  user?: AuthUser;
  envOverrideWarning?: string;
}> {
  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    user?: AuthUser;
    envOverrideWarning?: string;
  }>('/api/admin/reset/confirm', {
    method: 'POST',
    body: { channel, code, newPassword },
    requireAuth: false,
  });
  if (res.token) {
    setAuthToken(res.token);
  }
  return res;
}

export async function loginStaffMailbox(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser; mailbox: StaffDirectoryEntry }> {
  const res = await apiRequest<{
    token: string;
    user: AuthUser;
    mailbox: StaffDirectoryEntry;
  }>('/api/staff/login', {
    method: 'POST',
    body: { email, password },
    requireAuth: false,
  });
  setAuthToken(res.token);
  return res;
}

export function logoutSession(): void {
  setAuthToken(null);
}

export function isAdminAuthUser(user: AuthUser | null): boolean {
  return Boolean(user && user.role === 'admin' && user.email.toLowerCase() === ADMIN_USERNAME);
}

// --- Public Site Content & Divisions ---

export async function loadPublicSiteContent(): Promise<{
  settings: SiteSettingsData;
  divisions: DivisionItem[];
  fromCloud: boolean;
}> {
  try {
    const res = await apiRequest<{
      settings: SiteSettingsData;
      divisions: DivisionItem[];
    }>('/api/public/site-content', { requireAuth: false });
    return {
      settings: { ...DEFAULT_SITE_SETTINGS, ...(res.settings || {}) },
      divisions:
        Array.isArray(res.divisions) && res.divisions.length > 0
          ? res.divisions
          : DEFAULT_DIVISIONS,
      fromCloud: true,
    };
  } catch (error) {
    console.warn('Using default corporate profile until server settings are loaded.', error);
    return {
      settings: DEFAULT_SITE_SETTINGS,
      divisions: DEFAULT_DIVISIONS,
      fromCloud: false,
    };
  }
}

export async function saveSiteSettingsToCloud(settings: SiteSettingsData): Promise<void> {
  await apiRequest('/api/admin/site-settings', {
    method: 'PUT',
    body: settings,
  });
}

export async function saveDivisionToCloud(division: DivisionItem): Promise<void> {
  const safeId = division.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  await apiRequest(`/api/admin/divisions/${encodeURIComponent(safeId)}`, {
    method: 'PUT',
    body: division,
  });
}

export async function deleteDivisionFromCloud(divisionId: string): Promise<void> {
  await apiRequest(`/api/admin/divisions/${encodeURIComponent(divisionId)}`, {
    method: 'DELETE',
  });
}

export async function publishFullSiteToCloud(
  settings: SiteSettingsData,
  divisions: DivisionItem[]
): Promise<void> {
  await apiRequest('/api/admin/publish-all', {
    method: 'PUT',
    body: { siteSettings: settings, divisions },
  });
}

// --- Farm Activities Photo Gallery ---

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxWidth = 1100;
        const maxHeight = 825;
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const qualities = [0.78, 0.66, 0.54, 0.42];
        for (const q of qualities) {
          const dataUrl = canvas.toDataURL('image/jpeg', q);
          if (dataUrl.length <= 320000) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('Photo file is too large even after compression. Please pick a smaller photo.'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function loadFarmActivities(): Promise<{
  posts: FarmActivityPost[];
  fromCloud: boolean;
}> {
  try {
    const res = await apiRequest<{
      farmPosts: FarmActivityPost[];
    }>('/api/public/site-content', { requireAuth: false });
    if (Array.isArray(res.farmPosts) && res.farmPosts.length > 0) {
      return { posts: res.farmPosts, fromCloud: true };
    }
    return { posts: [], fromCloud: true };
  } catch (error) {
    console.warn('Using default Cake Farms activities until updates are loaded.', error);
    return { posts: DEFAULT_FARM_ACTIVITIES, fromCloud: false };
  }
}

export async function saveFarmActivity(post: FarmActivityPost): Promise<FarmActivityPost[]> {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `farm_${Date.now()}`;
  const res = await apiRequest<{ ok: boolean; posts: FarmActivityPost[] }>(
    `/api/admin/farm-activities/${encodeURIComponent(safeId)}`,
    {
      method: 'PUT',
      body: post,
    }
  );
  return res.posts;
}

export async function deleteFarmActivity(postId: string): Promise<FarmActivityPost[]> {
  const res = await apiRequest<{ ok: boolean; posts: FarmActivityPost[] }>(
    `/api/admin/farm-activities/${encodeURIComponent(postId)}`,
    {
      method: 'DELETE',
    }
  );
  return res.posts;
}

export async function seedDefaultFarmActivities(): Promise<FarmActivityPost[]> {
  const res = await apiRequest<{ ok: boolean; posts: FarmActivityPost[] }>(
    '/api/admin/farm-activities/seed',
    {
      method: 'POST',
    }
  );
  return res.posts;
}

// --- Customer Inquiries ---

export async function submitPublicInquiry(input: {
  name: string;
  organization: string;
  contact: string;
  division: string;
  message: string;
}): Promise<void> {
  await apiRequest('/api/public/inquiries', {
    method: 'POST',
    body: input,
    requireAuth: false,
  });
}

export async function loadAdminInquiries(): Promise<InquiryRecord[]> {
  const res = await apiRequest<{ inquiries: InquiryRecord[] }>('/api/admin/inquiries');
  return res.inquiries || [];
}

export async function updateInquiryStatus(
  id: string,
  status: 'new' | 'reviewed' | 'archived'
): Promise<void> {
  await apiRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status },
  });
}

export async function deleteInquiry(id: string): Promise<void> {
  await apiRequest(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Official @neworthprimeltd.com Staff Email System ---

export function sanitizeStaffHandle(rawHandle: string): string {
  const cleaned = rawHandle
    .trim()
    .toLowerCase()
    .replace(/@neworthprimeltd\.com$/i, '')
    .replace(/[^a-z0-9._-]/g, '');
  return cleaned.slice(0, 64);
}

export function buildOfficialEmail(handle: string): string {
  const clean = sanitizeStaffHandle(handle) || 'staff';
  return `${clean}@${STAFF_DOMAIN}`;
}

export function suggestHandleFromDesignation(designation: string): string {
  const trimmed = designation.trim();
  const preset = DESIGNATION_PRESETS.find(
    (p) => p.designation.toLowerCase() === trimmed.toLowerCase()
  );
  if (preset) return preset.defaultHandle;
  const slug = trimmed
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9\s]+/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join('.');
  return sanitizeStaffHandle(slug) || 'official';
}

export function suggestHandleFromName(displayName: string): string {
  const parts = displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'official';
  if (parts.length === 1) return sanitizeStaffHandle(parts[0]);
  return sanitizeStaffHandle(`${parts[0]}.${parts[parts.length - 1]}`);
}

export async function loadStaffDirectory(): Promise<StaffDirectoryEntry[]> {
  const res = await apiRequest<{ directory: StaffDirectoryEntry[] }>('/api/staff/directory');
  return res.directory || [];
}

export async function loadAllStaffAccountsForAdmin(): Promise<StaffAccount[]> {
  const res = await apiRequest<{ accounts: StaffAccount[] }>('/api/admin/staff-accounts');
  return res.accounts || [];
}

export async function saveStaffAccount(account: StaffAccountWritePayload): Promise<void> {
  const safeId =
    account.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `staff_${Date.now()}`;
  await apiRequest(`/api/admin/staff-accounts/${encodeURIComponent(safeId)}`, {
    method: 'PUT',
    body: account,
  });
}

export async function deleteStaffAccount(accountId: string): Promise<void> {
  await apiRequest(`/api/admin/staff-accounts/${encodeURIComponent(accountId)}`, {
    method: 'DELETE',
  });
}

export async function loadMyStaffMessages(): Promise<StaffMessage[]> {
  const res = await apiRequest<{ messages: StaffMessage[] }>('/api/staff/messages');
  return res.messages || [];
}

export async function sendStaffMessage(input: {
  fromEmail: string;
  toEmail: string;
  subject: string;
  body: string;
}): Promise<void> {
  await apiRequest('/api/staff/messages', {
    method: 'POST',
    body: input,
  });
}

export async function markStaffMessageRead(messageId: string, readByRecipient: boolean): Promise<void> {
  await apiRequest(`/api/staff/messages/${encodeURIComponent(messageId)}`, {
    method: 'PATCH',
    body: { readByRecipient },
  });
}

export async function toggleStaffMessageStar(messageId: string, starred: boolean): Promise<void> {
  await apiRequest(`/api/staff/messages/${encodeURIComponent(messageId)}`, {
    method: 'PATCH',
    body: { starred },
  });
}

export async function deleteStaffMessage(messageId: string): Promise<void> {
  await apiRequest(`/api/staff/messages/${encodeURIComponent(messageId)}`, {
    method: 'DELETE',
  });
}

export { DEFAULT_STAFF_ACCOUNTS };
