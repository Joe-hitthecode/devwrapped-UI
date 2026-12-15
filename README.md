# Dev Wrapped 2026 — prototype

A year-in-review app for GitHub users, built for Netlify Unwrapped Track 2
(year in review). Next.js 15 App Router, TypeScript, Tailwind CSS, static
export backed by the Dev Wrapped API. Featured developers, random draws, and username searches all load live GitHub wraps.

## Run it

```bash
npm ci
npm run test:profiles
npm run dev        # http://localhost:3000
```

Production static build (what Netlify serves):

```bash
npm run build      # output lands in out/
```

## Netlify configuration

Set `NEXT_PUBLIC_BACKEND_URL` in the frontend Netlify site's Builds scope
to your API origin, such as `https://devwrapp.netlify.app`, before deploying.
For local development, copy `.env.example` to `.env.local` and fill in the URL.

Set `FRONTEND_ORIGIN` on the backend Netlify project to the frontend's exact
origin, such as `https://devwrapui.netlify.app`. Browser requests from a different
origin, including localhost or a deploy preview, need CORS support from the
configured backend. Keep `GITHUB_TOKEN` and database credentials in the
backend project.

Shared links use `?wrap=handle&roast=honest`. The client fetches the backend
profile on each visit. Only an explicit `aiGenerated: false` triggers a single
background narration retry. The original wrap remains usable throughout.

Feed cards use `handle` or `username` to request public stats from the game API.
Legacy entries can be matched to unique public globe pins by name, initials,
commit count and color. The Octocat demo has a known public handle. For reliable
coverage of future unpinned developers, include `handle` on every feed row.
Unresolved entries retain their published wrap without speculative stats.

Publishing adds the wrap to the public feed and saves an owner token in the current
browser. Publishing again replaces that token. The token authorizes adding,
moving, and removing a pin for that wrap.

## The flow

Landing → trailer → 12 story cards → Top 5s → share card. The wrap feed on
the landing page opens full-screen reels.

- Landing: type a GitHub username, or tap a famous dev (Torvalds, Sindre
  Sorhus, Dan Abramov, Evan You) or a feed card. No login needed in the
  prototype.
  Background footage is by [Raddy on Pexels](https://www.pexels.com/video/a-programmer-working-on-a-laptop-computer-13522186/) under the [Pexels License](https://www.pexels.com/license/).
- Trailer: five dramatic lines with In This Shirt playing under the narration.
- Cards: 12 story cards. Swipe left/right, tap the left/right zones, arrow
  keys, or Back/Next. Listen reads each card aloud. The roast card has
  gentle / honest / savage pills.
- Top 5s: top repos, top languages, top contributions, most forked.
- Publish: adds your GitHub wrap to the public feed. Published wraps can place a pin on the global leaderboard.
- Share card: renders a 1080x1350 portrait and a 1080x1080 square card on
  canvas. Download PNG, share on Facebook, or copy the caption for Instagram
  (Instagram has no web share).
- Music: the landing page loops the full track selected in Theme song,
  starting with Slow Experience. If the browser requires a click for playback,
  the first click starts it. Clicking the page during playback mutes it until the visitor
  selects Unmute music. In This Shirt pauses during the cards and resumes at Top 5s.
  The trailer and Top 5s share a mute setting. Cards and reels have separate
  lofi and host controls.

## Code

- `lib/devwrapped-api.ts` contains the live API client and owner token storage.
- `lib/sample-data.ts` contains the featured demo profiles and shared display types.
- `lib/globe-data.ts` contains country coordinates and derives map pins from country codes.
- `components/ShareCard.tsx` draws the share card on canvas.
