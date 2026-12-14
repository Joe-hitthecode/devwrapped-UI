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

type Narration = Pick<DevProfile, 'personaLine' | 'roasts' | 'quest'>;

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
  return request<GitHubProfile>(`profile/${encodeURIComponent(handle)}`, { signal });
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
