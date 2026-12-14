'use client';

import { useEffect, useRef, useState } from 'react';

export default function LandingBackground() {
  const [showVideo, setShowVideo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const query = window.matchMedia(
      '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
    );
    const update = () => {
      setShowVideo(query.matches);
      setPlaying(false);
      setFailed(false);
    };
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  if (!showVideo) return null;

  return (
    <>
      <div aria-hidden="true" className="landing-video-backdrop">
        <video
          ref={videoRef}
          className="landing-video"
          src="/landing-programming.mp4"
          poster="/landing-programming-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      </div>

      {!failed && (
        <button
          type="button"
          className="landing-surface fixed bottom-4 right-4 z-10 rounded-full border px-3 py-2 text-xs font-semibold transition-colors"
          onClick={async () => {
            const video = videoRef.current;
            if (!video) return;

            if (video.paused) {
              try {
                await video.play();
              } catch {
                setPlaying(false);
              }
            } else {
              video.pause();
            }
          }}
        >
          {playing ? 'Pause background' : 'Play background'}
        </button>
      )}
    </>
  );
}
