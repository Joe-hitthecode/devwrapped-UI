'use client';

import { useState } from 'react';
import { fmt, type DevProfile } from '@/lib/sample-data';
import { COUNTRIES_BY_NAME, COUNTRY_BY_CODE, flagEmoji } from '@/lib/globe-data';
import styles from './WrapExperience.module.css';

interface TopFivesProps {
  profile: DevProfile;
  published: boolean;
  onPublish: () => void;
  globeCountry?: string;
  onAddToGlobe: (country: string) => void;
  onOpenGlobe: () => void;
  onReplay: () => void;
  onShareCard: () => void;
  onHome: () => void;
}

function TopList({
  title,
  sub,
  items,
  unit,
  color,
}: {
  title: string;
  sub: string;
  items: [string, number][];
  unit: string;
  color: string;
}) {
  const max = items[0][1];
  return (
    <div className={`mt-5 ${styles.rankingList}`}>
      <h3 className="text-[15px] font-black uppercase tracking-wide" style={{ color }}>
        {title}
      </h3>
      <p className="mb-2.5 text-xs text-neutral-500">{sub}</p>
      {items.map(([name, value], idx) => {
        const w = Math.max(4, Math.round((value / max) * 100));
        const stat = unit === '%' ? `${value}%` : `${fmt(value)} ${unit}`;
        return (
          <div
            key={name}
            className="animate-fade-up flex items-center gap-3 border-b border-[#1E1E28] py-2.5"
          >
            <span className="w-[30px] shrink-0 text-xl font-black" style={{ color }}>
              0{idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold">{name}</div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#1E1E28]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${w}%`, background: color }}
                />
              </div>
            </div>
            <span className="whitespace-nowrap text-[13px] text-neutral-400">{stat}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function TopFives({
  profile,
  published,
  onPublish,
  globeCountry,
  onAddToGlobe,
  onOpenGlobe,
  onReplay,
  onShareCard,
  onHome,
}: TopFivesProps) {
  const [country, setCountry] = useState('');
  return (
    <div className={`${styles.screen} flex min-h-dvh flex-col px-5 pb-6 pt-6`}>
      <span className="inline-block self-start rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
        Sample data
      </span>

      <h2 className="mt-4 text-[34px] font-black leading-none">
        Your Top 5s
        <br />
        <span className="gradient-text">2026</span>
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-neutral-300">
        The year, ranked. Just like Spotify, but for code.
      </p>

      <div className={styles.rankingGrid}>
        <TopList
          title="Top repos"
          sub="Where you lived this year"
          items={profile.topRepos}
          unit="commits"
          color="#3DDC97"
        />
        <TopList
          title="Top languages"
          sub="What you actually wrote in"
          items={profile.topLangs}
          unit="%"
          color="#7AB8FF"
        />
        <TopList
          title="Top contributions"
          sub="Commits, PRs and reviews combined"
          items={profile.topContrib}
          unit="contributions"
          color="#F6339A"
        />
        <TopList
          title="Most forked"
          sub="The repos the world copied"
          items={profile.topForks}
          unit="forks"
          color="#FF9F43"
        />
      </div>

      <div className={styles.rankingActions}>
        <div className={`${styles.publishWrap} mt-5 rounded-2xl border border-brand-pink/50 bg-[#16161E] p-3.5`}>
          <h4 className="text-[15px] font-extrabold">Share your wrap</h4>
          <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-400">
            Add your wrap to the public feed, so anyone can swipe to it from the
            landing page. Your name joins the feed next to the featured devs. Only
            your public GitHub data shows, and you can take it down anytime.
          </p>
          <button
            onClick={onPublish}
            disabled={published}
            className={`${styles.publishButton} w-full rounded-xl py-3 text-sm font-extrabold ${
              published ? 'bg-brand-green text-black' : 'btn-primary text-white'
            }`}
          >
            {published ? 'Published to the feed' : 'Publish my wrap to the feed'}
          </button>
        </div>

        <div className={`${styles.shareWrap} mt-4 rounded-2xl border border-neutral-800 bg-[#16161E] p-3.5`}>
          <div className="flex gap-2">
            <button
              onClick={onReplay}
              className="flex-1 rounded-xl border border-neutral-700 bg-[#201a2b] px-2 py-3 text-sm font-bold text-white"
            >
              Replay wrap
            </button>
            <button
              onClick={onHome}
              className="flex-1 rounded-xl border border-neutral-700 bg-[#201a2b] px-2 py-3 text-sm font-bold text-white"
            >
              Go back home
            </button>
          </div>
          <button
            onClick={onShareCard}
            className="btn-feed mt-3 w-full rounded-xl py-3 text-sm font-extrabold text-black active:scale-[0.98]"
          >
            Create share card
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-brand-blue/50 bg-[#16161E] p-3.5 md:col-span-2">
          <div className="md:flex md:items-end md:justify-between md:gap-6">
            <div className="md:max-w-xl">
              <h4 className="text-[15px] font-extrabold">Add your wrap to the Global</h4>
              <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-400 md:mb-0">
                {globeCountry
                  ? `You are on the globe from ${flagEmoji(globeCountry)} ${COUNTRY_BY_CODE[globeCountry]?.name}. Pick another country to move your pin.`
                  : 'Choose your country and your avatar lands on the 3D globe, ranked on the 2026 commit leaderboard with developers worldwide.'}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
              <label className="sr-only" htmlFor="globe-country">Your country</label>
              <select
                id="globe-country"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
                className="rounded-xl border border-neutral-700 bg-[#201a2b] px-3 py-3 text-sm font-semibold text-white md:min-w-[13rem]"
              >
                <option value="">Select your country</option>
                {COUNTRIES_BY_NAME.map((option) => (
                  <option key={option.code} value={option.code}>
                    {flagEmoji(option.code)} {option.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!country || country === globeCountry}
                onClick={() => onAddToGlobe(country)}
                className="rounded-xl bg-brand-blue px-5 py-3 text-sm font-extrabold text-black disabled:opacity-40"
              >
                {globeCountry ? 'Move my pin' : 'Add me to the globe'}
              </button>
              {globeCountry && (
                <button
                  type="button"
                  onClick={onOpenGlobe}
                  className="rounded-xl border border-neutral-700 bg-[#201a2b] px-4 py-3 text-sm font-bold text-white"
                >
                  View globe
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
