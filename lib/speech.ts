import { useSyncExternalStore } from 'react';

// Narration helper. Uses ElevenLabs through the /tts Netlify function (the API key
// stays on the server) and falls back to the browser's speechSynthesis if that fails.

const TTS_URL = '/.netlify/functions/tts';
const CACHE_LIMIT = 30;

const audioCache = new Map<string, string>(); // text -> object URL, so replays don't spend credits
// One shared element, unlocked by the user's first tap/click/key press. Browsers (Safari
// especially) only allow autoplay on an element that a gesture has already played.
let audio: HTMLAudioElement | null = null;
let unlocked = false;
let pending: (() => void) | null = null;
const SILENCE = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

function sharedAudio() {
  if (!audio) audio = new Audio();
  return audio;
}

function unlock() {
  if (pending) {
    const retry = pending;
    pending = null;
    retry();
    return;
  }
  if (unlocked) return;
  const player = sharedAudio();
  if (!player.paused) { // narration already playing, so the browser clearly allows it
    unlocked = true;
    return;
  }
  player.src = SILENCE;
  void player.play().then(() => {
    unlocked = true;
    if (player.src === SILENCE) player.pause();
  }, () => { /* try again on the next gesture */ });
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

async function audioUrl(text: string, signal: AbortSignal) {
  const cached = audioCache.get(text);
  if (cached) return cached;
  const response = await fetch(TTS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('audio')) throw new Error('tts unavailable');
  const url = URL.createObjectURL(await response.blob());
  if (audioCache.size >= CACHE_LIMIT) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) {
      URL.revokeObjectURL(audioCache.get(oldest)!);
      audioCache.delete(oldest);
    }
  }
  audioCache.set(text, url);
  return url;
}

export function speak(text: string, opts?: SpeakOptions) {
  if (typeof window === 'undefined') return;
  stopSpeak();
  const mine = ++token;
  controller = new AbortController();
  audioUrl(text, controller.signal)
    .then((url) => {
      if (mine !== token) return;
      const player = sharedAudio();
      player.onended = opts?.onEnd ?? null;
      player.src = url;
      const play = () => {
        void player.play().then(() => {
          unlocked = true;
        }, (error: unknown) => {
          if (mine !== token) return;
          if (error instanceof DOMException && error.name === 'NotAllowedError') {
            pending = play; // Retry synchronously during the next gesture.
          } else {
            browserSpeak(text, opts);
          }
        });
      };
      play();
    })
    .catch(() => {
      if (mine === token) browserSpeak(text, opts);
    });
}

export function stopSpeak() {
  token++;
  controller?.abort();
  controller = null;
  pending = null;
  if (audio) {
    audio.onended = null;
    audio.pause();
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
