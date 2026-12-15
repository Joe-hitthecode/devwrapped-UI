'use client';

import { useEffect, useRef, useState } from 'react';
import type { DevProfile, RoastIntensity } from '@/lib/sample-data';
import {
  drawShareCard,
  shareCaption,
  SHARE_SIZES,
  type ShareFormat,
} from '@/lib/share-card';
import styles from './WrapExperience.module.css';

interface ShareCardProps {
  profile: DevProfile;
  intensity: RoastIntensity;
  onBack: () => void;
}

export default function ShareCard({ profile, intensity, onBack }: ShareCardProps) {
  const [format, setFormat] = useState<ShareFormat>('portrait');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawShareCard(canvas, profile, intensity, format);
  }, [profile, intensity, format]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dev-wrapped-2026-${profile.handle}-${format}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const shareFacebook = () => {
    const link = new URL('/', window.location.origin);
    link.searchParams.set('wrap', profile.handle);
    link.searchParams.set('roast', intensity);
    const url = encodeURIComponent(link.href);
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      '_blank',
      'noopener,noreferrer,width=600,height=500',
    );
  };

  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(shareCaption(profile, intensity));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const size = SHARE_SIZES[format];

  return (
    <div className={`${styles.screen} flex min-h-dvh flex-col px-5 pb-6 pt-6`}>
      <span className="inline-block self-start rounded-full bg-brand-lime px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
        {profile.source ? 'Public GitHub data' : 'Sample data'}
      </span>

      <h2 className="mt-4 text-[34px] font-black leading-none">
        Your share card
        <br />
        <span className="gradient-text">2026</span>
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-neutral-300">
        A card built for posting. Pick a size, download it, and share it.
      </p>

      <div className={styles.shareLayout}>
        <div className={styles.sharePreview}>
          <div className="mt-4 flex gap-2">
            {(['portrait', 'square'] as ShareFormat[]).map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={`flex-1 rounded-xl border py-2.5 text-sm font-bold ${
                  format === f
                    ? 'border-brand-pink bg-brand-pink text-white'
                    : 'border-neutral-800 bg-[#16161E] text-white'
                }`}
              >
                {SHARE_SIZES[f].label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex justify-center">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[380px] rounded-2xl border border-neutral-800 shadow-2xl"
              style={{ aspectRatio: `${size.w} / ${size.h}` }}
            />
          </div>
        </div>

        <div className={styles.shareActions}>
          <button
            onClick={download}
            className="btn-primary mt-4 w-full rounded-xl py-3.5 text-base font-extrabold text-white active:scale-[0.98]"
          >
            Download PNG
          </button>

          <button
            onClick={shareFacebook}
            className="mt-2.5 w-full rounded-xl bg-[#1877F2] py-3.5 text-base font-extrabold text-white active:scale-[0.98]"
          >
            Share on Facebook
          </button>

          <div className="mt-4 rounded-2xl border border-neutral-800 bg-[#16161E] p-4">
            <h4 className="text-[15px] font-extrabold">Instagram</h4>
            <p className="mb-3 mt-1.5 text-[13px] leading-relaxed text-neutral-400">
              Instagram has no web share button, so download the card above and post
              it from your phone. Copy the caption below to paste with it.
            </p>
            <p className="rounded-xl bg-black/40 p-3 [overflow-wrap:anywhere] text-[13px] leading-relaxed text-neutral-300">
              {shareCaption(profile, intensity)}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={download}
                className="flex-1 rounded-xl border border-neutral-700 bg-[#16161E] py-3 text-sm font-bold text-white"
              >
                Download for Instagram
              </button>
              <button
                onClick={copyCaption}
                className="flex-1 rounded-xl bg-brand-green py-3 text-sm font-extrabold text-black"
              >
                {copied ? 'Caption copied!' : 'Copy caption'}
              </button>
            </div>
          </div>

          <button onClick={onBack} className="mt-4 text-[13px] text-neutral-500 underline">
            Back to Top 5s
          </button>
        </div>
      </div>
    </div>
  );
}
