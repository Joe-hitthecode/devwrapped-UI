import { useCallback, useEffect, useRef, useState } from 'react';

type GuestTurn = {
  phase: 'requesting' | 'listening' | 'speaking' | 'finishing' | 'typing';
  text: string;
  hint?: string;
};

type Capture = {
  id: number;
  context: AudioContext;
  stream?: MediaStream;
  node?: AudioWorkletNode;
  chunks: Float32Array[];
  frames: number;
  loudChunks: number;
  peakRms: number;
  lastSpeechFrame: number;
  speechStart?: number;
  finishing: boolean;
};

type TranscriptionEvent =
  | { type: 'ready'; id: number }
  | { type: 'transcript'; id: number; text: string }
  | { type: 'error'; id: number };

const TRANSCRIPTION_RATE = 16000;
export const GUEST_COMMENT_LIMIT = 280;

function releaseMicrophone(capture: Capture) {
  if (capture.node) {
    capture.node.port.onmessage = null;
    capture.node.disconnect();
    capture.node = undefined;
  }
  capture.stream?.getTracks().forEach((track) => track.stop());
  capture.stream = undefined;
  if (capture.context.state !== 'closed') void capture.context.close().catch(() => {});
}

async function audioForWhisper(capture: Capture): Promise<Float32Array> {
  const rate = capture.context.sampleRate;
  const recorded = new Float32Array(capture.frames);
  let offset = 0;
  for (const chunk of capture.chunks) {
    recorded.set(chunk, offset);
    offset += chunk.length;
  }

  const from = Math.max(0, (capture.speechStart ?? 0) - Math.floor(rate * 0.25));
  const to = capture.speechStart === undefined
    ? recorded.length
    : Math.min(recorded.length, capture.lastSpeechFrame + Math.floor(rate * 0.2));
  const clip = recorded.subarray(from, to);
  if (rate === TRANSCRIPTION_RATE) return clip;

  const output = new OfflineAudioContext(1, Math.ceil(clip.length * TRANSCRIPTION_RATE / rate), TRANSCRIPTION_RATE);
  const buffer = output.createBuffer(1, clip.length, rate);
  buffer.getChannelData(0).set(clip);
  const source = output.createBufferSource();
  source.buffer = buffer;
  source.connect(output.destination);
  source.start();
  return (await output.startRendering()).getChannelData(0);
}

export function usePodcastGuest(onComment: (comment: string) => void) {
  const [guest, setGuest] = useState<GuestTurn | null>(null);
  const active = useRef<Capture | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const modelReady = useRef(false);
  const nextId = useRef(0);

  const disposeWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    modelReady.current = false;
  }, []);

  const cancelCapture = useCallback(() => {
    const capture = active.current;
    if (!capture) return;
    active.current = null;
    releaseMicrophone(capture);
    if (capture.finishing || !modelReady.current) disposeWorker();
  }, [disposeWorker]);

  useEffect(() => () => {
    cancelCapture();
    disposeWorker();
  }, [cancelCapture, disposeWorker]);

  function close() {
    cancelCapture();
    setGuest(null);
  }

  function submit(text: string) {
    const comment = text.trim().slice(0, GUEST_COMMENT_LIMIT);
    if (!comment) return;
    close();
    onComment(comment);
  }

  function typeInstead(hint?: string) {
    cancelCapture();
    setGuest((previous) => ({ phase: 'typing', text: previous?.text ?? '', hint }));
  }

  async function finish() {
    const capture = active.current;
    const worker = workerRef.current;
    if (!capture || !worker || !capture.node || capture.finishing) return;
    const rate = capture.context.sampleRate;
    if (capture.frames < rate * 0.2 || capture.peakRms < 0.004) {
      typeInstead('No speech was captured. You can type your comment below.');
      return;
    }

    capture.finishing = true;
    releaseMicrophone(capture);
    setGuest({
      phase: 'finishing',
      text: '',
      hint: modelReady.current ? 'The hosts are thinking about what you said…' : 'The hosts are warming up for the first time…',
    });
    try {
      const audio = await audioForWhisper(capture);
      if (active.current === capture) {
        worker.postMessage({ type: 'transcribe', id: capture.id, audio }, [audio.buffer]);
      }
    } catch {
      if (active.current === capture) {
        typeInstead('Your recording could not be transcribed. You can type your comment instead.');
      }
    }
  }

  function record(capture: Capture, chunk: Float32Array) {
    if (active.current !== capture || capture.finishing) return;
    const rate = capture.context.sampleRate;
    const rms = Math.sqrt(chunk.reduce((sum, sample) => sum + sample * sample, 0) / chunk.length);
    capture.chunks.push(chunk);
    capture.frames += chunk.length;
    capture.loudChunks = rms >= 0.012 ? capture.loudChunks + 1 : 0;
    capture.peakRms = Math.max(capture.peakRms, rms);

    if (rms >= 0.012) capture.lastSpeechFrame = capture.frames;
    if (capture.speechStart === undefined && capture.loudChunks >= 2) {
      capture.speechStart = Math.max(0, capture.frames - chunk.length * 2);
      setGuest({ phase: 'speaking', text: '' });
    }

    if (capture.speechStart === undefined) {
      while (capture.frames > rate * 4) {
        capture.frames -= capture.chunks.shift()!.length;
      }
    } else if (capture.frames - capture.lastSpeechFrame >= rate ||
      capture.frames - capture.speechStart >= rate * 20) {
      void finish();
    }
  }

  async function start() {
    if (active.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined' ||
      typeof AudioContext === 'undefined' || typeof Worker === 'undefined') {
      typeInstead('Voice input is unavailable in this browser. Type your comment below.');
      return;
    }

    setGuest({ phase: 'requesting', text: '' });
    let capture: Capture | undefined;
    try {
      const context = new AudioContext();
      const session: Capture = {
        id: ++nextId.current,
        context,
        chunks: [],
        frames: 0,
        loudChunks: 0,
        peakRms: 0,
        lastSpeechFrame: 0,
        finishing: false,
      };
      capture = session;
      active.current = session;
      await Promise.all([
        context.resume(),
        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((stream) => {
          if (active.current === session) session.stream = stream;
          else stream.getTracks().forEach((track) => track.stop());
        }),
      ]);
      if (active.current !== session || !session.stream) return;

      await context.audioWorklet.addModule('/podcast/microphone-worklet.js');
      if (active.current !== session) return;

      const worker = workerRef.current ?? new Worker('/podcast/transcribe-worker.mjs', { type: 'module' });
      workerRef.current = worker;
      function modelError() {
        if (workerRef.current !== worker) return;
        disposeWorker();
        if (active.current === session) {
          typeInstead('The speech model could not run. You can type your comment instead.');
        }
      }
      worker.onerror = modelError;
      worker.onmessage = ({ data }: MessageEvent<TranscriptionEvent>) => {
        if (data.type === 'ready') modelReady.current = true;
        if (data.id !== session.id || active.current !== session) return;
        if (data.type === 'ready' && session.finishing) {
          setGuest({ phase: 'finishing', text: '' });
        } else if (data.type === 'transcript') {
          session.finishing = false;
          if (data.text?.trim()) submit(data.text);
          else typeInstead('Whisper did not recognize speech. You can type your comment below.');
        } else if (data.type === 'error') {
          modelError();
        }
      };

      const source = context.createMediaStreamSource(session.stream);
      const node = new AudioWorkletNode(context, 'podcast-microphone', {
        channelCount: 1,
        channelCountMode: 'explicit',
      });
      session.node = node;
      node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => record(session, data);
      node.onprocessorerror = () => {
        if (active.current === session) typeInstead('The microphone stopped. You can type your comment instead.');
      };
      // The worklet sends samples to the app and emits silence to the speakers.
      source.connect(node).connect(context.destination);
      setGuest({ phase: 'listening', text: '' });
      if (!modelReady.current) worker.postMessage({ type: 'prepare', id: session.id });
    } catch (error) {
      if (capture && active.current !== capture) return;
      const blocked = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError');
      typeInstead(blocked
        ? 'Microphone access was blocked. You can still type your comment.'
        : 'The microphone could not start. You can type your comment below.');
    }
  }

  function edit(text: string) {
    setGuest((previous) => previous ? { ...previous, text } : previous);
  }

  return { guest, start, finish, typeInstead, edit, submit, close };
}
