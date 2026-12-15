// Generated lofi for wrap cards and reels. The host shares the AudioContext.

export interface Vibe {
  name: string;
  bpm: number;
  /** Four bars of chord voicings, frequencies in Hz. */
  chords: number[][];
  /** Bass root per bar, frequencies in Hz. */
  roots: number[];
  swing: number;
}

export const VIBES: Record<string, Vibe> = {
  'Night Owl': {
    name: 'Midnight Static',
    bpm: 70,
    chords: [
      [220, 261.63, 293.66, 329.63],
      [174.61, 220, 261.63, 329.63],
      [261.63, 329.63, 392, 493.88],
      [196, 246.94, 293.66, 329.63],
    ],
    roots: [110, 87.31, 130.81, 98],
    swing: 0.18,
  },
  'Weekend Warrior': {
    name: 'Saturday Gold',
    bpm: 88,
    chords: [
      [261.63, 329.63, 392, 493.88],
      [220, 261.63, 329.63, 392],
      [293.66, 349.23, 440, 523.25],
      [196, 246.94, 293.66, 349.23],
    ],
    roots: [130.81, 110, 146.83, 98],
    swing: 0.12,
  },
  'Burst Coder': {
    name: 'Neon Rush',
    bpm: 100,
    chords: [
      [293.66, 349.23, 440, 523.25],
      [233.08, 293.66, 349.23, 440],
      [174.61, 220, 261.63, 329.63],
      [261.63, 329.63, 392, 493.88],
    ],
    roots: [146.83, 116.54, 87.31, 130.81],
    swing: 0.08,
  },
  'Steady Machine': {
    name: 'Assembly Line',
    bpm: 80,
    chords: [
      [164.81, 196, 246.94, 293.66],
      [261.63, 329.63, 392, 493.88],
      [196, 246.94, 293.66, 392],
      [293.66, 369.99, 440, 587.33],
    ],
    roots: [82.41, 130.81, 98, 146.83],
    swing: 0.1,
  },
  '9-to-5er': {
    name: 'Coffee Break',
    bpm: 76,
    chords: [
      [174.61, 220, 261.63, 329.63],
      [164.81, 196, 246.94, 293.66],
      [293.66, 349.23, 440, 523.25],
      [261.63, 329.63, 392, 493.88],
    ],
    roots: [87.31, 82.41, 146.83, 130.81],
    swing: 0.16,
  },
};

export function vibeForPersona(persona: string): Vibe {
  if (Object.hasOwn(VIBES, persona)) return VIBES[persona];
  let hash = 0;
  for (const char of persona) hash = (Math.imul(31, hash) + char.codePointAt(0)!) >>> 0;
  const tracks = Object.values(VIBES);
  return tracks[hash % tracks.length];
}

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private modeBus: GainNode | null = null;
  private shortNoise: AudioBuffer | null = null;
  private mode: 'lofi' | null = null;
  private vibe: Vibe | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private crackle: AudioBufferSourceNode | null = null;

  private ensure(): boolean {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AC();
        this.shortNoise = this.noiseBuffer(0.05);
        this.master = this.ctx.createGain();
        this.master.gain.value = 1;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  // The host shares the unlocked output, but has a separate gain from the music bus.
  audioContext() {
    return this.ensure() ? this.ctx : null;
  }

  private noiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx as AudioContext;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Start a fresh mode bus. Any notes scheduled on the old bus die with it. */
  private newBus(): GainNode | null {
    if (!this.ctx || !this.master) return null;
    if (this.modeBus) {
      try {
        this.modeBus.disconnect();
      } catch {
        /* already gone */
      }
    }
    const bus = this.ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.master);
    this.modeBus = bus;
    return bus;
  }

  private stopScheduler() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.crackle) {
      try {
        this.crackle.stop();
      } catch {
        /* already stopped */
      }
      this.crackle = null;
    }
    if (this.modeBus) {
      try {
        this.modeBus.disconnect();
      } catch {
        /* already gone */
      }
      this.modeBus = null;
    }
    this.mode = null;
    this.vibe = null;
  }

  /** Stop all music immediately. */
  stop() {
    this.stopScheduler();
  }

  // ---- lofi instruments ---------------------------------------------------

  private kick(t: number) {
    const ctx = this.ctx as AudioContext;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g);
    g.connect(this.modeBus as GainNode);
    o.start(t);
    o.stop(t + 0.2);
  }

  private hat(t: number, vol: number) {
    const ctx = this.ctx as AudioContext;
    const s = ctx.createBufferSource();
    s.buffer = this.shortNoise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(this.modeBus as GainNode);
    s.start(t);
    s.stop(t + 0.06);
  }

  private snare(t: number) {
    const ctx = this.ctx as AudioContext;
    const s = ctx.createBufferSource();
    s.buffer = this.shortNoise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    s.connect(f);
    f.connect(g);
    g.connect(this.modeBus as GainNode);
    s.start(t);
    s.stop(t + 0.14);
  }

  private bass(t: number, fr: number) {
    const ctx = this.ctx as AudioContext;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const fl = ctx.createBiquadFilter();
    o.type = 'sine';
    o.frequency.value = fr;
    fl.type = 'lowpass';
    fl.frequency.value = 300;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(fl);
    fl.connect(g);
    g.connect(this.modeBus as GainNode);
    o.start(t);
    o.stop(t + 0.32);
  }

  private chord(t: number, freqs: number[], dur: number) {
    const ctx = this.ctx as AudioContext;
    freqs.forEach((fr) => {
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      const g2 = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = fr;
      o2.type = 'sine';
      o2.frequency.value = fr * 2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.035, t + 0.15);
      g.gain.setValueAtTime(0.035, t + dur - 0.4);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      g2.gain.value = 0.4;
      o.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(this.modeBus as GainNode);
      o.start(t);
      o.stop(t + dur + 0.05);
      o2.start(t);
      o2.stop(t + dur + 0.05);
    });
  }

  private startCrackle() {
    const ctx = this.ctx as AudioContext;
    if (!ctx || this.crackle) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(2);
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.value = 0.012;
      src.connect(f);
      f.connect(g);
      g.connect(this.modeBus as GainNode);
      src.start();
      this.crackle = src;
    } catch {
      this.crackle = null;
    }
  }

  private scheduleBeat() {
    if (this.mode !== 'lofi' || !this.ctx) return;
    const vibe = this.vibe;
    if (!vibe) return;
    const spb = 60 / vibe.bpm / 4;
    const barDur = spb * 16;
    while (this.nextTime < this.ctx.currentTime + 0.3) {
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;
      const t = this.nextTime + (s % 2 === 1 ? vibe.swing * spb : 0);
      if (s === 0) {
        this.chord(t, vibe.chords[bar], barDur);
        this.bass(t, vibe.roots[bar]);
      }
      if (s % 4 === 0) this.kick(t);
      if (s === 4 || s === 12) this.snare(t);
      if (s % 4 === 2) this.hat(t, 0.07);
      if (s === 14) this.hat(t, 0.04);
      if (s === 8) this.bass(t, vibe.roots[bar] * 1.5);
      this.nextTime += spb;
      this.step++;
    }
  }

  /** Start (or keep) the lofi loop for a vibe. Restarts only on vibe change. */
  startLofi(vibe: Vibe) {
    if (this.mode === 'lofi' && this.vibe === vibe) return;
    if (!this.ensure() || !this.ctx) return;
    this.stopScheduler();
    const bus = this.newBus();
    if (!bus) return;
    this.mode = 'lofi';
    this.vibe = vibe;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.startCrackle();
    this.timer = setInterval(() => this.scheduleBeat(), 100);
  }
}

export const music = new MusicEngine();
