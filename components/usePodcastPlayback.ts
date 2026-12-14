import { useCallback, useEffect, useRef, useState } from 'react';
import { PODCAST_HOSTS, type PodcastHost } from '@/lib/podcast';
import { stopSpeak } from '@/lib/speech';

type Playback = {
  phase: 'ready' | 'starting' | 'speaking' | 'paused' | 'finished' | 'guest' | 'error';
  turn: number;
  reply?: GuestReply;
};

export type GuestReply = {
  host: PodcastHost;
  comment: string;
  text: string;
  continueEpisode: boolean;
};

export function usePodcastPlayback(turns: readonly string[], hosts: readonly PodcastHost[]) {
  const [playback, setPlayback] = useState<Playback>({ phase: 'ready', turn: 0 });
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const beforeGuest = useRef<Playback | null>(null);

  const cancelTurn = useCallback(() => {
    if (!current.current) return;
    current.current = null;
    stopSpeak();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  }, []);

  useEffect(() => cancelTurn, [cancelTurn]);

  function stop() {
    cancelTurn();
    beforeGuest.current = null;
    setPlayback({ phase: 'ready', turn: 0 });
  }

  function speakLine(text: string, host: PodcastHost, turn: number, onEnd: () => void, reply?: GuestReply) {
    const line = { turn, reply };
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setPlayback({ ...line, phase: 'error' });
      return;
    }
    const synth = window.speechSynthesis;
    const english = synth.getVoices().filter((voice) => /^en(?:-|$)/i.test(voice.lang));
    const local = english.filter((voice) => voice.localService);
    const voices = local.length ? local : english;

    const utterance = new SpeechSynthesisUtterance(text);
    if (voices.length) utterance.voice = voices[PODCAST_HOSTS.indexOf(host) % voices.length];
    utterance.lang = utterance.voice?.lang ?? 'en-US';
    utterance.rate = host.rate;
    utterance.pitch = host.pitch;

    function failed() {
      if (current.current !== utterance) return;
      current.current = null;
      setPlayback({ ...line, phase: 'error' });
    }

    utterance.onstart = () => {
      if (current.current === utterance) setPlayback({ ...line, phase: 'speaking' });
    };
    utterance.onend = () => {
      if (current.current !== utterance) return;
      current.current = null;
      onEnd();
    };
    utterance.onerror = failed;
    current.current = utterance;
    setPlayback({ ...line, phase: 'starting' });
    try {
      synth.speak(utterance);
    } catch {
      failed();
    }
  }

  function speakEpisode(turn: number) {
    speakLine(turns[turn], hosts[turn % hosts.length], turn, () => {
      if (turn + 1 < turns.length) speakEpisode(turn + 1);
      else setPlayback({ phase: 'finished', turn });
    });
  }

  function speakReply(reply: GuestReply, turn: number) {
    speakLine(reply.text, reply.host, turn, () => {
      if (reply.continueEpisode) speakEpisode(turn);
      else setPlayback({ phase: 'finished', turn, reply });
    }, reply);
  }

  function play() {
    if (playback.phase === 'paused' && current.current) {
      window.speechSynthesis.resume();
      setPlayback({ ...playback, phase: 'speaking' });
      return;
    }
    cancelTurn();
    if (playback.phase === 'error' && playback.reply) speakReply(playback.reply, playback.turn);
    else speakEpisode(playback.phase === 'error' || playback.phase === 'paused' ? playback.turn : 0);
  }

  function pause() {
    if (!current.current) return;
    window.speechSynthesis.pause();
    setPlayback({ ...playback, phase: 'paused' });
  }

  function beginGuest() {
    beforeGuest.current = playback;
    cancelTurn();
    setPlayback({ phase: 'guest', turn: playback.turn });
  }

  function cancelGuest() {
    const previous = beforeGuest.current;
    if (!previous) return;
    beforeGuest.current = null;
    if (previous.phase === 'speaking' || previous.phase === 'starting') speakEpisode(previous.turn);
    else setPlayback(previous);
  }

  function respondToGuest(comment: string, text: string) {
    const previous = beforeGuest.current;
    if (!previous) return;
    beforeGuest.current = null;
    const hostIndex = previous.phase === 'ready' ? 0 : (previous.turn + 1) % hosts.length;
    const reply = { host: hosts[hostIndex], comment, text, continueEpisode: previous.phase !== 'finished' };
    speakReply(reply, previous.turn);
    return reply;
  }

  return { playback, play, pause, stop, beginGuest, cancelGuest, respondToGuest };
}
