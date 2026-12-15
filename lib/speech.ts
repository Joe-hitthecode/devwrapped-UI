import { useSyncExternalStore } from 'react';
import { music } from './music';

// Narration helper. Uses ElevenLabs through the /tts Netlify function (the API key
// stays on the server) and falls back to the browser's speechSynthesis if that fails.

const TTS_URL = '/.netlify/functions/tts';
const CACHE_LIMIT = 30;

const HOST_GAIN = 0.55;
const audioCache = new Map<string, ArrayBuffer>();
let voice: AudioBufferSourceNode | null = null;
let pending: (() => void) | null = null;

function unlock() {
  if (pending) {
    const retry = pending;
    pending = null;
    retry();
  }
  music.audioContext();
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'touchend', 'keydown', 'click'] as const) {
    window.addEventListener(type, unlock, { passive: true });
  }
}
let controller: AbortController | null = null;
let token = 0;

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  /** Called when the narration finishes on its own (not when stopSpeak cancels it). */
  onEnd?: () => void;
}

function browserSpeak(text: string, opts?: SpeakOptions) {
  if (!('speechSynthesis' in window)) {
    opts?.onEnd?.();
    return;
  }
  const mine = token;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.volume = HOST_GAIN;
  u.rate = opts?.rate ?? 1.05;
  u.pitch = opts?.pitch ?? 1;
  u.onend = () => {
    if (mine === token) opts?.onEnd?.();
  };
  u.onerror = (event) => {
    if (mine !== token) return;
    if (event.error === 'not-allowed') pending = () => browserSpeak(text, opts);
    else opts?.onEnd?.();
  };
  window.speechSynthesis.speak(u);
}

async function audioBytes(text: string, signal: AbortSignal) {
  const cached = audioCache.get(text);
  if (cached) return cached;
  const response = await fetch(TTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('audio')) throw new Error('tts unavailable');
  const bytes = await response.arrayBuffer();
  if (signal.aborted) throw new Error('cancelled');
  if (audioCache.size >= CACHE_LIMIT) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) audioCache.delete(oldest);
  }
  audioCache.set(text, bytes);
  return bytes;
}

async function playHost(text: string, signal: AbortSignal, opts?: SpeakOptions) {
  const ctx = music.audioContext();
  if (!ctx) throw new Error('Web Audio unavailable');
  const bytes = await audioBytes(text, signal);
  if (signal.aborted) return;
  // decodeAudioData detaches its input. Keep the cached MP3 intact for replay.
  const buffer = await ctx.decodeAudioData(bytes.slice(0));
  if (signal.aborted) return;
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  volume.gain.value = HOST_GAIN;
  source.buffer = buffer;
  source.connect(volume);
  volume.connect(ctx.destination);
  source.onended = () => {
    volume.disconnect();
    if (voice !== source) return;
    voice = null;
    opts?.onEnd?.();
  };
  voice = source;
  source.start();
}

export function speak(text: string, opts?: SpeakOptions) {
  if (typeof window === 'undefined') return;
  stopSpeak();
  controller = new AbortController();
  const request = controller;
  // Don't wait through a slow network request while the card is already visible.
  const timeout = window.setTimeout(() => {
    request.abort();
    browserSpeak(text, opts);
  }, 5000);
  request.signal.addEventListener('abort', () => window.clearTimeout(timeout), { once: true });
  void playHost(text, request.signal, opts)
    .catch(() => {
      if (!request.signal.aborted) browserSpeak(text, opts);
    })
    .finally(() => window.clearTimeout(timeout));
}

export function stopSpeak() {
  token++;
  controller?.abort();
  controller = null;
  pending = null;
  if (voice) {
    voice.stop();
    voice = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

// ---- Narration mute (persisted, shared across components) ------------------

const MUTE_KEY = 'dev-wrapped-narration-muted';
let sessionMuted = false;
const listeners = new Set<() => void>();

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return sessionMuted;
  }
}

export function setNarrationMuted(muted: boolean) {
  sessionMuted = muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    /* storage unavailable: the choice just won't persist */
  }
  if (muted) stopSpeak();
  listeners.forEach((listener) => listener());
}

export function useNarrationMuted(): [boolean, (muted: boolean) => void] {
  const muted = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readMuted,
    () => false,
  );
  return [muted, setNarrationMuted];
}
