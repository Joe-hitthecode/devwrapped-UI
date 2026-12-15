'use client';

import { useEffect, useRef, useState } from 'react';
import { fmt, type DevProfile, type RoastIntensity } from '@/lib/sample-data';
import { vibeForPersona } from '@/lib/music';
import { speak, stopSpeak, useNarrationMuted } from '@/lib/speech';
import styles from './WrapExperience.module.css';

interface Card {
  kicker: string;
  big: string;
  title: string;
  body: string;
  speak: string;
  roast?: boolean;
  quest?: string;
}

function buildCards(d: DevProfile, intensity: RoastIntensity): Card[] {
  return [
    {
      kicker: 'Dev Wrapped 2026',
      big: d.name,
      title: 'Your year in code',
      body: `${fmt(d.totalContrib)} total contributions · ${fmt(
        d.commits,
      )} commits · ${d.repos} repos · ${d.prs} PRs merged. This is the whole year, told back to you.`,
      speak: `${d.name}, ${d.totalContrib} total contributions this year across ${d.repos} repos. Here is your year in code.`,
    },
    {
      kicker: 'Coding persona',
      big: d.persona,
      title: 'This is how you code',
      body: d.personaLine,
      speak: `Your coding persona is ${d.persona}. ${d.personaLine}`,
    },
    {
      kicker: 'Top repo',
      big: `${fmt(d.topRepoCommits)} commits`,
      title: d.topRepo,
      body: `The repo you lived in this year. ${fmt(
        d.topRepoCommits,
      )} commits, more than anywhere else you touched.`,
      speak: `Your top repo was ${d.topRepo}, with ${d.topRepoCommits} commits.`,
    },
    {
      kicker: 'Most starred',
      big: `${fmt(d.stars)} stars`,
      title: d.starredRepo,
      body: `The repo other people loved most. ${fmt(d.stars)} stars, and counting.`,
      speak: `Your most starred repo was ${d.starredRepo}, with ${d.stars} stars.`,
    },
    {
      kicker: 'Languages',
      big: d.topLang,
      title: 'Top language of 2026',
      body: `Most of your year was ${d.topLang}. And the ghost: ${d.ghostLang}. You wrote it once, then never spoke of it again.`,
      speak: `Your top language was ${d.topLang}. And the ghost was ${d.ghostLang}, written once and never again.`,
    },
    {
      kicker: 'Busiest day',
      big: `${d.busy.n} commits`,
      title: `${d.busy.date} in ${d.busy.repo}`,
      body: `Your biggest day of the year. ${d.busy.n} commits in one day, all in ${d.busy.repo}. Whatever that day was, it worked.`,
      speak: `Your busiest day was ${d.busy.date}, with ${d.busy.n} commits in ${d.busy.repo}.`,
    },
    {
      kicker: 'Busiest month',
      big: `${fmt(d.busyMonthN)} contributions`,
      title: d.busyMonth,
      body: `Your biggest month of the year. ${fmt(
        d.busyMonthN,
      )} contributions in ${d.busyMonth} alone. That month, you were unstoppable.`,
      speak: `Your busiest month was ${d.busyMonth}, with ${d.busyMonthN} contributions.`,
    },
    {
      kicker: 'Streaks and droughts',
      big: `${d.streak} days`,
      title: 'Longest streak',
      body: `You shipped ${d.streak} days in a row. Then a ${d.drought}-day drought. Even the best years have a quiet stretch.`,
      speak: `Your longest streak was ${d.streak} days. Then a ${d.drought} day drought. Even the best years go quiet.`,
    },
    {
      kicker: 'Team player',
      big: `${d.prs} PRs`,
      title: 'Merged and closed',
      body: `${d.prs} pull requests merged and ${d.issuesClosed} issues closed. You did not just write code this year, you shipped with other people.`,
      speak: `You merged ${d.prs} pull requests and closed ${d.issuesClosed} issues. You shipped with other people.`,
    },
    {
      kicker: 'Lines of code',
      big: `+${fmt(d.linesAdded)}`,
      title: `lines added · ${fmt(d.linesRemoved)} removed`,
      body: `You wrote ${fmt(d.linesAdded)} lines and deleted ${fmt(
        d.linesRemoved,
      )}. Every great year is half writing, half deleting.`,
      speak: `You added ${d.linesAdded} lines of code and removed ${d.linesRemoved}. Half writing, half deleting.`,
    },
    d.followers !== undefined ? {
      kicker: 'The audience',
      big: fmt(d.followers),
      title: 'GitHub followers',
      body: 'Your public follower count on GitHub today.',
      speak: `You have ${fmt(d.followers)} followers on GitHub.`,
    } : {
      kicker: 'The audience',
      big: `+${fmt(d.followersGained)}`,
      title: 'new followers in 2026',
      body: `${fmt(
        d.followersGained,
      )} people started following your work this year. They came for the code. They stayed for the chaos.`,
      speak: `You gained ${d.followersGained} new followers this year. They came for the code.`,
    },
    {
      kicker: `The roast · ${intensity}`,
      big: 'The roast',
      title: '',
      body: d.roasts[intensity],
      speak: `${d.roasts[intensity]} Your quest for 2027: ${d.quest}`,
      roast: true,
      quest: d.quest,
    },
  ];
}

interface StoryCardsProps {
  profile: DevProfile;
  index: number;
  onIndexChange: (i: number) => void;
  intensity: RoastIntensity;
  onIntensityChange: (i: RoastIntensity) => void;
  muted: boolean;
  onToggleMute: () => void;
  onFinish: () => void;
  onBackToTrailer: () => void;
  onHome: () => void;
}

export default function StoryCards({
  profile,
  index,
  onIndexChange,
  intensity,
  onIntensityChange,
  muted,
  onToggleMute,
  onFinish,
  onBackToTrailer,
  onHome,
}: StoryCardsProps) {
  const cards = buildCards(profile, intensity);
  const i = Math.min(index, cards.length - 1);
  const card = cards[i];
  const vibe = vibeForPersona(profile.persona);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useNarrationMuted();
  const touchX = useRef<number | null>(null);

  const go = (dir: 1 | -1) => {
    stopSpeak();
    setSpeaking(false);
    if (dir === 1) {
      if (i === cards.length - 1) onFinish();
      else onIndexChange(i + 1);
    } else {
      if (i === 0) onBackToTrailer();
      else onIndexChange(i - 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    // Narrate each card automatically unless the user muted the voice.
    if (!voiceMuted) {
      setSpeaking(true);
      speak(card.speak, { onEnd: () => setSpeaking(false) });
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      stopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, card.speak, voiceMuted]);

  const listen = () => {
    if (voiceMuted) {
      setVoiceMuted(false);
      return;
    }
    if (speaking) {
      stopSpeak();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(card.speak, { onEnd: () => setSpeaking(false) });
  };

  return (
    <div className={`${styles.screen} ${styles.storyScreen} flex min-h-dvh flex-col px-5 pb-6 pt-6`}>
      <div className="flex items-center justify-between">
        <span className="inline-block rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
          {profile.source ? 'Public GitHub data' : 'Sample data'}
        </span>
        <span className={styles.storyCounter}>{i + 1} / {cards.length}</span>
      </div>

      <div className="mt-3.5 flex gap-1.5">
        {cards.map((_, idx) => (
          <div key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-800">
            <div
              className="progress-seg h-full bg-gradient-to-r from-brand-pink to-brand-orange"
              style={{ width: idx <= i ? '100%' : '0%' }}
            />
          </div>
        ))}
      </div>

      {/* Tap zones + swipe live on the card content area. */}
      <div
        className="flex flex-1 flex-col"
        onTouchStart={(e) => {
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (dx < -50) go(1);
          else if (dx > 50) go(-1);
        }}
        onClick={(e) => {
          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
          const x = e.clientX - rect.left;
          if (x < rect.width * 0.3) go(-1);
          else go(1);
        }}
      >
        <div key={`${i}-${intensity}`} className={`${styles.storyStage} flex flex-1 flex-col`}>
          <div className={styles.storyHeadline}>
            <p className={`${styles.storyKicker} mt-4 text-xs font-extrabold uppercase tracking-widest text-brand-green`}>
              {card.kicker}
            </p>
            <h2
              data-persona={i === 1}
              className={`${styles.storyBig} mt-3.5 text-[52px] font-black leading-none tracking-tight ${
                card.roast ? 'roast-glow' : 'animate-pop'
              }`}
            >
              {card.big}
            </h2>
          </div>
          <div className={styles.storyDetails}>
            {card.title ? (
              <h3 className={`${styles.storyTitle} animate-fade-up mt-2.5 text-2xl font-extrabold leading-tight`}>
                {card.title}
              </h3>
            ) : null}
            <p className={`${styles.storyBody} animate-fade-up-delayed mt-2.5 text-base leading-relaxed text-neutral-300`}>
              {card.body}
            </p>
            {card.quest ? (
              <div className="animate-fade-up-delayed-2 mt-5 rounded-xl border border-brand-green/40 bg-[#16161E] p-3 text-sm leading-relaxed text-neutral-300">
                <b className="text-brand-green">Quest for 2027:</b> {card.quest}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className={styles.storyFooter}>
        <div className={`${styles.storyAudio} animate-fade-up-delayed-2 mt-4 rounded-2xl border border-neutral-800 bg-[#16161E] p-3`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                listen();
              }}
              className="whitespace-nowrap rounded-full bg-brand-green px-4 py-2 text-sm font-extrabold text-black"
            >
              {speaking ? 'Stop' : 'Listen'}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setVoiceMuted(!voiceMuted);
                setSpeaking(false);
              }}
              aria-label="Mute host" aria-pressed={voiceMuted}
              className="whitespace-nowrap rounded-full border border-neutral-700 px-3 py-2 text-xs font-bold text-white"
            >
              {voiceMuted ? 'Unmute host' : 'Mute host'}
            </button>
            <div className="ml-auto flex gap-1.5">
              {(['gentle', 'honest', 'savage'] as RoastIntensity[]).map((p) => (
                <button
                  key={p}
                  onClick={(e) => {
                    e.stopPropagation();
                    onIntensityChange(p);
                  }}
                  className={`rounded-full border px-2.5 py-1.5 text-xs font-bold ${
                    intensity === p
                      ? 'border-brand-pink bg-brand-pink text-white'
                      : 'border-neutral-700 text-neutral-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              Vibe: <b className="text-brand-orange">{vibe.name}</b> · lofi, plays on its
              own
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              className="rounded-full border border-neutral-700 bg-[#16161E] px-3 py-1.5 text-xs font-bold text-white"
            >
              {muted ? 'Music off' : 'Music on'}
            </button>
          </div>
        </div>

        <div className={`${styles.storyNav} mt-4 flex gap-2`}>
          <button
            onClick={() => go(-1)}
            className="flex-1 rounded-xl border border-neutral-800 bg-[#16161E] py-3 text-sm font-bold text-white"
          >
            Back
          </button>
          <button
            onClick={() => go(1)}
            className="flex-1 rounded-xl border border-neutral-800 bg-[#16161E] py-3 text-sm font-bold text-white"
          >
            {i === cards.length - 1 ? 'See my Top 5s' : 'Next'}
          </button>
        </div>
        <button
          onClick={onHome}
          className={`${styles.storyHome} mt-2.5 w-full text-[13px] text-neutral-400 underline`}
        >
          Go back home
        </button>
      </div>
    </div>
  );
}
