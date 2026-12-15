'use client';

import { type CSSProperties, useEffect, useState } from 'react';
import Link from 'next/link';
import { FeedStats, GitHubAvatar } from './GitHubIdentity';
import { DEVS, FEATURED_KEYS, type FeedPerson } from '@/lib/sample-data';

interface LandingProps {
  feed: (FeedPerson & { you?: boolean })[];
  feedLoading: boolean;
  feedError: string;
  onRetryFeed: () => void;
  onCancel: () => void;
  onCreateWrap: (handle: string) => void;
  onGitHubWrap: (username: string | null) => void;
  githubLoading: boolean;
  githubError: string;
  onOpenReels: (index: number) => void;
  onOpenGlobe: () => void;
  onToggleTheme: () => void;
}

const stages = [
  'Reading GitHub activity…', 'Analyzing coding habits…', 'Discovering the developer persona…',
  'Preparing the personalized roast…', 'Building Dev Wrapped…',
];

function LoadingWrap({ onCancel }: { onCancel: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step === stages.length - 1) return;
    const timer = window.setTimeout(() => setStep(step + 1), 2800);
    return () => window.clearTimeout(timer);
  }, [step]);
  return (
    <div className="landing-surface mt-3 flex items-center gap-3 rounded-xl border p-3 text-sm">
      <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border-2 border-brand-pink border-r-transparent motion-safe:animate-spin" />
      <p key={step} role="status" className="animate-fade-up font-semibold">{stages[step]}</p>
      <button type="button" onClick={onCancel} className="ml-auto text-xs font-bold underline">Cancel</button>
    </div>
  );
}

export default function Landing({ feed, feedLoading, feedError, onRetryFeed, onCancel, onCreateWrap, onGitHubWrap, githubLoading, githubError, onOpenReels, onOpenGlobe, onToggleTheme }: LandingProps) {
  const [name, setName] = useState('');

  return (
    <div className="landing-content flex min-h-dvh flex-col px-5 pb-6 pt-6 md:min-h-0 md:px-7 md:pb-5 md:pt-4">
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 md:justify-start md:gap-3">
          <span className="rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
            Public GitHub data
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
            onCreateWrap(name.trim());
          }}
          aria-busy={githubLoading}
        >
          <input
            id="github-username"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="GitHub username"
            autoCapitalize="none"
            required
            placeholder="Enter your GitHub username"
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
        {githubLoading && <LoadingWrap onCancel={onCancel} />}
        {githubError && <p className="landing-muted mt-2 text-sm font-semibold" role="alert">{githubError}</p>}
      </div>

      <div className="flex flex-col">
        <p className="landing-section-label landing-muted mt-6 font-bold uppercase md:mt-4">
          Explore a public GitHub profile
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {FEATURED_KEYS.map((key) => {
            const d = DEVS[key];
            return (
              <button
                key={key}
                disabled={githubLoading}
                title={`Wrap @${d.handle}`}
                onClick={() => onGitHubWrap(d.handle)}
                className="landing-surface flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-colors active:scale-[0.97]"
              >
                <GitHubAvatar handle={d.handle} className="h-8 w-8" />
                {d.name.split(' ')[0]}
              </button>
            );
          })}
          <button
            disabled={githubLoading}
            onClick={() => onGitHubWrap(null)}
            className="landing-surface flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-sm font-semibold transition-colors active:scale-[0.97]"
          >
            <span aria-hidden="true" className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-brand-pink text-xs font-black text-black">
              ?
            </span>
            Surprise me
          </button>
        </div>
      </div>

      <div className="flex flex-col">
        <p className="landing-section-label landing-muted mt-6 font-bold uppercase md:mt-4">
          The wrap feed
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
          <div className="landing-feed-marquee mt-2.5 overflow-x-auto pb-3 md:pb-1">
            <div className="landing-feed-track flex w-max gap-2.5 pr-2.5">
              {[0, 1].map((copy) =>
                feed.map((f, idx) => (
                  <button
                    key={`${copy}-${f.name}-${idx}`}
                    style={{ '--feed-accent': f.color } as CSSProperties}
                    onClick={() => onOpenReels(idx)}
                    tabIndex={copy === 1 ? -1 : 0}
                    aria-hidden={copy === 1 ? true : undefined}
                    className="landing-feed-card landing-surface flex shrink-0 flex-col gap-3 rounded-2xl border p-3.5 text-left active:scale-[0.98]"
                  >
                    <span className="flex w-full min-w-0 items-center gap-3">
                      <GitHubAvatar handle={f.handle} src={f.github?.avatarUrl || f.avatarUrl} className="landing-feed-photo h-11 w-11" />
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <span className="landing-feed-name block font-extrabold">{f.github?.name || f.name}</span>
                        {f.handle && <span className="landing-muted block text-xs">@{f.handle}</span>}
                      </span>
                      {f.you && <span className="rounded-full bg-brand-lime px-2 py-1 text-[10px] font-black text-black">YOU</span>}
                      <span aria-hidden="true" className="landing-muted text-lg">↗</span>
                    </span>
                    <span className="landing-persona max-w-full self-start rounded-xl border px-2.5 py-1 text-xs font-extrabold [overflow-wrap:anywhere]">
                      {f.persona}
                    </span>
                    <FeedStats person={f} />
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
          Start with the trailer, swipe through your year, then explore your Top 5s.
          Your persona sets the lofi soundtrack. Mute the host or music anytime.
          Only public GitHub data appears here.
        </p>
      </div>

      <section aria-labelledby="landing-globe-title" className="landing-podcast landing-surface mt-6 rounded-2xl border p-4 md:mt-4 md:flex md:items-center md:justify-between md:gap-4 md:py-3">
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
          <h2 id="landing-game-title" className="landing-podcast-title font-black tracking-tight">DevRoulette</h2>
          <p className="landing-podcast-copy landing-muted mb-3 mt-1 md:mb-0 md:mt-0.5">
            Spin for a GitHub profile and challenge a friend over three rounds.
          </p>
        </div>
        <Link
          href="/gitroulette"
          className="btn-primary inline-block w-full rounded-xl py-2.5 text-center text-sm font-extrabold text-white active:scale-[0.98] md:w-auto md:shrink-0 md:px-5"
        >
          Play DevRoulette
        </Link>
      </section>
    </div>
  );
}
