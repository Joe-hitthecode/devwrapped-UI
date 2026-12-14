'use client';

import { useState } from 'react';
import Link from 'next/link';
import { DEVS, FEATURED_KEYS, fmt, type FeedPerson } from '@/lib/sample-data';

interface LandingProps {
  feed: (FeedPerson & { you?: boolean })[];
  feedLoading: boolean;
  feedError: string;
  onRetryFeed: () => void;
  onWrap: (key: string, customName?: string) => void;
  onGitHubWrap: (username: string) => void;
  githubLoading: boolean;
  githubError: string;
  onOpenReels: (index: number) => void;
  onOpenPodcast: () => void;
  onOpenGlobe: () => void;
  onToggleTheme: () => void;
}

export default function Landing({ feed, feedLoading, feedError, onRetryFeed, onWrap, onGitHubWrap, githubLoading, githubError, onOpenReels, onOpenPodcast, onOpenGlobe, onToggleTheme }: LandingProps) {
  const [name, setName] = useState('');

  return (
    <div className="landing-content flex min-h-dvh flex-col px-5 pb-6 pt-6 md:min-h-0 md:px-7 md:pb-5 md:pt-4">
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 md:justify-start md:gap-3">
          <span className="rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
            Sample data
          </span>
          <button
            type="button"
            data-landing-control=""
            onClick={onToggleTheme}
            className="landing-surface shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors"
          >
            <span className="landing-switch-light">Light mode</span>
            <span className="landing-switch-dark">Dark mode</span>
          </button>
        </div>

        <h1 className="landing-title mt-4 font-black md:mt-3">
          Dev{' '}
          <br className="md:hidden" />
          Wrapped{' '}
          <br className="md:hidden" />
          <span className="gradient-text landing-year">2026</span>
        </h1>
        <p className="landing-lede landing-muted mt-2">
          Your year in code, told back to you. Then roasted by an AI host.
        </p>

        <form
          className="landing-wrap-entry mt-5 flex flex-col gap-2.5 md:mt-4 md:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            onGitHubWrap(name.trim());
          }}
          aria-busy={githubLoading}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="GitHub username"
            autoCapitalize="none"
            required
            placeholder="Type a GitHub username"
            className="landing-surface w-full rounded-xl border px-4 py-3 text-base md:min-w-0 md:flex-1"
          />
          <button
            type="submit"
            disabled={githubLoading}
            className="btn-primary landing-primary w-full rounded-xl py-3.5 text-base font-extrabold text-white active:scale-[0.98] md:w-auto md:shrink-0 md:px-8"
          >
            {githubLoading ? 'Loading GitHub…' : 'Wrap my year'}
          </button>
        </form>
        {githubError && <p className="landing-muted mt-2 text-sm font-semibold" role="alert">{githubError}</p>}
      </div>

      <div className="flex flex-col">
        <p className="landing-section-label landing-muted mt-6 font-bold uppercase md:mt-4">
          Or try it instantly, no typing
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {FEATURED_KEYS.map((key) => {
            const d = DEVS[key];
            return (
              <button
                key={key}
                onClick={() => onWrap(key)}
                className="landing-surface flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-colors active:scale-[0.97]"
              >
                <span
                  className="flex h-[26px] w-[26px] items-center justify-center rounded-full text-xs font-black text-black"
                  style={{ background: d.color }}
                >
                  {d.initials}
                </span>
                {d.name.split(' ')[0]}
              </button>
            );
          })}
          <button
            onClick={() => {
              const keys = FEATURED_KEYS;
              const k = keys[Math.floor(Math.random() * keys.length)];
              onWrap(k);
            }}
            className="landing-surface flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-colors active:scale-[0.97]"
          >
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-brand-pink text-xs font-black text-black">
              ?
            </span>
            Surprise me
          </button>
        </div>
      </div>

      <div className="flex flex-col">
        <p className="landing-section-label landing-muted mt-6 font-bold uppercase md:mt-4">
          The wrap feed<span className="md:hidden"></span>
        </p>
        {feedError && (
          <p className="landing-muted mt-2 text-sm" role="alert">
            {feedError} <button type="button" className="font-bold underline" onClick={onRetryFeed}>Try again</button>
          </p>
        )}
        {feedLoading && !feed.length && <p className="landing-muted mt-2 text-sm" role="status">Loading published wraps…</p>}
        {!feedLoading && !feedError && !feed.length && (
          <p className="landing-muted mt-2 text-sm" role="status">No wraps have been published yet.</p>
        )}
        {feed.length > 0 && (
          <div className="landing-feed-marquee -mx-5 mt-2.5 overflow-hidden px-0 pb-3 md:mx-0 md:pb-1">
            <div className="landing-feed-track flex w-max gap-2.5">
              {[0, 1].map((copy) =>
                feed.map((f, idx) => (
                  <button
                    key={`${copy}-${f.name}-${idx}`}
                    onClick={() => onOpenReels(idx)}
                    tabIndex={copy === 1 ? -1 : 0}
                    aria-hidden={copy === 1 ? true : undefined}
                    className="landing-feed-card landing-surface w-[168px] shrink-0 rounded-2xl border p-3.5 text-left active:scale-[0.97] md:w-[190px] md:p-3"
                  >
                    <span
                      className="landing-feed-avatar mb-2.5 flex h-[38px] w-[38px] items-center justify-center rounded-full text-sm font-black text-black"
                      style={{ background: f.color }}
                    >
                      {f.initials}
                    </span>
                    <span className="block min-w-0">
                      <span className="landing-feed-name block truncate font-extrabold">{f.name}</span>
                      <span className="landing-feed-metric landing-muted mt-0.5 block">
                        {fmt(f.commits)} commits
                      </span>
                    </span>
                    {f.you ? (
                      <span className="landing-feed-badge mt-2 inline-block rounded-full bg-brand-lime px-2 py-0.5 text-[11px] font-extrabold text-black">
                        YOU
                      </span>
                    ) : (
                      <span className="landing-feed-badge landing-persona mt-2 inline-block rounded-full border px-2 py-0.5 text-[11px] font-extrabold">
                        {f.persona}
                      </span>
                    )}
                  </button>
                )),
              )}
            </div>
          </div>
        )}

        <button
          onClick={() => onOpenReels(0)}
          disabled={!feed.length}
          className="btn-feed mt-1 w-full disabled:opacity-50 rounded-xl py-3.5 text-[15px] font-extrabold text-black active:scale-[0.98] md:mt-2 md:py-2.5"
        >
          Watch the feed full-screen
        </button>

        <p className="landing-about landing-muted mt-4 md:mt-3">
          A dramatic trailer plays first, then the cards, then your Top 5s. Every
          persona has its own lofi vibe, and the music starts on its own once you
          tap in. Silence it anytime. Only public GitHub data ever shows.
        </p>
      </div>

      <section aria-labelledby="landing-podcast-title" className="landing-podcast landing-surface mt-6 rounded-2xl border p-4 md:mt-4 md:flex md:items-center md:justify-between md:gap-4 md:py-3">
        <div>
          <h2 id="landing-podcast-title" className="landing-podcast-title font-black tracking-tight">AI Podcast</h2>
          <p className="landing-podcast-copy landing-muted mb-3 mt-1 md:mb-0 md:mt-0.5">
            Pick a topic and hear up to three duck hosts talk it through.
          </p>
        </div>
        <button
          id="open-ai-podcast"
          type="button"
          className="landing-primary w-full rounded-xl py-2.5 text-sm font-extrabold text-white active:scale-[0.98] md:w-auto md:shrink-0 md:px-5"
          onClick={onOpenPodcast}
        >
          Open AI Podcast
        </button>
      </section>

      <section aria-labelledby="landing-globe-title" className="landing-podcast landing-surface mt-3 rounded-2xl border p-4 md:mt-3 md:flex md:items-center md:justify-between md:gap-4 md:py-3">
        <div>
          <h2 id="landing-globe-title" className="landing-podcast-title font-black tracking-tight">Dev Wrapped Global</h2>
          <p className="landing-podcast-copy landing-muted mb-3 mt-1 md:mb-0 md:mt-0.5">
            Spin a 3D Earth of developers, see the 2026 leaderboard and drop your own pin.
          </p>
        </div>
        <button
          id="open-dev-globe"
          type="button"
          className="btn-feed w-full rounded-xl py-2.5 text-sm font-extrabold text-black active:scale-[0.98] md:w-auto md:shrink-0 md:px-5"
          onClick={onOpenGlobe}
        >
          Dev Wrapped Global
        </button>
      </section>

      <section aria-labelledby="landing-game-title" className="landing-podcast landing-surface mt-3 rounded-2xl border p-4 md:mt-3 md:flex md:items-center md:justify-between md:gap-4 md:py-3">
        <div>
          <h2 id="landing-game-title" className="landing-podcast-title font-black tracking-tight">GitRoulette</h2>
          <p className="landing-podcast-copy landing-muted mb-3 mt-1 md:mb-0 md:mt-0.5">
            Spin for a GitHub profile and challenge a friend over three rounds.
          </p>
        </div>
        <Link
          href="/gitroulette"
          className="btn-primary inline-block w-full rounded-xl py-2.5 text-center text-sm font-extrabold text-white active:scale-[0.98] md:w-auto md:shrink-0 md:px-5"
        >
          Play GitRoulette
        </Link>
      </section>
    </div>
  );
}
