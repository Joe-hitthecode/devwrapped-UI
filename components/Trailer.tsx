'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { fmt, type DevProfile } from '@/lib/sample-data';
import { speak, stopSpeak, useNarrationMuted } from '@/lib/speech';
import { GitHubAvatar } from './GitHubIdentity';
import styles from './WrapExperience.module.css';

interface TrailerProps {
  profile: DevProfile;
  songControl: React.ReactNode;
  onDone: () => void;
}

const LINE_DELAYS = [0, 2100, 4200, 6300, 8400];
const AUTO_ADVANCE_MS = 10200;
const MAX_NARRATION_MS = 22000;

export default function Trailer({ profile, songControl, onDone }: TrailerProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useNarrationMuted();
  const narrating = useRef(false);
  const timeUp = useRef(false);
  const finished = useRef(false);
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  };

  const lines = [
    <>In a year where one developer pushed <em>{fmt(profile.commits)} times</em>...</>,
    <>Across <em>{profile.repos} repos</em>. {profile.topLang && <>Mostly in <em>{profile.topLang}</em>.</>}</>,
    profile.topRepo ? <>One repo ruled them all: <em>{profile.topRepo}</em>.</> : <>No top repository this year.</>,
    <>And the world noticed. <em>{fmt(profile.stars)} stars</em>.</>,
    <>This is {profile.name}’s 2026.</>,
  ];
  const beats = [
    [fmt(profile.commits), 'Commits'],
    [fmt(profile.repos), 'Repositories'],
    [profile.topRepo || '—', 'Top repository'],
    [fmt(profile.stars), 'Stars'],
    [<GitHubAvatar key={profile.handle} handle={profile.handle} src={profile.avatarUrl} className="mx-auto h-20 w-20" />, profile.name],
  ];
  const beat = Math.max(0, lineIdx - 1);
  const orbitStart = Array.from(profile.handle).reduce((angle, letter) => angle + letter.charCodeAt(0), 0);

  const script = `In a year where one developer pushed ${profile.commits} times. Across ${profile.repos} repos. ${profile.topLang ? `Mostly in ${profile.topLang}.` : ''} ${profile.topRepo ? `One repo ruled them all: ${profile.topRepo}.` : 'No top repository this year.'} And the world noticed. ${profile.stars} stars. This is ${profile.name}s 2026.`;

  useEffect(() => {
    const timers = LINE_DELAYS.map((delay, i) =>
      window.setTimeout(() => setLineIdx(i + 1), delay),
    );
    // Let the narration finish before advancing (capped so a slow voice can't stall the wrap).
    const done = window.setTimeout(() => {
      timeUp.current = true;
      if (!narrating.current) finish();
    }, AUTO_ADVANCE_MS);
    const cap = window.setTimeout(finish, MAX_NARRATION_MS);
    if (!voiceMuted) startVoice();
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(done);
      window.clearTimeout(cap);
      stopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playVoice = () => {
    if (voiceMuted) setVoiceMuted(false);
    if (speaking) {
      stopSpeak();
      setSpeaking(false);
      narrating.current = false;
      if (timeUp.current) finish();
      return;
    }
    startVoice();
  };

  function startVoice() {
    narrating.current = true;
    setSpeaking(true);
    speak(script, {
      rate: 0.95,
      pitch: 0.8,
      onEnd: () => {
        narrating.current = false;
        setSpeaking(false);
        if (timeUp.current) finish();
      },
    });
  }

  return (
    <div className={`${styles.screen} ${styles.trailer} flex min-h-dvh flex-col px-5 pb-6 pt-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-block rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
          {profile.source ? 'Public GitHub data' : 'Sample data'}
        </span>
        {songControl}
      </div>

      <div className={styles.trailerStage}>
        <div className={styles.trailerCopy}>
          <h2 className={styles.trailerLabel}>The trailer</h2>
          <div className={styles.trailerLines}>
            {lines.map((line, idx) => (
              <p
                key={idx}
                aria-hidden={idx >= lineIdx}
                className={`trailer-line ${idx < lineIdx ? 'on' : ''} ${
                  idx === lines.length - 1 ? `final ${styles.trailerFinal}` : styles.trailerLine
                }`}
              >
                {line}
              </p>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className={styles.trailerArt}
          style={{ '--orbit-start': `${orbitStart % 360}deg` } as CSSProperties}
        >
          <div className={styles.orbits}>
            <div className={styles.orbitSweep} />
            <div className={styles.orbitDots} />
            <div key={beat} className={styles.orbitMetric}>
              <strong>{beats[beat][0]}</strong>
              <span>{beats[beat][1]}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-1.5">
        {lines.map((_, idx) => (
          <span
            key={idx}
            className={`h-2 w-2 rounded-full ${idx < lineIdx ? 'bg-brand-pink' : 'bg-neutral-700'}`}
          />
        ))}
      </div>

      <div className={styles.trailerControls}>
        <div className={`${styles.trailerVoice} flex items-center gap-2.5 rounded-2xl border border-neutral-800 bg-[#16161E] p-3`}>
          <button
            onClick={playVoice}
            className="whitespace-nowrap rounded-full bg-brand-green px-4 py-2 text-sm font-extrabold text-black"
          >
            {speaking ? 'Stop' : 'Play with voice'}
          </button>
          <button
            onClick={() => {
              if (!voiceMuted) {
                narrating.current = false;
                setSpeaking(false);
                if (timeUp.current) finish();
              } else {
                startVoice();
              }
              setVoiceMuted(!voiceMuted);
            }}
            aria-label="Mute host" aria-pressed={voiceMuted}
            className="whitespace-nowrap rounded-full border border-neutral-700 px-3 py-2 text-xs font-bold text-white"
          >
            {voiceMuted ? 'Unmute host' : 'Mute host'}
          </button>
        </div>
        <button
          onClick={onDone}
          className={`${styles.trailerSkip} self-center rounded-full border border-neutral-700 px-5 py-2.5 text-[13px] font-bold text-neutral-300`}
        >
          Skip trailer
        </button>
      </div>
    </div>
  );
}
