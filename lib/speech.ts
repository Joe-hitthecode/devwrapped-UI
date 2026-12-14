// Narration helper. Uses ElevenLabs through the /tts Netlify function (the API key
// stays on the server) and falls back to the browser's speechSynthesis if that fails.

const TTS_URL = '/.netlify/functions/tts';
const CACHE_LIMIT = 30;

const audioCache = new Map<string, string>(); // text -> object URL, so replays don't spend credits
let audio: HTMLAudioElement | null = null;
let controller: AbortController | null = null;
let token = 0;

function browserSpeak(text: string, opts?: { rate?: number; pitch?: number }) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = opts?.rate ?? 1.05;
  u.pitch = opts?.pitch ?? 1;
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

export function speak(text: string, opts?: { rate?: number; pitch?: number }) {
  if (typeof window === 'undefined') return;
  stopSpeak();
  const mine = ++token;
  controller = new AbortController();
  audioUrl(text, controller.signal)
    .then((url) => {
      if (mine !== token) return;
      audio = new Audio(url);
      return audio.play();
    })
    .catch(() => {
      if (mine === token) browserSpeak(text, opts);
    });
}

export function stopSpeak() {
  token++;
  controller?.abort();
  controller = null;
  audio?.pause();
  audio = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
