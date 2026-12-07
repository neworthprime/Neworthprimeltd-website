import {
  DEFAULT_DIVISIONS,
  DEFAULT_FARM_ACTIVITIES,
  DEFAULT_SITE_SETTINGS,
  DivisionItem,
  FarmActivityPost,
  SiteSettingsData,
} from '../data/companyData';

async function apiRequest<T>(
  url: string,
  options: {
    method?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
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

export async function loadPublicSiteContent(): Promise<{
  settings: SiteSettingsData;
  divisions: DivisionItem[];
}> {
  try {
    const res = await apiRequest<{
      settings: SiteSettingsData;
      divisions: DivisionItem[];
    }>('/api/public/site-content');
    return {
      settings: { ...DEFAULT_SITE_SETTINGS, ...(res.settings || {}) },
      divisions:
        Array.isArray(res.divisions) && res.divisions.length > 0
          ? res.divisions
          : DEFAULT_DIVISIONS,
    };
  } catch (error) {
    console.warn('Using default corporate profile until server settings are loaded.', error);
    return {
      settings: DEFAULT_SITE_SETTINGS,
      divisions: DEFAULT_DIVISIONS,
    };
  }
}

export async function loadFarmActivities(): Promise<{
  posts: FarmActivityPost[];
}> {
  try {
    const res = await apiRequest<{
      farmPosts: FarmActivityPost[];
    }>('/api/public/site-content');
    if (Array.isArray(res.farmPosts) && res.farmPosts.length > 0) {
      return { posts: res.farmPosts };
    }
    return { posts: [] };
  } catch (error) {
    console.warn('Using default Cake Farms activities until updates are loaded.', error);
    return { posts: DEFAULT_FARM_ACTIVITIES };
  }
}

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
  });
}
