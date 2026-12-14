'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const SONGS = {
  'slow-experience': { title: 'Slow Experience', src: '/landing-slow-experience.mp3' },
  'as-it-was': { title: 'As It Was', src: '/landing-as-it-was.mp3' },
  'in-this-shirt': { title: 'In This Shirt', src: '/landing-in-this-shirt.mp3' },
};

export type ThemeSong = keyof typeof SONGS;

interface LandingMusicProps {
  children: ReactNode;
  muted: boolean;
  onMuteChange: (muted: boolean) => void;
  song: ThemeSong;
  onSongChange: (song: ThemeSong) => void;
  theme: 'system' | 'light' | 'dark';
}

export default function LandingMusic({
  children,
  muted,
  onMuteChange,
  song,
  onSongChange,
  theme,
}: LandingMusicProps) {
  const trackRef = useRef<HTMLAudioElement>(null);
  const needsInteraction = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || muted) return;

    void track.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        needsInteraction.current = true;
      }
    });
    return () => track.pause();
  }, [muted]);

  const playFromClick = (track: HTMLAudioElement) => {
    void track.play().catch(() => {
      if (track.paused) setPlaying(false);
    });
  };

  const mute = () => {
    trackRef.current?.pause();
    onMuteChange(true);
  };

  return (
    <div
      className="app-bg landing-theme relative isolate min-h-dvh"
      data-theme={theme}
      onClickCapture={(event) => {
        if (muted || (event.target instanceof Element && event.target.closest('[data-landing-control]'))) return;

        const track = trackRef.current;
        if (needsInteraction.current && track?.paused) {
          playFromClick(track);
          return;
        }

        mute();
      }}
    >
      <audio
        ref={trackRef}
        src={SONGS[song].src}
        autoPlay={!muted}
        loop
        onPlay={() => {
          needsInteraction.current = false;
          setPlaying(true);
        }}
        onEmptied={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <div
        data-landing-control=""
        className="landing-audio-controls relative z-10 flex items-center justify-end gap-2 px-4 pt-4 min-[1120px]:absolute min-[1120px]:right-4 min-[1120px]:top-5 min-[1120px]:p-0"
      >
        <label className="landing-surface flex items-center gap-2 rounded-full border pl-3 pr-1.5 text-xs font-semibold max-[359px]:flex-col max-[359px]:items-stretch max-[359px]:gap-1 max-[359px]:rounded-xl max-[359px]:p-1.5">
          <span className="max-[359px]:px-2">Theme song</span>
          <select
            className="landing-select rounded-full px-2 py-2 text-xs"
            value={song}
            onChange={(event) => {
              const nextSong = event.currentTarget.value as ThemeSong;
              // Set the new source before playing, while the selection grants media activation.
              flushSync(() => onSongChange(nextSong));
              const track = trackRef.current;
              if (!muted && track) playFromClick(track);
            }}
          >
            {Object.entries(SONGS).map(([id, { title }]) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="landing-surface shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors"
          onClick={() => {
            const track = trackRef.current;
            if (!track) return;

            if (!track.paused) {
              mute();
            } else {
              onMuteChange(false);
              playFromClick(track);
            }
          }}
        >
          {playing && !muted ? 'Mute music' : 'Unmute music'}
        </button>
      </div>
      {children}
    </div>
  );
}
