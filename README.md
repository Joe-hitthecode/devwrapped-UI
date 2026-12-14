# Dev Wrapped 2026 — prototype

A year-in-review app for GitHub users, built for Netlify Unwrapped Track 2
(year in review). Next.js 15 App Router, TypeScript, Tailwind CSS, static
export. No backend yet: every number on screen is sample data.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Production static build (what Netlify serves):

```bash
npm run build      # output lands in out/
```

## The flow

Landing → trailer → 12 story cards → Top 5s → share card. The wrap feed on
the landing page also opens a full-screen vertical reels mode.

- Landing: type a GitHub username, or tap a famous dev (Torvalds, Sindre
  Sorhus, Dan Abramov, Evan You) or a feed card. No login needed in the
  prototype.
  Background footage is by [Raddy on Pexels](https://www.pexels.com/video/a-programmer-working-on-a-laptop-computer-13522186/) under the [Pexels License](https://www.pexels.com/license/).
- Trailer: five dramatic lines, Hollywood-style generated score.
- Cards: 12 story cards. Swipe left/right, tap the left/right zones, arrow
  keys, or Back/Next. Listen reads each card aloud. The roast card has
  gentle / honest / savage pills.
- Top 5s: top repos, top languages, top contributions, most forked.
- Publish: adds your wrap to the landing feed with a YOU tag.
- Share card: renders a 1080x1350 portrait and a 1080x1080 square card on
  canvas. Download PNG, share on Facebook, or copy the caption for Instagram
  (Instagram has no web share).
- Music: the landing page loops the full track selected in Theme song,
  starting with Slow Experience. If the browser requires a click for playback,
  the first click starts it. Clicking the page during playback mutes it until the visitor
  selects Unmute music. The trailer, cards, and reels use music generated
  live with the Web Audio API.

## Where the backend goes

- `lib/sample-data.ts` — all mock data. Swap `resolveProfile` for a real
  fetch against the GitHub API (public data needs no login; private repos
  need GitHub OAuth). The `DevProfile` type is the shape the backend should
  return.
- `lib/music.ts` — the `VIBES` table maps each persona to a lofi vibe. The
  real app swaps the generated loops for licensed lofi tracks, one per vibe.
  The trailer score stays generated, or swap it for a licensed trailer track.
- Story text and roasts currently come from `DevProfile`. The real app
  generates them through the Netlify AI Gateway.
- Published wraps currently live in React state only. The real app stores
  them in the Netlify Database so the feed and leaderboard persist.
- `components/ShareCard.tsx` draws the card on canvas. Nothing to change
  unless the design changes.
- The Constellation graph view was described during design but is out of
  scope for this prototype. It belongs on the landing page as a second tab
  next to the feed.
