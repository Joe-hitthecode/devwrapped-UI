import { fetchGlobe } from './devwrapped-api';
import { lookupUser } from './gameApi';
import { DEVS, FEATURED_KEYS, type DevProfile, type FeedPerson } from './sample-data';

type Identity = Pick<DevProfile, 'handle' | 'name' | 'initials' | 'color' | 'commits'>;

// Legacy feed rows have no GitHub ID. Featured developers can be published
// without a globe pin, and their repo and commit counts change over time.
const publicAccounts = [
  ...FEATURED_KEYS.map((key) => DEVS[key]),
  { handle: 'acdlite', name: 'Andrew Clark', initials: 'AC' },
  { handle: 'octocat', name: 'The Octocat', initials: 'TO' },
];

function publicAccountHandle(item: FeedPerson) {
  const account = publicAccounts.find(({ name, initials }) =>
    item.name === name && item.initials === initials);
  if (!account) return;
  // The wrap API assigns a stable palette color based on the lowercase login.
  const palette = ['#F6339A', '#3DDC97', '#FF9F43', '#7AB8FF', '#D9FF4A', '#FF6EB1'];
  let hash = 0;
  for (const char of account.handle) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  if (item.color?.toUpperCase() === palette[hash % palette.length]) return account.handle;
}

export function feedHandle(item: FeedPerson, people: Identity[]) {
  const direct = item.handle || item.username;
  if (direct) return direct;
  // Older feed responses omit handles. Never match a display name alone.
  const matches = people.filter((p) => p.name === item.name && p.initials === item.initials &&
    p.commits === item.commits && p.color === item.color);
  const handles = new Set(matches.map((p) => p.handle.toLowerCase()));
  if (handles.size === 1) return matches[0].handle;
  if (!handles.size) return publicAccountHandle(item);
}

export async function enrichFeed(
  feed: FeedPerson[],
  signal: AbortSignal,
  published: DevProfile | undefined,
  update: (items: FeedPerson[]) => void,
) {
  const known = published ? [published] : [];
  const resolve = (people: Identity[]) => feed.map((item) => ({
    ...item, handle: feedHandle(item, people), line: item.personaLine ?? item.line,
  }));
  if (signal.aborted) return;
  let items = resolve(known);
  update([...items]);

  if (items.some((item) => !item.handle)) {
    try {
      const globe = await fetchGlobe(AbortSignal.any([signal, AbortSignal.timeout(10000)]));
      if (signal.aborted) return;
      items = resolve([...globe.devs, ...known]);
      update([...items]);
    } catch { /* Known public profiles still have images when the globe is offline. */ }
  }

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
