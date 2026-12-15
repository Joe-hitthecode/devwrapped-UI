import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { DEVS, type FeedPerson } from '../lib/sample-data';
import type { GitHubProfile } from '../lib/devwrapped-api';
import { vibeForPersona } from '../lib/music';
import { drawShareCard, shareCaption } from '../lib/share-card';

// Set an isolated origin before loading the API clients. All requests use test fixtures.
process.env.NEXT_PUBLIC_BACKEND_URL = 'https://test.invalid';
const persona = 'The Midnight Architect of Distributed Systems and Impossibly Small Optimizations';
const profile = { ...DEVS.torvalds, persona, personaLine: 'A custom description.', aiGenerated: true,
  developerId: 'developer', topRepoId: 'repository', followers: 543 };
const entry: FeedPerson = { ...profile, handle: undefined, line: profile.personaLine };
const game = { valid: true, profile: { username: profile.handle, name: profile.name,
  avatarUrl: 'https://example.invalid/avatar', createdAt: '2018-01-01', followers: 543,
  following: 1, publicRepos: 12, commits: 42, starredRepos: 7, contributions: 92 } };

test('saved profiles are fetched afresh and never re-narrated', async (t) => {
  const { loadWrap } = await import('../lib/wrap-profile');
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(profile));
  const shown: GitHubProfile[] = [];
  for (let i = 0; i < 2; i++) {
    await loadWrap(profile.handle, new AbortController().signal, (p) => shown.push(p));
  }
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(shown, [profile, profile]);
  assert.ok(fetch.mock.calls.every(({ arguments: [url, options] }) =>
    String(url).endsWith('/api/profile/torvalds') && options?.cache === 'no-store'));
  assert.equal(vibeForPersona(persona), vibeForPersona(persona));
  assert.ok(vibeForPersona('constructor').bpm);
});

test('one background retry updates only narration, preserving stats and IDs', async (t) => {
  const { loadWrap } = await import('../lib/wrap-profile');
  const shown: GitHubProfile[] = [];
  const fetch = t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (!url.endsWith('/narrate')) return Response.json({ ...profile, aiGenerated: false });
    assert.equal(shown.length, 1);
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(String(options.body)), { handle: profile.handle });
    return Response.json({ ...profile, commits: -1, developerId: 'bad', persona: 'New persona', quest: 'Ship today' });
  });
  await loadWrap(profile.handle, new AbortController().signal, (p) => shown.push(p));
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual(shown[1], { ...profile, persona: 'New persona', quest: 'Ship today' });
});

test('failed, incomplete or cancelled retries leave the first result intact', async (t) => {
  const { loadWrap } = await import('../lib/wrap-profile');
  for (const mode of ['error', 'incomplete', 'aborted']) {
    const controller = new AbortController();
    const shown: GitHubProfile[] = [];
    const fallback = { ...profile, aiGenerated: false };
    const fetch = t.mock.method(globalThis, 'fetch', async (url: string) => {
      if (!url.endsWith('/narrate')) return Response.json(fallback);
      if (mode === 'error') throw Error('offline');
      if (mode === 'aborted') controller.abort();
      return Response.json(mode === 'incomplete' ? { aiGenerated: true } : profile);
    });
    await loadWrap(profile.handle, controller.signal, (p) => shown.push(p));
    assert.equal(fetch.mock.callCount(), 2);
    assert.deepEqual(shown, [fallback]);
    fetch.mock.restore();
  }
});

test('Surprise me skips a game miss and opens the drawn GitHub account', async (t) => {
  const { loadWrap } = await import('../lib/wrap-profile');
  const paths: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    paths.push(new URL(url).pathname);
    return Response.json(paths.length === 1 ? { valid: false } : paths.length === 2 ? game : profile);
  });
  await loadWrap(null, new AbortController().signal, (p) => assert.equal(p.handle, profile.handle));
  assert.deepEqual(paths, ['/api/game/random-user', '/api/game/random-user', '/api/profile/torvalds']);
});

test('feed identity rejects ambiguous names and shares lookups across duplicate handles', async (t) => {
  const { feedHandle, enrichFeed } = await import('../lib/feed-profiles');
  const other = { ...profile, handle: 'other' };
  assert.equal(feedHandle(entry, [profile, other]), undefined);
  assert.equal(feedHandle(entry, [profile, { ...other, commits: 0 }]), profile.handle);
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(game));
  let result: FeedPerson[] = [];
  await enrichFeed([{ ...entry, handle: profile.handle }, { ...entry, username: 'Torvalds' }],
    new AbortController().signal, undefined, (items) => { result = items; });
  assert.equal(fetch.mock.callCount(), 1);
  assert.ok(result.length === 2 && result.every((p) => p.github?.followers === 543 &&
    p.github.avatarUrl === game.profile.avatarUrl && p.commits === profile.commits && p.persona === persona));
});

test('both image sizes and captions use the selected roast and full persona', () => {
  for (const intensity of ['gentle', 'honest', 'savage'] as const) {
    for (const format of ['portrait', 'square'] as const) {
      const text: string[] = [];
      const context = new Proxy({
        fillText: (line: string) => text.push(line),
        measureText: (line: string) => ({ width: line.length * 16 }),
      }, { get: (target, key) => Reflect.get(target, key) ?? (() => ({ addColorStop() {} })) });
      drawShareCard({ getContext: () => context } as unknown as HTMLCanvasElement, profile, intensity, format);
      assert.ok(text.join(' ').includes(persona));
      assert.ok(text.join(' ').includes(profile.roasts[intensity]));
      assert.ok(shareCaption(profile, intensity).includes(persona));
    }
  }
});

test('unlisted featured developers get public images before globe and game requests finish', async (t) => {
  const { feedHandle, enrichFeed } = await import('../lib/feed-profiles');
  const linus = { ...entry, color: '#FF6EB1', commits: 3808 };
  const evan = { ...entry, name: 'Evan You', initials: 'EY', color: '#3DDC97', topRepo: 'void' };
  const andrew = { ...entry, name: 'Andrew Clark', initials: 'AC', color: '#D9FF4A', topRepo: 'next.js' };
  assert.equal(feedHandle({ ...linus, handle: 'another' }, []), 'another');
  assert.equal(feedHandle({ ...linus, color: '#3DDC97' }, []), undefined);
  assert.equal(feedHandle({ ...linus, initials: 'XX' }, []), undefined);
  const snapshots: FeedPerson[][] = [];
  t.mock.method(globalThis, 'fetch', async () => { throw Error('offline'); });
  await enrichFeed([linus, evan, andrew, { ...entry, name: 'Someone else' }],
    new AbortController().signal, undefined, (items) => snapshots.push(items));
  assert.deepEqual(snapshots[0].map((item) => item.handle), ['torvalds', 'yyx990803', 'acdlite', undefined]);
});
