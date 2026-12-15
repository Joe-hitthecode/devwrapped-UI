'use client';

import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { accountAge, avatarColor, profilePoints, statsPeriodLabel, type GameProfile, type Player } from '@/lib/gitroulette';
import { fmt } from '@/lib/sample-data';
import styles from './gitroulette.module.css';

export const PLAYER_COLORS = ['var(--pink)', 'var(--blue)'];
const SCORE_STATS = [
  { key: 'followers', label: 'Followers' },
  { key: 'commits', label: 'Commits' },
  { key: 'starredRepos', label: 'Starred repos' },
  { key: 'contributions', label: 'Contributions' },
] as const;

export function Avatar({ profile }: { profile: Pick<GameProfile, 'name' | 'username' | 'avatarUrl'> }) {
  const [failed, setFailed] = useState(false);
  const initials = profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  useEffect(() => setFailed(false), [profile.avatarUrl]);
  return (
    <span
      className={styles.avatar}
      style={{ '--avatar-color': avatarColor(profile.username) } as CSSProperties}
      aria-hidden="true"
    >
      {profile.avatarUrl && !failed
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={profile.avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)}
            style={{ width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' }} />
        : initials}
    </span>
  );
}

function CountUp({ value }: { value: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !value) {
      setCount(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / 680);
      setCount(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <><span aria-hidden="true">{fmt(count)}</span><span className="sr-only">{fmt(value)}</span></>;
}

function ScoreStats({ profile, opponent, animate = false }: {
  profile: GameProfile;
  opponent?: GameProfile | null;
  animate?: boolean;
}) {
  return (
    <>
    <dl className={styles.stats}>
      {SCORE_STATS.map(({ key, label }) => {
        const leads = !!opponent && profile[key] > opponent[key];
        return (
          <div key={key} data-winning={leads}>
            <dt>{label}{leads && <span className="sr-only">, higher this round</span>}</dt>
            <dd>{animate ? <CountUp value={profile[key]} /> : fmt(profile[key])}</dd>
          </div>
        );
      })}
    </dl>
    {statsPeriodLabel(profile.statsPeriod) && (
      <p className={styles.details} style={{ fontSize: '0.7rem' }}>{statsPeriodLabel(profile.statsPeriod)}</p>
    )}
    </>
  );
}

export function GameProfileCard({ profile, player, playerName, opponent, wonRound, animate = false, onInspect }: {
  profile: GameProfile | null;
  player: Player;
  playerName: string;
  opponent?: GameProfile | null;
  wonRound?: boolean;
  animate?: boolean;
  onInspect: (profile: GameProfile) => void;
}) {
  return (
    <article
      className={styles.profile}
      data-revealed={!!profile}
      style={{ '--player': PLAYER_COLORS[player] } as CSSProperties}
      aria-label={`${playerName} profile`}
    >
      {profile ? (
        <>
          <div className={animate ? styles.reveal : styles.profileBody} key={profile.username}>
            <div className={styles.identity}>
              <Avatar profile={profile} />
              <div><h3>{profile.name}</h3><p>@{profile.username}</p></div>
              <span className={styles.profileArrow} aria-hidden="true">↗</span>
            </div>
            <p className={styles.details}>{fmt(profile.following)} following · {fmt(profile.publicRepos)} public repos · {accountAge(profile.createdAt)} old</p>
            <ScoreStats profile={profile} opponent={opponent} animate={animate} />
            <p className={styles.roundPoints} data-winning={wonRound}>
              <span>Round points</span>
              <strong>{animate ? <CountUp value={profilePoints(profile)} /> : fmt(profilePoints(profile))}</strong>
            </p>
          </div>
          <button
            type="button"
            className={styles.profileTrigger}
            aria-label={`View ${profile.name}’s profile for ${playerName}`}
            aria-haspopup="dialog"
            onClick={() => onInspect(profile)}
          />
        </>
      ) : (
        <div className={styles.empty}>
          <span aria-hidden="true">?</span>
          <p>{playerName} profile</p>
          <small>Waiting for a valid spin</small>
        </div>
      )}
    </article>
  );
}

export function ProfileDialog({ profile, onClose }: { profile: GameProfile; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  const dismiss = () => {
    dialog.current?.close();
    onClose();
  };

  return (
    <dialog
      className={styles.profileDialog}
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className={styles.dialogBody}>
        <div className={styles.dialogHeader}>
          <div className={styles.identity}>
            <Avatar profile={profile} />
            <div><h2 id={titleId}>{profile.name}</h2><p>@{profile.username}</p></div>
          </div>
          <button type="button" className={styles.dialogClose} aria-label="Close profile" onClick={dismiss}>×</button>
        </div>
        <p className={styles.bio}>{profile.bio}</p>
        <ScoreStats profile={profile} />
        <dl className={styles.profileFacts}>
          <div><dt>Following</dt><dd>{fmt(profile.following)}</dd></div>
          <div><dt>Public repos</dt><dd>{fmt(profile.publicRepos)}</dd></div>
          <div><dt>Account age</dt><dd>{accountAge(profile.createdAt)}</dd></div>
        </dl>
        <p className={styles.roundPoints}><span>Points for this draw</span><strong>{fmt(profilePoints(profile))}</strong></p>
      </div>
    </dialog>
  );
}
