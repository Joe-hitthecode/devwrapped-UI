import { fetchGlobe, type GlobeResponse } from './devwrapped-api';
import { lookupUser } from './gameApi';
import type { DevProfile, FeedPerson } from './sample-data';

type Identity = Pick<DevProfile, 'handle' | 'name' | 'initials' | 'color' | 'commits'>;

export function feedHandle(item: FeedPerson, people: Identity[]) {
  const direct = item.handle || item.username;
  if (direct) return direct;
  // Older feed responses omit handles. Never match a display name alone.
  const matches = people.filter((p) => p.name === item.name && p.initials === item.initials &&
    p.commits === item.commits && p.color === item.color);
  const handles = new Set(matches.map((p) => p.handle.toLowerCase()));
  if (handles.size === 1) return matches[0].handle;
  if (!handles.size && item.name === 'The Octocat' && item.initials === 'TO' &&
    item.commits === 0 && !item.topRepo && !item.topLang) return 'octocat';
}

export async function enrichFeed(
  feed: FeedPerson[],
  signal: AbortSignal,
  published: DevProfile | undefined,
  update: (items: FeedPerson[]) => void,
) {
  let pins: GlobeResponse['devs'] = [];
  if (feed.some((item) => !item.handle && !item.username)) {
    try {
      pins = (await fetchGlobe(AbortSignal.any([signal, AbortSignal.timeout(10000)]))).devs;
    } catch { /* Entries with explicit handles can still load. */ }
  }
  if (signal.aborted) return;
  const people = published ? [...pins, published] : pins;
  const items = feed.map((item) => ({
    ...item, handle: feedHandle(item, people), line: item.personaLine ?? item.line,
  }));
  update([...items]);

  const queue = [...new Set(items.flatMap((item) => item.handle ? [item.handle.toLowerCase()] : []))];
  // Bound concurrent game requests and share each lookup across both marquee copies.
  async function worker() {
    while (queue.length && !signal.aborted) {
      const handle = queue.shift()!;
      const result = await lookupUser(handle, signal);
      if (signal.aborted || result.kind !== 'profile' || result.profile.username.toLowerCase() !== handle) continue;
      items.forEach((item, index) => {
        if (item.handle?.toLowerCase() === handle) items[index] = { ...item, github: result.profile };
      });
      update([...items]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, queue.length) }, worker));
}
