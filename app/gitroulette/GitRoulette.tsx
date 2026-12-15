'use client';

import Link from 'next/link';
import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from 'react';
import {
  applySpin,
  CHANCES_PER_TURN,
  newGame,
  nextRound,
  MATCH_ROUNDS,
  matchWinner,
  type GameProfile,
  type Player,
  type SpinResult,
} from '@/lib/gitroulette';
import { drawRandomUser, lookupUser } from '@/lib/gameApi';
import { fmt } from '@/lib/sample-data';
import styles from './gitroulette.module.css';

import { Avatar, GameProfileCard, PLAYER_COLORS, ProfileDialog } from './GameProfiles';
import MatchSummary from './MatchSummary';

const SPIN_SOUND = '/gitroulette-spin.mp3';
const BACKGROUND_MUSIC = '/gitroulette-battel.mp3';
const SPIN_SOUND_DURATION = 14.002;
const SPIN_BRAKE_PROGRESS = 0.6;

type Phase = 'ready' | 'spinning' | 'settling';
type ReelTile = SpinResult | 'filler' | null;

const COOLDOWN_MS = 5000;

function ReelCard({ tile, selected }: { tile: ReelTile; selected: boolean }) {
  const result = tile && tile !== 'filler' ? tile : null;
  const profile = result?.valid ? result.profile : null;
  const handle = result?.valid === false ? result.username : profile?.username;
  return (
    <div className={styles.reelCell}>
      <div className={styles.reelCard} data-selected={selected}>
        {profile
          ? <Avatar profile={profile} />
          : <span className={styles.slotSymbol}>{tile === 'filler' ? '?' : result ? '×' : '↻'}</span>}
        <strong>{handle ? `@${handle}` : tile === 'filler' ? 'Drawing…' : result ? 'Invalid profile' : 'Ready to spin'}</strong>
      </div>
    </div>
  );
}

function playSpinSound(
  audio: HTMLAudioElement | null,
  onProgress: (elapsed: number, duration: number) => void,
  onEnd: () => void,
) {
  let frame = 0;
  let stopped = false;
  let elapsed = 0;
  let lastAdvance = performance.now();
  let fallbackStart: number | null = null;

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    audio?.removeEventListener('ended', finish);
    audio?.removeEventListener('error', useFallback);
    audio?.pause();
  };

  function finish() {
    if (stopped) return;
    stop();
    onEnd();
  }

  function useFallback() {
    if (stopped || fallbackStart !== null) return;
    fallbackStart = performance.now() - elapsed * 1000;
    audio?.pause();
  }

  const tick = () => {
    const now = performance.now();
    const duration = audio && Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : SPIN_SOUND_DURATION;
    if (fallbackStart === null) {
      const playhead = audio?.currentTime ?? 0;
      if (playhead > elapsed) {
        elapsed = playhead;
        lastAdvance = now;
      } else if (now - lastAdvance > 2000) {
        useFallback();
      }
    }

    if (fallbackStart !== null) elapsed = Math.min(duration, Math.max(elapsed, (now - fallbackStart) / 1000));
    onProgress(elapsed, duration);
    if (fallbackStart !== null && elapsed >= duration) finish();
    else frame = requestAnimationFrame(tick);
  };

  if (audio) {
    audio.currentTime = 0;
    audio.addEventListener('ended', finish);
    audio.addEventListener('error', useFallback);
    void audio.play().catch(useFallback);
  } else {
    useFallback();
  }
  frame = requestAnimationFrame(tick);
  return stop;
}

function playBackgroundMusic(track: HTMLAudioElement) {
  track.volume = 0.28;
  void track.play().catch(() => {
    // A later spin or unmute can retry playback after a user gesture.
  });
}

function Celebration() {
  return (
    <div className={styles.confetti} aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <i key={i} style={{
          '--x': `${(i * 37) % 101}%`,
          '--drift': `${(i * 53) % 220 - 110}px`,
          '--delay': `${(i % 8) * 34}ms`,
          '--rotation': `${i * 41}deg`,
          '--piece': ['var(--pink)', 'var(--blue)', 'var(--green)', 'var(--orange)'][i % 4],
        } as CSSProperties} />
      ))}
    </div>
  );
}

function GameRules() {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside className={styles.rulesPanel} aria-label="Game rules">
      <h2 className={styles.rulesHeading}>Game rules</h2>
      <button
        type="button"
        className={styles.rulesToggle}
        aria-controls="gitroulette-rules"
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
      >
        Game rules <span aria-hidden="true">{expanded ? '−' : '+'}</span>
      </button>
      <dl id="gitroulette-rules" className={styles.rulesBody} data-expanded={expanded}>
        <div>
          <dt>Take turns spinning</dt>
          <dd>Two players take turns. Each turn has {CHANCES_PER_TURN} chances to land a valid profile.</dd>
        </div>
        <div>
          <dt>Handle invalid draws</dt>
          <dd>Invalid draws earn 0 points. After {CHANCES_PER_TURN} misses, pass the turn. If the other player already has a profile, take a fresh turn.</dd>
        </div>
        <div>
          <dt>Add up your points</dt>
          <dd>Earn 1 point per follower, commit, repo with at least one star, and contribution.</dd>
        </div>
        <div>
          <dt>Finish {MATCH_ROUNDS} rounds</dt>
          <dd>Each round ends when both players lock in a profile. The highest combined score wins. Equal totals end in a draw.</dd>
        </div>
      </dl>
    </aside>
  );
}

export default function GitRoulette() {
  const [game, setGame] = useState(newGame);
  const [names, setNames] = useState(['', '']);
  const playerNames = names.map((name, index) => name.trim() || `Player ${index + 1}`);
  const [phase, setPhase] = useState<Phase>('ready');
  const [landed, setLanded] = useState<SpinResult | null>(null);
  const [pending, setPending] = useState<SpinResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooling, setCooling] = useState(false);
  const [lookupName, setLookupName] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const lookupBusy = useRef(false);
  const [spinCount, setSpinCount] = useState(0);
  const [musicMuted, setMusicMuted] = useState(false);
  const [inspected, setInspected] = useState<GameProfile | null>(null);
  const hasSpun = useRef(false);
  const request = useRef<{ id: number; abort: AbortController } | null>(null);
  const requestId = useRef(0);
  const cooldownTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stopSpin = useRef<(() => void) | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const music = useRef<HTMLAudioElement>(null);
  const reelWindow = useRef<HTMLDivElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const gameTitle = useRef<HTMLHeadingElement>(null);
  const summaryTitle = useRef<HTMLHeadingElement>(null);
  const summaryFocused = useRef(false);
  const focusAfterReplay = useRef(false);
  const busy = phase !== 'ready';
  const { round, active, chances, scores, profiles, result } = game;
  const final = !!result && round === MATCH_ROUNDS;
  const winner = final ? matchWinner(scores) : result?.winner;

  useEffect(() => {
    const track = music.current;
    return () => {
      request.current?.abort.abort();
      clearTimeout(cooldownTimer.current);
      stopSpin.current?.();
      track?.pause();
    };
  }, []);

  useEffect(() => {
    if (final && !inspected && !summaryFocused.current) {
      summaryTitle.current?.focus();
      summaryFocused.current = true;
    } else if (!final && focusAfterReplay.current) {
      gameTitle.current?.focus();
      focusAfterReplay.current = false;
    }
  }, [final, inspected]);

  const toggleMusic = () => {
    const nextMuted = !musicMuted;
    setMusicMuted(nextMuted);
    const track = music.current;
    if (!track) return;
    if (nextMuted) track.pause();
    else if (hasSpun.current) playBackgroundMusic(track);
  };

  const spin = () => {
    const reel = reelWindow.current;
    if (!reel || stopSpin.current || request.current || cooling || result) return;

    const id = ++requestId.current;
    const abort = new AbortController();
    request.current = { id, abort };
    let braking = false;
    let duration = SPIN_SOUND_DURATION;
    let animationDone = false;
    let response: SpinResult | null = null;

    const finish = () => {
      if (!animationDone || !response || request.current?.id !== id) return;
      const picked = response;
      request.current = null;
      stopSpin.current = null;
      setLanded(picked);
      setGame((previous) => applySpin(previous, picked));
      setPending(null);
      setPhase('ready');
    };

    reel.style.setProperty('--reel-duration', `${duration}s`);
    reel.style.setProperty('--reel-offset', '0s');
    setError(null);
    setSpinCount((count) => count + 1);
    setPending(null);
    setPhase('spinning');
    hasSpun.current = true;
    if (!musicMuted && music.current?.paused) playBackgroundMusic(music.current);
    stopSpin.current = playSpinSound(audio.current, (elapsed, length) => {
      if (duration !== length) {
        duration = length;
        reel.style.setProperty('--reel-duration', `${length}s`);
      }
      reel.style.setProperty('--reel-offset', `${-elapsed}s`);
      if (!braking && elapsed >= length * SPIN_BRAKE_PROGRESS) {
        braking = true;
        setPhase('settling');
      }
    }, () => {
      animationDone = true;
      finish();
    });

    drawRandomUser(abort.signal).then((outcome) => {
      if (request.current?.id !== id) return; // stale
      if (outcome.kind === 'error') {
        // Not a miss: no draw consumed, score and turn untouched.
        request.current = null;
        stopSpin.current?.();
        stopSpin.current = null;
        setPending(null);
        setPhase('ready');
        setError(outcome.status === 429 ? `${outcome.message} Wait a few seconds, then spin again.` : outcome.message);
        if (outcome.status === 429) {
          setCooling(true);
          clearTimeout(cooldownTimer.current);
          cooldownTimer.current = setTimeout(() => setCooling(false), COOLDOWN_MS);
        }
        return;
      }
      response = outcome.kind === 'miss'
        ? { valid: false, username: outcome.username }
        : { valid: true, profile: outcome.profile };
      setPending(response);
      finish();
    }, () => { /* aborted: superseded or unmounted */ });
  };

  const lookup = (event: FormEvent) => {
    event.preventDefault();
    const name = lookupName.trim();
    if (!name || lookupBusy.current) return;
    lookupBusy.current = true;
    setLookupError(null);
    void lookupUser(name).then((outcome) => {
      lookupBusy.current = false;
      if (outcome.kind === 'profile') setInspected(outcome.profile); // canonical username; no turn used
      else setLookupError(outcome.kind === 'error' ? outcome.message : 'GitHub user not found.');
    });
  };

  const advance = () => {
    setGame(nextRound);
    setLanded(null);
    action.current?.focus();
  };

  const replay = () => {
    summaryFocused.current = false;
    focusAfterReplay.current = true;
    setGame(newGame());
    setLanded(null);
  };

  const filler: ReelTile[] = ['filler', 'filler'];
  const lap: ReelTile[] = Array.from({ length: 18 }, () => 'filler');
  const tiles: ReelTile[] = busy ? [...filler, landed, ...lap, ...filler, pending, ...filler]
    : [...filler, landed, ...filler];
  const target = tiles.length - 3;
  const reelState = busy ? phase : landed ? landed.valid ? 'valid' : 'invalid' : 'ready';
  const status = busy
    ? (phase === 'settling' ? (pending ? 'Locking on…' : 'Waiting for GitHub…') : 'Reel spinning…')
    : game.message.replace(/\bPlayer ([12])\b/g, (_, number) => playerNames[Number(number) - 1]);

  return (
    <main className={`app-bg ${styles.page}`}>
      <audio ref={audio} src={SPIN_SOUND} preload="auto" />
      <audio ref={music} src={BACKGROUND_MUSIC} preload="metadata" loop />
      <div className={styles.shell}>
        <header className={styles.top}>
          <Link href="/" className={styles.back}>← Dev Wrapped</Link>
          <span className={styles.demo}>Live GitHub profiles</span>
          <button className={styles.music} type="button" data-muted={musicMuted} onClick={toggleMusic}>
            <span aria-hidden="true">♫</span> {musicMuted ? 'Unmute music' : 'Mute music'}
          </button>
        </header>

        <div className={styles.gameLayout}>
          <GameRules />
          <div className={styles.gameContent}>
            {final ? (
              <MatchSummary
                game={game}
                playerNames={playerNames}
                titleRef={summaryTitle}
                onInspect={setInspected}
                onReplay={replay}
                celebration={winner !== null && <Celebration />}
              />
            ) : (
              <>
                <div className={styles.title}>
                  <h1 ref={gameTitle} tabIndex={-1}>Dev<span>Roulette</span></h1>
                  <div className={styles.round}>Round {round} / {MATCH_ROUNDS}</div>
                </div>

                <div className={styles.scoreboard} aria-label="Scores">
                  {scores.map((score, player) => {
                    const isActive = !result && active === player;
                    return (
                      <div
                        className={styles.score}
                        data-active={isActive}
                        data-winner={winner === player}
                        key={player}
                        style={{ '--player': PLAYER_COLORS[player] } as CSSProperties}
                      >
                        <div>
                          <label className={styles.nameField} title="Edit player name">
                            <input
                              aria-label={`Player ${player + 1} name (optional)`}
                              placeholder={`Player ${player + 1}`}
                              maxLength={20}
                              autoComplete="off"
                              enterKeyHint="done"
                              defaultValue={names[player]}
                              onFocus={(event) => event.currentTarget.select()}
                              onBlur={(event) => {
                                const name = event.currentTarget.value.trim();
                                event.currentTarget.value = name;
                                setNames((current) => current.map((value, i) => i === player ? name : value));
                              }}
                              onKeyDown={(event) => {
                                if (event.nativeEvent.isComposing) return;
                                if (event.key === 'Escape') event.currentTarget.value = names[player];
                                if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
                              }}
                            />
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M15 5l4 4M4 20l4-1L21 6l-4-4L4 15z" />
                            </svg>
                          </label>
                          <span>{isActive ? 'Your turn' : profiles[player] ? 'Locked in' : 'Waiting'}</span>
                        </div>
                        <strong key={score} aria-label={`${fmt(score)} ${score === 1 ? 'point' : 'points'}`}>{fmt(score)}</strong>
                      </div>
                    );
                  })}
                </div>

                <section className={styles.arena} aria-label="Profile reel">
                  <div className={styles.arenaTop}>
                    <span>{result ? 'Round complete' : `${playerNames[active]} on the reel`}</span>
                    {!result && (
                      <span className={styles.chances} aria-label={`${chances} chances left this turn`}>
                        {Array.from({ length: CHANCES_PER_TURN }, (_, index) => (
                          <i key={index} aria-hidden="true" data-left={index < chances} />
                        ))}
                        <span>{chances}/{CHANCES_PER_TURN} left</span>
                      </span>
                    )}
                  </div>

                  <div
                    ref={reelWindow}
                    className={styles.window}
                    data-state={reelState}
                    style={{ '--landing-slot': target } as CSSProperties}
                  >
                    <div className={styles.speedLines} aria-hidden="true" />
                    <div className={styles.marker} aria-hidden="true"><i /><i /></div>
                    <div className={styles.track} data-running={busy} aria-hidden="true" key={`${spinCount}-${busy}`}>
                      {tiles.map((tile, index) => <ReelCard key={index} tile={tile} selected={!busy && index === target} />)}
                    </div>
                    <span className={styles.reelMeter} aria-hidden="true"><i /></span>
                    {!busy && landed && (
                      landed.valid ? (
                        <button
                          type="button"
                          className={styles.reelProfileTrigger}
                          aria-label={`View ${landed.profile.name}’s profile from the reel`}
                          aria-haspopup="dialog"
                          onClick={() => setInspected(landed.profile)}
                        >
                          <span className={styles.verdict}>View profile ↗</span>
                        </button>
                      ) : <span className={styles.verdict}>Invalid profile</span>
                    )}
                  </div>

                  {result && (
                    <div className={styles.winner} key={round}>
                      {winner != null && <Celebration />}
                      <strong>{winner == null ? 'Round tied' : `${playerNames[winner]} wins the round!`}</strong>
                      <span>Points carry into the next round</span>
                    </div>
                  )}
                </section>

                <div className={styles.matchup} aria-label={result ? 'Round comparison' : 'Round profiles'}>
                  {([0, 1] as const).map((player: Player) => (
                    <GameProfileCard
                      key={`${round}-${player}`}
                      profile={profiles[player]}
                      player={player}
                      playerName={playerNames[player]}
                      opponent={result ? profiles[player === 0 ? 1 : 0] : null}
                      wonRound={result?.winner === player}
                      animate
                      onInspect={setInspected}
                    />
                  ))}
                </div>

                <footer className={styles.controls}>
                  <p className={styles.status} role="status" aria-live="polite" aria-atomic="true">{status}</p>
                  {error && <p className={styles.error} role="alert">{error}</p>}
                  <button
                    type="button"
                    ref={action}
                    className={styles.action}
                    aria-disabled={busy || (cooling && !result)}
                    onClick={result ? advance : spin}
                  >
                    {result ? 'Next Round' : busy ? 'Spinning…' : error ? 'TRY AGAIN' : 'SPIN'}
                    {!busy && <span aria-hidden="true">{result ? '→' : '↻'}</span>}
                  </button>
                </footer>

                <form className={styles.lookup} onSubmit={lookup}>
                  <label htmlFor="gitroulette-lookup">Look up a GitHub user (doesn’t use a turn)</label>
                  <div>
                    <input
                      id="gitroulette-lookup"
                      value={lookupName}
                      onChange={(event) => setLookupName(event.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="username"
                    />
                    <button type="submit">Look up</button>
                  </div>
                  {lookupError && <p className={styles.error} role="alert">{lookupError}</p>}
                </form>
              </>
            )}
          </div>
        </div>
        {inspected && <ProfileDialog profile={inspected} onClose={() => setInspected(null)} />}
      </div>
    </main>
  );
}
