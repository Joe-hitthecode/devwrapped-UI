'use client';

import Image from 'next/image';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { PODCAST_HOSTS, PODCAST_TOPICS, replyToPodcastGuest, type PodcastHost } from '@/lib/podcast';
import { type GuestReply, usePodcastPlayback } from './usePodcastPlayback';
import { GUEST_COMMENT_LIMIT, usePodcastGuest } from './usePodcastGuest';
import styles from './Podcast.module.css';

interface PodcastProps {
  onClose: () => void;
}

function Duck({ host }: { host: PodcastHost }) {
  return (
    <Image
      src={`/podcast/${host.id}.webp`}
      alt=""
      width={380}
      height={480}
      unoptimized
    />
  );
}

export default function Podcast({ onClose }: PodcastProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [topicIndex, setTopicIndex] = useState(0);
  const [selectedHosts, setSelectedHosts] = useState<readonly PodcastHost[]>(PODCAST_HOSTS);
  const [lastExchange, setLastExchange] = useState<GuestReply>();
  const topic = PODCAST_TOPICS[topicIndex];
  const { playback, play, pause, stop, beginGuest, cancelGuest, respondToGuest } = usePodcastPlayback(topic.turns, selectedHosts);
  const guestTurn = usePodcastGuest((comment) => {
    setLastExchange(respondToGuest(comment, replyToPodcastGuest(topicIndex, comment)));
  });
  const { guest } = guestTurn;
  const { phase, turn, reply } = playback;
  const speaker = reply?.host ?? selectedHosts[turn % selectedHosts.length];
  const hasStarted = phase !== 'ready';
  const isSpeaking = phase === 'speaking';
  const isGuestSpeaking = guest?.phase === 'speaking';
  const isWaitingForGuest = guest?.phase === 'requesting' || guest?.phase === 'listening';
  const isThinking = guest?.phase === 'finishing';

  function resetEpisode() {
    guestTurn.close();
    stop();
    setLastExchange(undefined);
  }

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggleHost = (host: PodcastHost) => {
    if (selectedHosts.length === 1 && selectedHosts.includes(host)) return;
    resetEpisode();
    setSelectedHosts(PODCAST_HOSTS.filter((candidate) =>
      candidate === host ? !selectedHosts.includes(candidate) : selectedHosts.includes(candidate)
    ));
  };

  const status = {
    ready: 'Ready to play',
    starting: `Starting ${speaker.name}’s voice`,
    speaking: `${speaker.name} is speaking`,
    paused: 'Paused',
    finished: 'Episode complete',
    guest: isThinking ? 'The hosts are thinking…' : 'Your turn',
    error: 'Voice playback unavailable. Try again or open the transcript.',
  }[phase];

  const playLabel = {
    ready: 'Play episode',
    starting: 'Starting…',
    speaking: 'Pause',
    paused: 'Resume',
    finished: 'Play again',
    guest: 'Episode on hold',
    error: 'Retry playback',
  }[phase];

  const guestLabel = guest ? {
    requesting: 'Opening microphone…',
    listening: 'Listening…',
    speaking: 'Done speaking',
    finishing: 'Thinking…',
    typing: 'Your comment',
  }[guest.phase] : 'Join podcast';

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 ref={heading} tabIndex={-1}>AI Podcast</h1>
        <button type="button" className={styles.secondary} onClick={onClose}>
          <span aria-hidden="true">← </span>Back to Dev Wrapped
        </button>
      </header>

      <div className={styles.layout}>
        <section className={styles.studio} aria-label="Podcast player">
          <div className={styles.stage} data-speaking={isSpeaking}>
            <div className={styles.voiceOrb} aria-hidden="true" />
            <div className={styles.table} aria-hidden="true" />
            <div className={styles.thinking} data-visible={isThinking} aria-hidden="true">
              <i /><i /><i />
            </div>
            <ul className={styles.seats} data-count={selectedHosts.length} aria-label="Hosts at the table">
              {selectedHosts.map((host) => (
                <li
                  key={host.id}
                  className={styles.seat}
                  data-host={host.id}
                  data-active={isSpeaking && speaker === host}
                  style={{ '--host-color': host.color } as CSSProperties}
                >
                  <div className={styles.avatar}>
                    <Duck host={host} />
                  </div>
                  <span className={styles.nameplate}>{host.name}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.playback}>
            <div className={styles.caption}>
              <p className={styles.status} role="status">
                <span aria-hidden="true" />{status}
              </p>
              {phase === 'guest' ? (
                <p className={styles.line}>{guest?.text || 'Share a thought or ask a question about this topic.'}</p>
              ) : hasStarted ? (
                <>
                  {reply && <p className={styles.guestQuote}><strong>You:</strong> {reply.comment}</p>}
                  <p className={styles.line}>{reply?.text ?? topic.turns[turn]}</p>
                </>
              ) : (
                <h2>{topic.title}</h2>
              )}
            </div>
            <div className={styles.transport}>
              <div className={styles.actions}>
                <button
                  type="button"
                  disabled={phase === 'starting' || phase === 'guest'}
                  onClick={isSpeaking ? pause : play}
                  className={styles.primary}
                >
                  <span aria-hidden="true">{isSpeaking ? 'Ⅱ' : '▶'}</span>
                  {playLabel}
                </button>
                {hasStarted && phase !== 'finished' && (
                  <button type="button" onClick={resetEpisode} className={styles.secondary}>Stop</button>
                )}
              </div>
              <button
                type="button"
                className={styles.joinBubble}
                data-speaking={isGuestSpeaking}
                data-listening={isWaitingForGuest}
                aria-label={guest?.phase === 'listening' ? 'Finish listening' : undefined}
                aria-expanded={!!guest}
                aria-controls="podcast-guest"
                disabled={(!!reply && phase !== 'finished' && phase !== 'error') ||
                  guest?.phase === 'requesting' || guest?.phase === 'finishing' || guest?.phase === 'typing'}
                onClick={() => {
                  if (guest) {
                    guestTurn.finish();
                  } else {
                    beginGuest();
                    guestTurn.start();
                  }
                }}
              >
                <span className={styles.guestWave} aria-hidden="true"><i /><i /><i /></span>
                {guestLabel}
              </button>
              <progress aria-label="Episode progress" max={topic.turns.length} value={phase === 'finished' ? topic.turns.length : turn} />
            </div>
            {guest && (guest.phase === 'requesting' || guest.phase === 'listening' ||
              guest.phase === 'speaking' || guest.phase === 'finishing') && (
              <div className={styles.userRow} aria-hidden="true">
                <div className={styles.userBubble} data-phase={guest.phase}>
                  <span className={styles.userWave}><i /><i /><i /><i /><i /><i /><i /></span>
                </div>
              </div>
            )}
            {guest && (
              <div className={styles.guestPanel} id="podcast-guest">
                <p role="status">
                  {guest.hint ?? {
                    requesting: 'Allow microphone access to take your turn.',
                    listening: 'Microphone on. Share a short comment in English when you’re ready.',
                    speaking: 'Listening to you…',
                    finishing: 'The hosts are thinking about what you said…',
                    typing: 'Type your comment below.',
                  }[guest.phase]}
                </p>
                {guest.phase === 'typing' && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      guestTurn.submit(guest.text);
                    }}
                  >
                    <label htmlFor="podcast-comment">Your comment</label>
                    <textarea
                      id="podcast-comment"
                      rows={2}
                      maxLength={GUEST_COMMENT_LIMIT}
                      value={guest.text}
                      onChange={(event) => guestTurn.edit(event.target.value)}
                    />
                    <button type="submit" className={styles.primary} disabled={!guest.text.trim()}>
                      Send comment
                    </button>
                  </form>
                )}
                <div className={styles.guestOptions}>
                  {guest.phase !== 'typing' && (
                    <button type="button" className={styles.secondary} onClick={() => guestTurn.typeInstead()}>
                      Type instead
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => {
                      guestTurn.close();
                      cancelGuest();
                    }}
                  >Cancel</button>
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className={styles.settings} aria-label="Podcast settings">
          <fieldset className={styles.topicPicker}>
            <legend>Topic</legend>
            {PODCAST_TOPICS.map(({ title }, i) => (
              <label key={title} className={styles.topic} data-selected={topicIndex === i}>
                <input
                  type="radio"
                  name="podcast-topic"
                  checked={topicIndex === i}
                  onChange={() => {
                    resetEpisode();
                    setTopicIndex(i);
                  }}
                />
                {title}
              </label>
            ))}
          </fieldset>

          <fieldset className={styles.hostPicker} aria-describedby="podcast-host-hint">
            <legend>Hosts</legend>
            <p id="podcast-host-hint">Choose 1–3 hosts.</p>
            <div className={styles.hostOptions}>
              {PODCAST_HOSTS.map((host) => (
                <label
                  key={host.id}
                  className={styles.hostOption}
                  data-selected={selectedHosts.includes(host)}
                  style={{ '--host-color': host.color } as CSSProperties}
                >
                  <input
                    type="checkbox"
                    checked={selectedHosts.includes(host)}
                    disabled={selectedHosts.length === 1 && selectedHosts.includes(host)}
                    onChange={() => toggleHost(host)}
                  />
                  <span className={styles.hostInfo}>
                    <span>{host.name}</span>
                    <small>{host.personality}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <details className={styles.transcript}>
            <summary>Episode transcript</summary>
            <ol>
              {topic.turns.map((line, i) => (
                <li key={line} aria-current={hasStarted && turn === i ? 'step' : undefined}>
                  <strong>{selectedHosts[i % selectedHosts.length].name}</strong>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
            {lastExchange && (
              <div className={styles.transcriptExchange}>
                <p><strong>You:</strong> {lastExchange.comment}</p>
                <p><strong>{lastExchange.host.name}:</strong> {lastExchange.text}</p>
              </div>
            )}
          </details>
        </aside>
      </div>
    </main>
  );
}
