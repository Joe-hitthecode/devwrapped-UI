import type { GameProfile, StatsPeriod } from './gitroulette';

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 15_000;

const GENERIC_ERROR = 'Could not reach GitHub right now. Please try again.';
const TIMEOUT_ERROR = 'GitHub took too long to respond. Please try again.';
const UNREADABLE = 'The service returned an unreadable response. Please try again.';

export type GameApiResult =
  | { kind: 'profile'; profile: GameProfile; statsPeriod?: StatsPeriod }
  | { kind: 'miss'; username?: string }
  | { kind: 'error'; status: number | 0; message: string; retryable: boolean };

type ApiError = Extract<GameApiResult, { kind: 'error' }>;

const fail = (status: number, message: string, retryable = true): ApiError =>
  ({ kind: 'error', status, message, retryable });

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

function parseProfile(raw: unknown, period: unknown): GameApiResult {
  const p = raw as Record<string, unknown> | null;
  if (!p || typeof p !== 'object') return fail(502, UNREADABLE);
  const { username, name, bio, avatarUrl, createdAt } = p;
  if (typeof username !== 'string' || !username || typeof avatarUrl !== 'string' || typeof createdAt !== 'string') {
    return fail(502, UNREADABLE);
  }
  const { followers, following, publicRepos, commits, starredRepos, contributions } = p;
  if (!isCount(followers) || !isCount(following) || !isCount(publicRepos)
    || !isCount(commits) || !isCount(starredRepos) || !isCount(contributions)) {
    return fail(502, UNREADABLE); // never score a malformed number
  }
  const range = period as Partial<StatsPeriod> | null;
  const statsPeriod = range && typeof range.from === 'string' && typeof range.to === 'string'
    ? { from: range.from, to: range.to } : undefined;
  const profile: GameProfile = {
    username,
    name: typeof name === 'string' && name ? name : username,
    bio: typeof bio === 'string' ? bio : '',
    avatarUrl, createdAt, followers, following, publicRepos, commits, starredRepos, contributions, statsPeriod,
  };
  return { kind: 'profile', profile, statsPeriod };
}

async function get(path: string, signal?: AbortSignal): Promise<GameApiResult> {
  if (!BASE_URL) {
    return fail(0, 'DevRoulette is missing its backend URL. Set NEXT_PUBLIC_BACKEND_URL and rebuild.', false);
  }
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    const response = await fetch(`${BASE_URL}${path}`, { method: 'GET', cache: 'no-store', signal: combined });
    let body: Record<string, unknown> | null = null;
    try {
      const json: unknown = await response.json();
      body = json && typeof json === 'object' ? json as Record<string, unknown> : null;
    } catch {
      if (timeout.aborted) return fail(504, TIMEOUT_ERROR);
    }
    if (!response.ok) {
      const message = typeof body?.error === 'string' && body.error ? body.error : GENERIC_ERROR;
      return fail(response.status, message, response.status !== 400 && response.status !== 404);
    }
    if (!body) return fail(response.status || 502, UNREADABLE);
    if (body.valid === false) {
      return { kind: 'miss', username: typeof body.username === 'string' && body.username ? body.username : undefined };
    }
    if (body.valid !== true) return fail(502, UNREADABLE);
    return parseProfile(body.profile, body.statsPeriod);
  } catch (error) {
    if (signal?.aborted) throw error; // superseded or unmounted: the caller discards it
    return timeout.aborted ? fail(504, TIMEOUT_ERROR) : fail(0, GENERIC_ERROR);
  }
}

/** One draw per call. Never cached, never retried. Rejects only if `signal` aborts. */
export const drawRandomUser = (signal?: AbortSignal) => get('/api/game/random-user', signal);

/** Manual lookup. Trims input; 400/404 come back as non-retryable errors. */
export const lookupUser = (username: string, signal?: AbortSignal) =>
  get(`/api/game/user/${encodeURIComponent(username.trim())}`, signal);
