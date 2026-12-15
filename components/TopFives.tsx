'use client';

import { useState } from 'react';
import { fmt, type DevProfile } from '@/lib/sample-data';
import { COUNTRIES_BY_NAME, COUNTRY_BY_CODE, flagEmoji } from '@/lib/globe-data';
import styles from './WrapExperience.module.css';

interface TopFivesProps {
  songControl: React.ReactNode;
  profile: DevProfile;
  canPublish: boolean;
  checkingProfile: boolean;
  onOwnProfile: () => void;
  publishing: boolean;
  publishError: string;
  hasToken: boolean;
  pinBusy: boolean;
  pinError: string;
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
  const max = Math.max(1, items[0]?.[1] ?? 0);
  return (
    <div className={`mt-5 ${styles.rankingList}`}>
      <h3 className="text-[15px] font-black uppercase tracking-wide" style={{ color }}>
        {title}
      </h3>
      <p className="mb-2.5 text-xs text-neutral-500">{sub}</p>
      {!items.length && <p className="py-2.5 text-sm text-neutral-400">No matching public activity.</p>}
      {items.map(([name, value], idx) => {
        const w = value ? Math.max(4, Math.round((value / max) * 100)) : 0;
        const stat = unit === '%' ? `${value}%` : `${fmt(value)}${unit ? ` ${unit}` : ''}`;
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
  songControl,
  profile,
  canPublish,
  checkingProfile,
  onOwnProfile,
  publishing,
  publishError,
  hasToken,
  pinBusy,
  pinError,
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
          {profile.source ? 'Public GitHub data' : 'Sample data'}
        </span>
        {songControl}
      </div>

      <h2 className="mt-4 text-[34px] font-black leading-none">
        Your Top 5s
        <br />
        <span className="gradient-text">2026</span>
      </h2>
      <p className="mt-3 text-lg font-extrabold text-brand-green [overflow-wrap:anywhere]">{profile.persona}</p>
      <p className="mt-1 text-[15px] leading-relaxed text-neutral-300 [overflow-wrap:anywhere]">
        {profile.personaLine}
      </p>

      <div className={styles.rankingGrid}>
        <TopList
          title="Top repos"
          sub={'Where you lived this year'}
          items={profile.topRepos}
          unit="commits"
          color="#3DDC97"
        />
        <TopList
          title="Top languages"
          sub={'What you actually wrote in'}
          items={profile.topLangs}
          unit={'%'}
          color="#7AB8FF"
        />
        <TopList
          title="Top contributions"
          sub={'Commits, PRs and reviews combined'}
          items={profile.topContrib}
          unit={'contributions'}
          color="#F6339A"
        />
        <TopList
          title="Most forked"
          sub={'The repos the world copied'}
          items={profile.topForks}
          unit="forks"
          color="#FF9F43"
        />
      </div>

      <div className={styles.rankingActions}>
        <div className={`${styles.publishWrap} mt-5 rounded-2xl border border-brand-pink/50 bg-[#16161E] p-3.5`}>
          {canPublish ? (
            <>
              <h4 className="text-[15px] font-extrabold">Share your wrap</h4>
              <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-400">
                {profile.source
                  ? 'Publish your public GitHub wrap so anyone can see it in the landing page feed.'
                  : 'Enter a GitHub username on the landing page to publish a live wrap.'}
              </p>
              <button
                onClick={onPublish}
                disabled={!profile.source || checkingProfile || publishing || pinBusy}
                className={`${styles.publishButton} w-full rounded-xl py-3 text-sm font-extrabold ${
                  hasToken ? 'bg-brand-green text-black' : 'btn-primary text-white'
                }`}
              >
                {checkingProfile ? 'Checking profile…' : publishing ? 'Publishing…' : hasToken ? 'Publish my wrap again' : 'Publish my wrap to the feed'}
              </button>
              {hasToken && <p className="mt-2 text-xs text-brand-green" role="status">Published to the feed</p>}
              {publishError && <p className="mt-2 text-sm text-brand-pink" role="alert">{publishError}</p>}
            </>
          ) : (
            <>
              <h4 className="text-[15px] font-extrabold">Pin your own profile</h4>
              <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-300">
                Add your own public GitHub profile. Then you can pin it to the globe.
              </p>
              <button type="button" onClick={onOwnProfile}
                className={`${styles.publishButton} btn-primary w-full rounded-xl py-3 text-sm font-extrabold text-white`}>
                Add my GitHub profile
              </button>
            </>
          )}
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

        {canPublish && (
          <div className="mt-4 rounded-2xl border border-brand-blue/50 bg-[#16161E] p-3.5 md:col-span-2">
            <div className="md:flex md:items-end md:justify-between md:gap-6">
              <div className="md:max-w-xl">
                <h4 className="text-[15px] font-extrabold">Pin your wrap to the globe</h4>
                <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-400 md:mb-0">
                  {hasToken
                    ? globeCountry
                      ? `Your pin is in ${flagEmoji(globeCountry)} ${COUNTRY_BY_CODE[globeCountry]?.name ?? globeCountry}. Choose another country to move it.`
                      : 'Choose a country to place your pin on the globe.'
                    : 'Publish your GitHub wrap to place or move its pin.'}
                </p>
                {pinError && <p className="mt-2 text-sm text-brand-pink" role="alert">{pinError}</p>}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
                <label className="sr-only" htmlFor="globe-country">Your country</label>
                <select
                  id="globe-country"
                  value={country}
                  disabled={!hasToken || pinBusy || publishing}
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
                  disabled={!hasToken || pinBusy || publishing || !country || country === globeCountry}
                  onClick={() => onAddToGlobe(country)}
                  className="rounded-xl bg-brand-blue px-5 py-3 text-sm font-extrabold text-black disabled:opacity-40"
                >
                  {pinBusy ? 'Updating…' : globeCountry ? 'Move my pin' : 'Add me to the globe'}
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
        )}
      </div>
    </div>
  );
}
