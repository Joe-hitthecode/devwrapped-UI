'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { fmt, type FeedPerson } from '@/lib/sample-data';
import { speak, stopSpeak, useNarrationMuted } from '@/lib/speech';
import { accountAge } from '@/lib/gitroulette';
import { FeedStats, GitHubAvatar } from './GitHubIdentity';
import { vibeForPersona } from '@/lib/music';

interface ReelsProps {
  feed: (FeedPerson & { you?: boolean })[];
  index: number;
  onIndexChange: (i: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
  onFullWrap: (person: FeedPerson & { you?: boolean }) => void;
}

export default function Reels({
  feed,
  index,
  onIndexChange,
  muted,
  onToggleMute,
  onClose,
  onFullWrap,
}: ReelsProps) {
  const n = feed.length;
  const ri = ((index % n) + n) % n;
  const person = feed[ri];
  const vibe = vibeForPersona(person.persona);
  const mostCommits = Math.max(1, ...feed.map((entry) => entry.commits));
  const screen = useRef<HTMLDivElement>(null);
  useEffect(() => { if (screen.current) screen.current.scrollTop = 0; }, [ri]);
  const touchY = useRef<number | null>(null);
  const lastWheel = useRef(0);

  const [voiceMuted, setVoiceMuted] = useNarrationMuted();

  useEffect(() => {
    if (!voiceMuted && person.line) speak(person.line);
    return stopSpeak;
  }, [ri, person.line, voiceMuted]);

  const go = (dir: 1 | -1) => {
    onIndexChange((ri + dir + n) % n);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ri, n]);

  return (
    <div
      ref={screen}
      className="app-bg reel-screen fixed inset-0 isolate flex h-dvh flex-col overflow-x-hidden overflow-y-auto px-5 pb-6 pt-6 md:px-8"
      style={{ '--reel-accent': person.color } as CSSProperties}
      onTouchStart={(e) => {
        touchY.current = e.touches[0].clientY;
      }}
      onTouchEnd={(e) => {
        if (touchY.current === null) return;
        const dy = e.changedTouches[0].clientY - touchY.current;
        touchY.current = null;
        if (e.currentTarget.scrollHeight > e.currentTarget.clientHeight) return;
        if (dy < -50) go(1);
        else if (dy > 50) go(-1);
      }}
      onWheel={(e) => {
        if (e.currentTarget.scrollHeight > e.currentTarget.clientHeight) return;
        const now = Date.now();
        if (now - lastWheel.current < 700) return;
        lastWheel.current = now;
        if (e.deltaY > 0) go(1);
        else if (e.deltaY < 0) go(-1);
      }}
    >
      <div key={ri} aria-hidden="true" className="reel-backdrop hidden md:block">
        <div className="reel-orbits" />
        <div className="reel-orbit-light" />
      </div>

      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2">
        <span className="flex-1 text-xs font-black uppercase tracking-[0.22em] text-brand-pink">
          The wrap feed
        </span>
        <button
          onClick={() => setVoiceMuted(!voiceMuted)}
          className="rounded-full border border-neutral-700 bg-[#16161E] px-3 py-2 text-[13px] font-bold text-white"
        >
          {voiceMuted ? 'Unmute host' : 'Mute host'}
        </button>
        <button
          onClick={onToggleMute}
          className="rounded-full border border-neutral-700 bg-[#16161E] px-3 py-2 text-[13px] font-bold text-white"
        >
          {muted ? 'Music off' : 'Music on'}
        </button>
        <button
          onClick={onClose}
          className="rounded-full border border-neutral-700 bg-[#16161E] px-3 py-2 text-[13px] font-bold text-white"
        >
          Close
        </button>
      </div>

      <button
        onClick={() => go(-1)}
        aria-label="Previous reel"
        className="fixed right-3 top-[44%] z-10 flex h-[38px] w-[38px] items-center justify-center rounded-full border border-neutral-700 bg-[#16161E]/90 text-lg text-white md:right-4"
      >
        ↑
      </button>
      <button
        onClick={() => go(1)}
        aria-label="Next reel"
        className="fixed right-3 top-[calc(44%+48px)] z-10 flex h-[38px] w-[38px] items-center justify-center rounded-full border border-neutral-700 bg-[#16161E]/90 text-lg text-white md:right-4"
      >
        ↓
      </button>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center py-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center md:gap-8 md:pr-10 lg:gap-14">
        <div key={ri} className="reel-person animate-fade-up flex min-w-0 flex-col pr-10 [overflow-wrap:anywhere] md:pr-0">
          <div className="mb-3 flex items-center gap-4">
            <GitHubAvatar key={person.handle} handle={person.handle} src={person.github?.avatarUrl || person.avatarUrl} className="h-16 w-16 md:h-20 md:w-20" />
            {person.handle && (
              <div className="min-w-0">
                <a className="min-w-0 text-sm font-bold text-neutral-300 underline underline-offset-4 hover:text-white"
                  href={`https://github.com/${encodeURIComponent(person.handle)}`} target="_blank" rel="noopener noreferrer">
                  @{person.handle} ↗
                </a>
                {person.github && <p className="text-xs text-neutral-400">On GitHub for {accountAge(person.github.createdAt)}</p>}
              </div>
            )}
          </div>
          <h2 className="reel-name text-[clamp(2rem,9vw,2.65rem)] font-black leading-[1.02] tracking-tight md:text-[clamp(2.5rem,5vw,5rem)]">
            {person.github?.name || person.name}
          </h2>
          {person.github?.bio && <p className="mt-2 text-sm leading-relaxed text-neutral-300">{person.github.bio}</p>}
          <span className="mt-3 max-w-full self-start rounded-2xl border border-brand-green/40 bg-brand-green/10 px-3 py-1 text-sm font-extrabold text-brand-green">
            {person.persona}
          </span>
          <FeedStats person={person} expanded />
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/10 pt-3 text-sm text-neutral-400">
            {person.topRepo && <p>Top repo <b className="text-white">{person.topRepo}</b></p>}
            {person.topLang && <p>Top language <b className="text-white">{person.topLang}</b></p>}
          </div>
          <p className="mt-3 text-base font-bold leading-relaxed text-brand-pink">
            {person.line}
          </p>
          <p className="mt-3.5 text-[13px] text-neutral-400">
            Now playing: <b className="text-brand-orange">{vibe.name}</b> · lofi
          </p>
        </div>

        <section aria-labelledby="reel-chart-title" className="reel-chart hidden rounded-3xl border p-5 md:block lg:p-8">
          <h3 id="reel-chart-title" className="text-lg font-extrabold tracking-tight">
            Commits in 2026
          </h3>
          <ul className="mt-4 max-h-[60dvh] space-y-2 overflow-y-auto" onWheel={(event) => event.stopPropagation()}>
            {feed.map((entry, i) => (
              <li
                key={i}
                aria-current={i === ri ? 'true' : undefined}
                className="reel-chart-row rounded-xl border border-transparent px-2.5 py-2"
                style={{ '--bar-color': entry.color } as CSSProperties}
              >
                <div className="mb-1.5 flex justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-2 font-semibold">
                    <GitHubAvatar handle={entry.handle} src={entry.github?.avatarUrl || entry.avatarUrl} className="h-5 w-5" />
                    <span className="[overflow-wrap:anywhere]">{entry.github?.name || entry.name}</span>
                  </span>
                  <span className="shrink-0 font-mono tabular-nums">{fmt(entry.commits)}</span>
                </div>
                <div aria-hidden="true" className="reel-bar-track h-[5px] overflow-hidden rounded-full">
                  <div
                    key={ri}
                    className="reel-bar h-full rounded-full"
                    style={{ width: `${(entry.commits / mostCommits) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mx-auto w-full max-w-6xl text-center">
        <p className="mb-2.5 text-xs text-neutral-400">
          <span className="md:hidden">Use the arrows to browse wraps</span>
          <span className="hidden md:inline">Use ↑ and ↓ to browse reels</span>
        </p>
        <button
          onClick={() => onFullWrap(person)}
          className="btn-primary w-full rounded-xl py-3.5 text-base font-extrabold text-white active:scale-[0.98] md:w-auto md:px-12"
        >
          {person.you ? 'Watch my full wrap' : person.handle ? 'Watch full wrap' : 'Wrap my year'}
        </button>
        <p className="mt-2.5 text-xs text-neutral-400">
          {ri + 1} / {n}
        </p>
      </div>
    </div>
  );
}
