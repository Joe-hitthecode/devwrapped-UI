// ---------------------------------------------------------------------------
// Sample data for the Dev Wrapped prototype.
// Everything here is mock data for design and testing. No real GitHub
// fetching happens. The backend (real GitHub API + Netlify AI Gateway +
// Netlify Database) gets wired up later; these types are the shape it
// should return.
// ---------------------------------------------------------------------------

export type RoastIntensity = 'gentle' | 'honest' | 'savage';

export interface DevProfile {
  key: string;
  name: string;
  handle: string;
  initials: string;
  color: string;
  commits: number;
  repos: number;
  prs: number;
  totalContrib: number;
  topRepo: string;
  topRepoCommits: number;
  starredRepo: string;
  stars: number;
  busyMonth: string;
  busyMonthN: number;
  issuesClosed: number;
  linesAdded: number;
  linesRemoved: number;
  followersGained: number;
  persona: string;
  personaLine: string;
  busy: { date: string; n: number; repo: string };
  streak: number;
  drought: number;
  topLang: string;
  ghostLang: string;
  roasts: Record<RoastIntensity, string>;
  quest: string;
  topRepos: [string, number][];
  topLangs: [string, number][];
  topContrib: [string, number][];
  topForks: [string, number][];
}

export const DEVS: Record<string, DevProfile> = {
  torvalds: {
    key: 'torvalds',
    name: 'Linus Torvalds',
    handle: 'torvalds',
    initials: 'LT',
    color: '#D9FF4A',
    commits: 2847,
    repos: 14,
    prs: 312,
    totalContrib: 3240,
    topRepo: 'linux',
    topRepoCommits: 2401,
    starredRepo: 'linux',
    stars: 198000,
    busyMonth: 'March',
    busyMonthN: 412,
    issuesClosed: 86,
    linesAdded: 18204,
    linesRemoved: 9431,
    followersGained: 12400,
    persona: 'Steady Machine',
    personaLine:
      'Commits land almost every day, weekdays and weekends. The kernel never sleeps, and neither do you.',
    busy: { date: 'Mar 14', n: 38, repo: 'linux' },
    streak: 41,
    drought: 9,
    topLang: 'C',
    ghostLang: 'Assembly',
    roasts: {
      gentle:
        '2,847 commits and the kernel still has bugs. Nobody is perfect, not even you.',
      honest:
        'You merged 2,847 commits and still found time to tell people their code was wrong. Efficient.',
      savage:
        '2,847 commits this year and zero weekends off. Touch grass, Linus. The kernel will survive one Saturday.',
    },
    quest: 'Take one weekend off. The kernel will survive.',
    topRepos: [
      ['linux', 2401],
      ['git', 212],
      ['subsurface', 96],
      ['sparse', 41],
      ['uemacs', 38],
    ],
    topLangs: [
      ['C', 82],
      ['Python', 6],
      ['Shell', 5],
      ['Assembly', 4],
      ['Makefile', 3],
    ],
    topContrib: [
      ['linux', 2480],
      ['git', 260],
      ['subsurface', 110],
      ['sparse', 52],
      ['libgit2', 47],
    ],
    topForks: [
      ['linux', 58000],
      ['git', 31000],
      ['subsurface', 1200],
      ['sparse', 340],
      ['uemacs', 210],
    ],
  },
  sindresorhus: {
    key: 'sindresorhus',
    name: 'Sindre Sorhus',
    handle: 'sindresorhus',
    initials: 'SS',
    color: '#3DDC97',
    commits: 1923,
    repos: 86,
    prs: 540,
    totalContrib: 2610,
    topRepo: 'awesome',
    topRepoCommits: 312,
    starredRepo: 'awesome',
    stars: 312000,
    busyMonth: 'June',
    busyMonthN: 288,
    issuesClosed: 204,
    linesAdded: 9640,
    linesRemoved: 5210,
    followersGained: 8900,
    persona: 'Weekend Warrior',
    personaLine:
      'Your best work lands on Saturdays. The week is for meetings. The weekend is for shipping.',
    busy: { date: 'Jun 2', n: 27, repo: 'awesome' },
    streak: 23,
    drought: 12,
    topLang: 'JavaScript',
    ghostLang: 'TypeScript',
    roasts: {
      gentle:
        '86 repos and every one of them is tidy. Your code is the Marie Kondo of GitHub.',
      honest:
        '1,923 commits across 86 repos. You start more projects than most people finish.',
      savage:
        '86 repos. Eighty-six. You have a package for everything except finishing your own todo list.',
    },
    quest: 'Finish one side project instead of starting three.',
    topRepos: [
      ['awesome', 312],
      ['ky', 188],
      ['chalk', 142],
      ['meow', 121],
      ['got', 109],
    ],
    topLangs: [
      ['JavaScript', 64],
      ['TypeScript', 28],
      ['Markdown', 4],
      ['Shell', 2],
      ['HTML', 2],
    ],
    topContrib: [
      ['awesome', 340],
      ['ky', 210],
      ['chalk', 168],
      ['meow', 130],
      ['got', 118],
    ],
    topForks: [
      ['awesome', 31000],
      ['chalk', 2400],
      ['meow', 890],
      ['ky', 760],
      ['got', 640],
    ],
  },
  gaearon: {
    key: 'gaearon',
    name: 'Dan Abramov',
    handle: 'gaearon',
    initials: 'DA',
    color: '#FF6EB1',
    commits: 1204,
    repos: 31,
    prs: 428,
    totalContrib: 1760,
    topRepo: 'react',
    topRepoCommits: 388,
    starredRepo: 'react',
    stars: 228000,
    busyMonth: 'September',
    busyMonthN: 201,
    issuesClosed: 142,
    linesAdded: 7310,
    linesRemoved: 4180,
    followersGained: 6200,
    persona: '9-to-5er',
    personaLine:
      'Commits land in work hours, almost never at 3am. Suspiciously healthy, for a developer.',
    busy: { date: 'Sep 9', n: 19, repo: 'react' },
    streak: 18,
    drought: 14,
    topLang: 'JavaScript',
    ghostLang: 'ReasonML',
    roasts: {
      gentle: '1,204 commits and a sleep schedule. We did not know both were possible.',
      honest: 'You write the docs other people skip, then fix the bugs other people ship.',
      savage:
        'You left ReasonML behind like an old flame and never even wrote a goodbye commit.',
    },
    quest: 'Ship one thing that is purely for fun.',
    topRepos: [
      ['react', 388],
      ['create-react-app', 210],
      ['redux', 96],
      ['babel', 74],
      ['overreacted', 61],
    ],
    topLangs: [
      ['JavaScript', 71],
      ['TypeScript', 19],
      ['CSS', 5],
      ['HTML', 3],
      ['Flow', 2],
    ],
    topContrib: [
      ['react', 420],
      ['create-react-app', 230],
      ['redux', 110],
      ['babel', 88],
      ['overreacted', 64],
    ],
    topForks: [
      ['react', 47000],
      ['create-react-app', 26000],
      ['redux', 16000],
      ['babel', 5400],
      ['overreacted', 1200],
    ],
  },
  yyx990803: {
    key: 'yyx990803',
    name: 'Evan You',
    handle: 'yyx990803',
    initials: 'EY',
    color: '#7AB8FF',
    commits: 1587,
    repos: 22,
    prs: 365,
    totalContrib: 2180,
    topRepo: 'vue',
    topRepoCommits: 421,
    starredRepo: 'vue',
    stars: 48000,
    busyMonth: 'November',
    busyMonthN: 264,
    issuesClosed: 178,
    linesAdded: 12880,
    linesRemoved: 6900,
    followersGained: 9700,
    persona: 'Burst Coder',
    personaLine: 'Quiet for weeks, then 40 commits in three days. You do not code. You erupt.',
    busy: { date: 'Nov 21', n: 31, repo: 'vue' },
    streak: 31,
    drought: 16,
    topLang: 'TypeScript',
    ghostLang: 'JavaScript',
    roasts: {
      gentle: '1,587 commits and Vue still gets faster every release. Keep erupting.',
      honest: 'You disappeared for 16 days, came back, and shipped a month of work in a week.',
      savage:
        'You ghosted JavaScript for TypeScript and never looked back. Cold. Correct, but cold.',
    },
    quest: 'Write one test before the next big release.',
    topRepos: [
      ['vue', 421],
      ['vite', 286],
      ['vue-next', 142],
      ['vueuse', 98],
      ['rollup', 61],
    ],
    topLangs: [
      ['TypeScript', 58],
      ['JavaScript', 31],
      ['Vue', 6],
      ['Rust', 3],
      ['CSS', 2],
    ],
    topContrib: [
      ['vue', 480],
      ['vite', 320],
      ['vue-next', 160],
      ['vueuse', 110],
      ['rollup', 74],
    ],
    topForks: [
      ['vue', 8400],
      ['vite', 6900],
      ['vue-next', 2100],
      ['vueuse', 1500],
      ['rollup', 980],
    ],
  },
  you: {
    key: 'you',
    name: 'You',
    handle: 'you',
    initials: 'YO',
    color: '#D9FF4A',
    commits: 743,
    repos: 12,
    prs: 96,
    totalContrib: 920,
    topRepo: 'your-app',
    topRepoCommits: 286,
    starredRepo: 'your-app',
    stars: 142,
    busyMonth: 'October',
    busyMonthN: 118,
    issuesClosed: 34,
    linesAdded: 5210,
    linesRemoved: 2870,
    followersGained: 86,
    persona: 'Night Owl',
    personaLine:
      'Most of your commits land after 10pm. The day job ends, and the real coding begins.',
    busy: { date: 'Oct 22', n: 17, repo: 'your-app' },
    streak: 19,
    drought: 11,
    topLang: 'TypeScript',
    ghostLang: 'Python',
    roasts: {
      gentle: '743 commits this year. Slow and steady still ships.',
      honest: 'You code at night, debug in the morning, and blame the code you wrote at 2am.',
      savage: '743 commits and not one test file. Living dangerously is a strategy, we guess.',
    },
    quest: 'Write one test. Just one.',
    topRepos: [
      ['your-app', 286],
      ['portfolio', 94],
      ['dash-wisely', 71],
      ['231stack', 58],
      ['kapagi', 44],
    ],
    topLangs: [
      ['TypeScript', 46],
      ['JavaScript', 29],
      ['Python', 12],
      ['CSS', 8],
      ['HTML', 5],
    ],
    topContrib: [
      ['your-app', 310],
      ['portfolio', 102],
      ['dash-wisely', 88],
      ['231stack', 66],
      ['kapagi', 51],
    ],
    topForks: [
      ['your-app', 18],
      ['dash-wisely', 12],
      ['231stack', 9],
      ['portfolio', 7],
      ['kapagi', 5],
    ],
  },
};

export const FEATURED_KEYS = ['torvalds', 'sindresorhus', 'gaearon', 'yyx990803'];
const CUSTOM_PROFILE_COLORS = ['#FF6EB1', '#3DDC97', '#7AB8FF', '#D9FF4A', '#FF9F43'];

/** Resolve the profile for a typed username. Anything unknown falls back to
 *  the generic "you" profile with the typed name on it. */
export function resolveProfile(key: string, customName?: string): DevProfile {
  const base = DEVS[key] ?? DEVS.you;
  if (customName && customName.trim()) {
    const name = customName.trim();
    const paletteIndex = Array.from(name.toLowerCase()).reduce(
      (index, character) => (index * 31 + character.charCodeAt(0)) % CUSTOM_PROFILE_COLORS.length,
      0,
    );
    return {
      ...DEVS.you,
      name,
      handle: name,
      initials: name.slice(0, 2).toUpperCase(),
      color: CUSTOM_PROFILE_COLORS[paletteIndex],
    };
  }
  return base;
}

export interface FeedPerson {
  name: string;
  initials: string;
  color: string;
  commits: number;
  persona: string;
  topRepo: string;
  topLang: string;
  line: string;
}

export const FEED_PEOPLE: FeedPerson[] = [
  {
    name: 'Maya Chen',
    initials: 'MC',
    color: '#FF6EB1',
    commits: 1204,
    persona: 'Night Owl',
    topRepo: 'design-system',
    topLang: 'TypeScript',
    line: 'Most of her year happened after 10pm.',
  },
  {
    name: 'Kofi Mensah',
    initials: 'KM',
    color: '#3DDC97',
    commits: 986,
    persona: 'Weekend Warrior',
    topRepo: 'market-api',
    topLang: 'Python',
    line: 'His best work lands on Saturdays.',
  },
  {
    name: 'Zara Ahmed',
    initials: 'ZA',
    color: '#7AB8FF',
    commits: 1532,
    persona: 'Burst Coder',
    topRepo: 'neural-notes',
    topLang: 'TypeScript',
    line: 'Quiet for weeks, then 40 commits in three days.',
  },
  {
    name: 'Leo Park',
    initials: 'LP',
    color: '#D9FF4A',
    commits: 743,
    persona: 'Steady Machine',
    topRepo: 'cli-tools',
    topLang: 'Go',
    line: 'Ships almost every day. The code never sleeps.',
  },
  {
    name: 'Nia Johnson',
    initials: 'NJ',
    color: '#FF9F43',
    commits: 1108,
    persona: '9-to-5er',
    topRepo: 'data-pipeline',
    topLang: 'Python',
    line: 'In work hours, never at 3am. Suspiciously healthy.',
  },
];

export function fmt(n: number): string {
  return n.toLocaleString('en-US');
}
