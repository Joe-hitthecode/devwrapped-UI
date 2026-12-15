import type { DevProfile, FeedPerson } from './sample-data';
import type { GlobeEntry } from './globe-data';

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, '');

export type GitHubProfile = DevProfile & {
  avatarUrl: string;
  bio: string;
  followers: number;
  following: number;
  publicRepos: number;
};

type Narration = Pick<DevProfile, 'persona' | 'personaLine' | 'roasts' | 'quest' | 'aiGenerated'>;

export interface GlobeResponse {
  stats: { developers: number; commits: number; projects: number; topCountry: string | null };
  countries: { country: string; commits: number; developers: number }[];
  devs: GlobeEntry[];
  leaderboard: (Pick<GlobeEntry, 'handle' | 'name' | 'country' | 'commits'> & { rank: number })[];
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!backendUrl) {
    throw new ApiError(0, 'Dev Wrapped is missing its backend URL. Set NEXT_PUBLIC_BACKEND_URL and rebuild.');
  }

  const headers = new Headers(options.headers);
  if (options.body) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${backendUrl}/api/${path}`, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(25000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, typeof data?.error === 'string' ? data.error : 'The service returned an error.');
  }
  if (data === null) throw new Error('The service returned an unreadable response.');
  return data as T;
}

export function fetchProfile(handle: string, signal: AbortSignal) {
  return request<GitHubProfile>(`profile/${encodeURIComponent(handle)}`, { signal, cache: 'no-store' });
}

export function fetchNarration(handle: string, signal: AbortSignal) {
  return request<Narration>('narrate', { method: 'POST', body: JSON.stringify({ handle }), signal });
}

export function publishWrap(handle: string) {
  return request<{ ownerToken: string }>('wraps', { method: 'POST', body: JSON.stringify({ handle }) });
}

export function fetchFeed(signal: AbortSignal) {
  return request<FeedPerson[]>('feed?limit=12', { signal, cache: 'no-store' });
}

export function fetchGlobe(signal: AbortSignal) {
  // Use a fresh cache key so a view reopened after a pin change cannot show an old pin.
  return request<GlobeResponse>(`globe?updated=${Date.now()}`, { signal, cache: 'no-store' });
}

export type TopLanguageResult =
  | { kind: 'ok'; topLanguage: string | null; languages: { language: string; devs: number }[]; totalDevs: number }
  | { kind: 'error'; status: number | 0; message: string };

const TOP_LANGUAGE_TIMEOUT_MS = 10_000;

export async function getTopLanguage(limit = 5, signal?: AbortSignal): Promise<TopLanguageResult> {
  const size = Math.min(25, Math.max(1, Math.trunc(limit) || 5));
  const timeout = AbortSignal.timeout(TOP_LANGUAGE_TIMEOUT_MS);
  const unreadable: TopLanguageResult = { kind: 'error', status: 0, message: 'The language data was unreadable.' };
  try {
    const data = await request<unknown>(`top-language?limit=${size}`, {
      cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    }) as { topLanguage?: unknown; languages?: unknown; totalDevs?: unknown };
    if (!Array.isArray(data.languages)) return unreadable;
    const languages: { language: string; devs: number }[] = [];
    for (const item of data.languages as { language?: unknown; devs?: unknown }[]) {
      if (!item || typeof item.language !== 'string' || typeof item.devs !== 'number'
        || !Number.isInteger(item.devs) || item.devs < 0) return unreadable;
      languages.push({ language: item.language, devs: item.devs });
    }
    const totalDevs = typeof data.totalDevs === 'number' && Number.isInteger(data.totalDevs) && data.totalDevs >= 0
      ? data.totalDevs : languages.reduce((sum, item) => sum + item.devs, 0);
    return {
      kind: 'ok',
      topLanguage: typeof data.topLanguage === 'string' ? data.topLanguage : languages[0]?.language ?? null,
      languages,
      totalDevs,
    };
  } catch (error) {
    if (signal?.aborted) throw error; // unmounted: caller ignores
    if (timeout.aborted) return { kind: 'error', status: 0, message: 'The request timed out.' };
    return error instanceof ApiError
      ? { kind: 'error', status: error.status, message: error.message }
      : { kind: 'error', status: 0, message: 'Could not load top languages.' };
  }
}

export function putGlobeEntry(handle: string, country: string, token: string) {
  return request<{ handle: string; country: string; rank: number }>('globe/entry', {
    method: 'PUT',
    body: JSON.stringify({ handle, country }),
    headers: { 'X-Owner-Token': token },
  });
}

export function deleteGlobeEntry(handle: string, token: string) {
  return request<{ removed: true }>(`globe/entry?handle=${encodeURIComponent(handle)}`, {
    method: 'DELETE',
    headers: { 'X-Owner-Token': token },
  });
}

export function apiMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.status === 429 ? 'GitHub’s rate limit was reached. Try again in a few minutes.' : error.message;
  }
  if (error instanceof Error && error.name === 'TimeoutError') return 'The request timed out. Try again.';
  return fallback;
}

const ownerTokenKey = (handle: string) => `dev-wrapped-owner-token:${handle.toLowerCase()}`;

export function loadOwnerToken(handle: string) {
  try {
    return localStorage.getItem(ownerTokenKey(handle));
  } catch {
    return null;
  }
}

export function storeOwnerToken(handle: string, token: string | null) {
  try {
    if (token) localStorage.setItem(ownerTokenKey(handle), token);
    else localStorage.removeItem(ownerTokenKey(handle));
    return true;
  } catch {
    return false;
  }
}
