import { MelodyNote, SoundEffect } from '../types/game';

let audioCtx: AudioContext | null = null;
let muted = false;
let activeMelodyStop: (() => void) | null = null;
let clockTickPhase = false;

export const BUZZ_IN_OPTIONS = [
  { id: 'single-bell', label: 'Single Bell Ping', url: '/sfx/preview/single-bell.mp3', desc: 'Crisp, fast holiday ping' },
  { id: 'sleigh-bells', label: 'Sleigh Bells', url: '/sfx/jingle.mp3', desc: 'Classic sleigh bells shake' },
  { id: 'ding', label: 'Classic Bell Ding', url: '/sfx/ding.mp3', desc: 'Bright game-show bell' },
  { id: 'doorbell', label: 'Warm Chime', url: '/sfx/preview/doorbell.mp3', desc: 'Friendly two-note chime' },
  { id: 'cash-ding', label: 'Punchy Ding', url: '/sfx/preview/cash-ding.mp3', desc: 'Bright register ding' },
  { id: 'handbell', label: 'Christmas Handbell', url: '/sfx/preview/handbell.mp3', desc: 'Rich holiday handbell' },
  { id: 'bar-chimes', label: 'Magical Bar Chimes', url: '/sfx/preview/bar-chimes.mp3', desc: 'Shimmering chime sweep' },
  { id: 'bugle', label: 'Brass Horn / Bugle', url: '/sfx/preview/bugle.mp3', desc: 'Festive horn fanfare' },
] as const;

const BUZZ_IN_STORAGE_KEY = 'xmas-2026-buzz-in-sound';
let activeBuzzInUrl = '/sfx/preview/doorbell.mp3';

try {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(BUZZ_IN_STORAGE_KEY);
    if (saved) activeBuzzInUrl = saved;
  }
} catch {
  // ignore storage errors
}

const SAMPLE_URLS: Partial<Record<SoundEffect, string>> = {
  applause: '/sfx/applause.mp3',
  cheer: '/sfx/cheer.mp3',
  drumroll: '/sfx/drumroll.mp3',
  fanfare: '/sfx/fanfare.mp3',
  ding: '/sfx/ding.mp3',
  strike: '/sfx/strike.mp3',
  wrong: '/sfx/wrong.mp3',
  boing: '/sfx/boing.mp3',
  jingle: '/sfx/jingle.mp3',
  buzzer: activeBuzzInUrl,
  'timer-end': '/sfx/buzzer.ogg',
};

export function getActiveBuzzInSound(): string {
  return activeBuzzInUrl;
}

export function setActiveBuzzInSound(url: string): void {
  if (!url) return;
  const changed = activeBuzzInUrl !== url || SAMPLE_URLS.buzzer !== url;
  activeBuzzInUrl = url;
  SAMPLE_URLS.buzzer = url;
  if (changed) {
    sampleBuffers.delete('buzzer');
    sampleLoading.delete('buzzer');
  }
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(BUZZ_IN_STORAGE_KEY, url);
    }
  } catch {
    // ignore storage errors
  }
  const ctx = getAudioContext();
  if (ctx && changed) {
    void loadSample(ctx, 'buzzer');
  }
}

let activePreviewAudio: HTMLAudioElement | null = null;

export function previewAudioUrl(url: string): void {
  if (typeof window === 'undefined' || !url) return;
  try {
    if (activePreviewAudio) {
      activePreviewAudio.pause();
      activePreviewAudio.currentTime = 0;
      activePreviewAudio = null;
    }
    const audio = new Audio(url);
    audio.volume = 0.9;
    activePreviewAudio = audio;
    audio.addEventListener('ended', () => {
      if (activePreviewAudio === audio) activePreviewAudio = null;
    });
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback to Web Audio decode if HTMLAudio play() is rejected
        const ctx = getAudioContext();
        if (!ctx) return;
        fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((buf) => (buf ? ctx.decodeAudioData(buf.slice(0)) : null))
          .then((decoded) => {
            if (decoded) {
              playBuffer(ctx, decoded, 0.9);
            }
          })
          .catch(() => {});
      });
    }
  } catch {
    // Fallback to Web Audio decode
    const ctx = getAudioContext();
    if (!ctx) return;
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf ? ctx.decodeAudioData(buf.slice(0)) : null))
      .then((decoded) => {
        if (decoded) {
          playBuffer(ctx, decoded, 0.9);
        }
      })
      .catch(() => {});
  }
}

const sampleBuffers = new Map<SoundEffect, AudioBuffer>();
const sampleLoading = new Map<SoundEffect, Promise<AudioBuffer | null>>();

function loadSample(ctx: AudioContext, sfx: SoundEffect): Promise<AudioBuffer | null> {
  const cached = sampleBuffers.get(sfx);
  if (cached) return Promise.resolve(cached);
  const existing = sampleLoading.get(sfx);
  if (existing) return existing;
  const url = SAMPLE_URLS[sfx];
  if (!url) return Promise.resolve(null);

  const promise = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => (buf ? ctx.decodeAudioData(buf.slice(0)) : null))
    .then((decoded) => {
      // Only cache if the configured URL for this SFX hasn't changed while fetching
      if (decoded && SAMPLE_URLS[sfx] === url) {
        sampleBuffers.set(sfx, decoded);
      }
      return decoded;
    })
    .catch(() => null)
    .finally(() => {
      if (SAMPLE_URLS[sfx] === url) {
        sampleLoading.delete(sfx);
      }
    });

  sampleLoading.set(sfx, promise);
  return promise;
}

function preloadSamples(ctx: AudioContext): void {
  (Object.keys(SAMPLE_URLS) as SoundEffect[]).forEach((sfx) => {
    if (!sampleBuffers.has(sfx) && !sampleLoading.has(sfx)) {
      void loadSample(ctx, sfx);
    }
  });
}

function playBuffer(ctx: AudioContext, buffer: AudioBuffer, gainValue = 0.85): void {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start(ctx.currentTime);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(isMuted: boolean): void {
  muted = isMuted;
  if (muted) {
    stopMelody();
  }
}

export function isSoundMuted(): boolean {
  return muted;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx) {
    preloadSamples(ctx);
  }
}

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  'C#': 1,
  DB: 1,
  D: 2,
  'D#': 3,
  EB: 3,
  E: 4,
  F: 5,
  'F#': 6,
  GB: 6,
  G: 7,
  'G#': 8,
  AB: 8,
  A: 9,
  'A#': 10,
  BB: 10,
  B: 11,
};

export function noteToFrequency(note: string): number | null {
  const cleaned = note.trim().toUpperCase();
  if (!cleaned || cleaned === 'REST' || cleaned === 'R' || cleaned === '-') {
    return null;
  }
  const match = cleaned.match(/^([A-G][#B]?)(-?\d)$/);
  if (!match) return null;
  const pitch = match[1];
  const octave = parseInt(match[2], 10);
  const semitone = NOTE_SEMITONES[pitch];
  if (semitone === undefined) return null;
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    endFreq?: number;
    attack?: number;
  } = {}
) {
  const { type = 'sine', gain = 0.22, endFreq, attack = 0.01 } = options;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
  }

  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(gain, startTime + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(env);
  env.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

function playClockHit(
  ctx: AudioContext,
  startTime: number,
  isTick: boolean,
  urgent = false
): void {
  // 1. Sharp mechanical escapement click (bandpass-filtered noise impulse)
  const clickBuf = createNoiseBuffer(ctx, 0.02);
  const src = ctx.createBufferSource();
  src.buffer = clickBuf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = urgent
    ? isTick
      ? 3150
      : 2450
    : isTick
      ? 2650
      : 2050;
  filter.Q.value = 3.2;

  const clickEnv = ctx.createGain();
  const clickGain = urgent ? 0.34 : 0.28;
  clickEnv.gain.setValueAtTime(0.0001, startTime);
  clickEnv.gain.linearRampToValueAtTime(clickGain, startTime + 0.0015);
  clickEnv.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.018);

  src.connect(filter);
  filter.connect(clickEnv);
  clickEnv.connect(ctx.destination);
  src.start(startTime);
  src.stop(startTime + 0.022);

  // 2. Woody percussive resonant ping (alternates brighter tick vs deeper tock)
  const startFreq = urgent
    ? isTick
      ? 1560
      : 1220
    : isTick
      ? 1320
      : 1020;
  const endFreq = urgent
    ? isTick
      ? 1120
      : 880
    : isTick
      ? 920
      : 720;

  playTone(ctx, startFreq, startTime, 0.04, {
    type: 'triangle',
    gain: urgent ? 0.24 : 0.2,
    endFreq,
    attack: 0.002,
  });

  // Subtle high woodblock overtone for TV studio clarity
  playTone(ctx, startFreq * 1.95, startTime, 0.024, {
    type: 'sine',
    gain: urgent ? 0.11 : 0.08,
    endFreq: endFreq * 1.85,
    attack: 0.0015,
  });
}

export function playSound(sfx: SoundEffect): void {
  if (muted) return;

  // For the customizable buzz-in sound, always play the active URL directly via HTMLAudio
  // so changing it immediately takes effect across Host, TV, and Phones with zero stale cache.
  if (sfx === 'buzzer') {
    const url = activeBuzzInUrl || SAMPLE_URLS.buzzer || '/sfx/buzzer.ogg';
    try {
      const audio = new Audio(url);
      audio.volume = 0.85;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          const ctx = getAudioContext();
          if (!ctx) return;
          fetch(url)
            .then((res) => (res.ok ? res.arrayBuffer() : null))
            .then((buf) => (buf ? ctx.decodeAudioData(buf.slice(0)) : null))
            .then((decoded) => {
              if (decoded && !muted) playBuffer(ctx, decoded, 0.85);
            })
            .catch(() => {});
        });
      }
      return;
    } catch {
      // fall through to Web Audio sample path
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  // Prefer real recorded audio samples when available
  if (SAMPLE_URLS[sfx]) {
    const cached = sampleBuffers.get(sfx);
    if (cached) {
      const vol =
        sfx === 'applause' || sfx === 'cheer'
          ? 0.9
          : sfx === 'strike' || sfx === 'buzzer'
          ? 0.72
          : sfx === 'jingle'
          ? 0.88
          : 0.82;
      playBuffer(ctx, cached, vol);
      return;
    }
    // Load and play as soon as decoded (usually <150ms on first press)
    void loadSample(ctx, sfx).then((decoded) => {
      if (decoded && !muted) {
        const vol =
          sfx === 'applause' || sfx === 'cheer'
            ? 0.9
            : sfx === 'strike' || sfx === 'buzzer'
            ? 0.72
            : sfx === 'jingle'
            ? 0.88
            : 0.82;
        playBuffer(ctx, decoded, vol);
      }
    });
    return;
  }

  const now = ctx.currentTime;

  switch (sfx) {
    case 'ding': {
      // Crisp, joyful game-show correct chime (C6 -> E6 -> G6 bell)
      playTone(ctx, 1046.5, now, 0.45, { type: 'sine', gain: 0.24 });
      playTone(ctx, 1318.5, now + 0.06, 0.5, { type: 'triangle', gain: 0.2 });
      playTone(ctx, 1567.98, now + 0.12, 0.65, { type: 'sine', gain: 0.22 });
      break;
    }

    case 'wrong': {
      // Classic descending two-note game-show "eh-eh"
      playTone(ctx, 220, now, 0.18, { type: 'sawtooth', gain: 0.16, endFreq: 195 });
      playTone(ctx, 165, now + 0.2, 0.38, { type: 'sawtooth', gain: 0.18, endFreq: 130 });
      break;
    }

    case 'strike': {
      // Bold Family Feud X-buzzer slam
      const freqs = [110, 146.83, 155.56, 220];
      freqs.forEach((f) => {
        playTone(ctx, f, now, 0.52, { type: 'sawtooth', gain: 0.11, attack: 0.005 });
      });
      playTone(ctx, 92, now, 0.52, { type: 'square', gain: 0.12, attack: 0.005 });
      break;
    }

    case 'drumroll': {
      // Rapid filtered noise snare roll with rising intensity
      const totalDuration = 1.45;
      const hits = 28;
      const noiseBuf = createNoiseBuffer(ctx, 0.06);
      for (let i = 0; i < hits; i++) {
        const t = now + (i / hits) * totalDuration;
        const progress = i / hits;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1200 + progress * 900;
        filter.Q.value = 1.4;

        const env = ctx.createGain();
        const vol = 0.06 + progress * 0.16;
        env.gain.setValueAtTime(vol, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

        src.connect(filter);
        filter.connect(env);
        env.connect(ctx.destination);
        src.start(t);
        src.stop(t + 0.06);
      }
      // Final cymbal / hit accent
      playTone(ctx, 160, now + totalDuration, 0.18, { type: 'triangle', gain: 0.22, endFreq: 75 });
      break;
    }

    case 'fanfare': {
      // Triumphant studio brass-like victory fanfare
      const notes = [
        { f: 523.25, t: 0.0, d: 0.16 }, // C5
        { f: 659.25, t: 0.14, d: 0.16 }, // E5
        { f: 783.99, t: 0.28, d: 0.16 }, // G5
        { f: 1046.5, t: 0.44, d: 0.72 }, // C6
      ];
      notes.forEach(({ f, t, d }) => {
        playTone(ctx, f, now + t, d, { type: 'triangle', gain: 0.22 });
        playTone(ctx, f * 0.5, now + t, d, { type: 'sawtooth', gain: 0.07 });
      });
      // Supporting harmony chord on final note
      playTone(ctx, 659.25, now + 0.44, 0.7, { type: 'sine', gain: 0.14 });
      playTone(ctx, 783.99, now + 0.44, 0.7, { type: 'sine', gain: 0.14 });
      break;
    }

    case 'tick': {
      // Authentic mechanical TV game-show clock alternating tick / tock
      clockTickPhase = !clockTickPhase;
      playClockHit(ctx, now, clockTickPhase, false);
      break;
    }

    case 'tick-fast': {
      // Clean, single urgent final-5-seconds tick (no overlapping bursts)
      clockTickPhase = !clockTickPhase;
      playClockHit(ctx, now, clockTickPhase, true);
      playTone(ctx, clockTickPhase ? 1760 : 1568, now, 0.055, {
        type: 'sine',
        gain: 0.11,
        attack: 0.002,
      });
      break;
    }

    case 'timer-end': {
      // Dramatic Christmas Bells finale: deep cathedral bell impact + ringing tubular bells + sleigh bells
      // 1. Deep dramatic bell/gong impact
      playTone(ctx, 130.81, now, 1.4, { type: 'triangle', gain: 0.28, attack: 0.006 });
      playTone(ctx, 196.0, now, 1.2, { type: 'sawtooth', gain: 0.1, attack: 0.008 });
      playTone(ctx, 261.63, now, 1.3, { type: 'sine', gain: 0.22, attack: 0.005 });

      // 2. Ringing Christmas Tubular Bells (cascading festive bell chimes with metallic harmonics)
      const bellNotes = [
        { f: 1046.5, t: 0.0, d: 1.5, g: 0.24 }, // C6
        { f: 783.99, t: 0.14, d: 1.4, g: 0.22 }, // G5
        { f: 659.25, t: 0.28, d: 1.4, g: 0.22 }, // E5
        { f: 1046.5, t: 0.44, d: 1.8, g: 0.26 }, // C6 finale
        { f: 1318.51, t: 0.44, d: 1.8, g: 0.2 }, // E6 harmony
        { f: 1567.98, t: 0.44, d: 1.8, g: 0.18 }, // G6 sparkle
      ];
      bellNotes.forEach(({ f, t, d, g }) => {
        // Fundamental + metallic bell overtones
        playTone(ctx, f, now + t, d, { type: 'sine', gain: g, attack: 0.004 });
        playTone(ctx, f * 2.0, now + t, d * 0.65, { type: 'triangle', gain: g * 0.42, attack: 0.003 });
        playTone(ctx, f * 2.756, now + t, d * 0.35, { type: 'sine', gain: g * 0.22, attack: 0.002 });
      });

      // 3. Dramatic sleigh-bell shimmer shakes
      const sleighFreqs = [3136, 3520, 4186, 4698, 5274];
      for (let shake = 0; shake < 5; shake++) {
        const t = now + shake * 0.16;
        sleighFreqs.forEach((f, idx) => {
          playTone(ctx, f + idx * 18, t + idx * 0.012, 0.22, {
            type: 'sine',
            gain: 0.065,
            attack: 0.002,
          });
        });
        const noiseBuf = createNoiseBuffer(ctx, 0.09);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5200;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.11, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        src.connect(hp);
        hp.connect(env);
        env.connect(ctx.destination);
        src.start(t);
        src.stop(t + 0.095);
      }
      break;
    }

    case 'buzzer': {
      // Energetic contestant buzz-in alert
      playTone(ctx, 587.33, now, 0.12, { type: 'square', gain: 0.14, attack: 0.004 });
      playTone(ctx, 880, now + 0.07, 0.34, { type: 'triangle', gain: 0.26, attack: 0.005 });
      playTone(ctx, 1174.66, now + 0.07, 0.34, { type: 'sine', gain: 0.18, attack: 0.005 });
      break;
    }

    case 'applause': {
      // Warm studio audience clapping burst
      const claps = 36;
      const noiseBuf = createNoiseBuffer(ctx, 0.09);
      for (let i = 0; i < claps; i++) {
        const offset = Math.random() * 1.45;
        const t = now + offset;
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 900 + Math.random() * 1600;
        filter.Q.value = 1.1;

        const env = ctx.createGain();
        const peak = (0.08 + Math.random() * 0.09) * (1 - offset / 1.8);
        env.gain.setValueAtTime(0.001, t);
        env.gain.linearRampToValueAtTime(Math.max(0.02, peak), t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

        src.connect(filter);
        filter.connect(env);
        env.connect(ctx.destination);
        src.start(t);
        src.stop(t + 0.09);
      }
      break;
    }

    case 'jingle': {
      // Festive sleigh bells + cheerful holiday chime
      const bellFreqs = [2637, 3136, 3520, 4186];
      for (let shake = 0; shake < 3; shake++) {
        const t = now + shake * 0.14;
        bellFreqs.forEach((f, idx) => {
          playTone(ctx, f + idx * 35, t, 0.16, { type: 'sine', gain: 0.055, attack: 0.003 });
        });
      }
      // Holiday melody sparkle (E5 - E5 - E5 - G5)
      playTone(ctx, 659.25, now, 0.16, { type: 'triangle', gain: 0.18 });
      playTone(ctx, 659.25, now + 0.16, 0.16, { type: 'triangle', gain: 0.18 });
      playTone(ctx, 783.99, now + 0.32, 0.36, { type: 'triangle', gain: 0.2 });
      playTone(ctx, 1046.5, now + 0.44, 0.45, { type: 'sine', gain: 0.18 });
      break;
    }

    case 'wheel-tick': {
      // Snappy wooden peg click for Wheel of Fortune
      playTone(ctx, 1450, now, 0.028, { type: 'triangle', gain: 0.2, endFreq: 480, attack: 0.002 });
      break;
    }

    case 'reveal': {
      // Shimmering upward glockenspiel glissando
      const scale = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      scale.forEach((f, i) => {
        playTone(ctx, f, now + i * 0.055, 0.32, { type: 'sine', gain: 0.16, attack: 0.005 });
      });
      break;
    }

    case 'pop': {
      // Crisp bubble / tile-flip pop
      playTone(ctx, 320, now, 0.085, {
        type: 'sine',
        gain: 0.28,
        endFreq: 960,
        attack: 0.004,
      });
      playTone(ctx, 640, now + 0.015, 0.06, {
        type: 'triangle',
        gain: 0.14,
        endFreq: 1320,
        attack: 0.003,
      });
      break;
    }

    case 'cheer': {
      // Bright celebratory kid-friendly chime arpeggio + sparkly bell chord
      const arpeggio = [
        { f: 523.25, t: 0.0, d: 0.18 }, // C5
        { f: 659.25, t: 0.07, d: 0.18 }, // E5
        { f: 783.99, t: 0.14, d: 0.2 }, // G5
        { f: 1046.5, t: 0.21, d: 0.28 }, // C6
        { f: 1318.51, t: 0.28, d: 0.45 }, // E6
        { f: 1567.98, t: 0.35, d: 0.55 }, // G6
      ];
      arpeggio.forEach(({ f, t, d }) => {
        playTone(ctx, f, now + t, d, { type: 'triangle', gain: 0.2, attack: 0.006 });
        playTone(ctx, f * 2, now + t, d * 0.8, { type: 'sine', gain: 0.07, attack: 0.006 });
      });
      // Sparkle shimmer tail
      playTone(ctx, 2093.0, now + 0.42, 0.5, { type: 'sine', gain: 0.14, attack: 0.01 });
      break;
    }

    case 'boing': {
      // Playful spring boing with bouncy frequency modulation
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.48);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(18, now);
      lfoGain.gain.setValueAtTime(55, now);
      lfoGain.gain.exponentialRampToValueAtTime(6, now + 0.48);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.28, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(env);
      env.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.52);
      lfo.stop(now + 0.52);
      break;
    }
  }
}

export function stopMelody(): void {
  if (activeMelodyStop) {
    activeMelodyStop();
    activeMelodyStop = null;
  }
}

export function playMelody(
  notes: MelodyNote[],
  options: { tempoScale?: number; wave?: OscillatorType; onComplete?: () => void } = {}
): () => void {
  stopMelody();
  if (muted || !notes || notes.length === 0) {
    options.onComplete?.();
    return () => {};
  }

  const ctx = getAudioContext();
  if (!ctx) {
    options.onComplete?.();
    return () => {};
  }

  const { tempoScale = 1, wave = 'triangle', onComplete } = options;
  const activeNodes: OscillatorNode[] = [];
  let cancelled = false;

  let cursor = ctx.currentTime + 0.04;
  for (const item of notes) {
    const dur = Math.max(0.05, item.duration * tempoScale);
    const freq = noteToFrequency(item.note);

    if (freq) {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const env = ctx.createGain();
      const harmonicGain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, cursor);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, cursor);
      harmonicGain.gain.setValueAtTime(0.25, cursor);

      const noteLen = Math.max(0.04, dur * 0.92);
      env.gain.setValueAtTime(0.0001, cursor);
      env.gain.linearRampToValueAtTime(0.22, cursor + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0008, cursor + noteLen);

      osc.connect(env);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(env);
      env.connect(ctx.destination);

      osc.start(cursor);
      harmonic.start(cursor);
      osc.stop(cursor + noteLen + 0.02);
      harmonic.stop(cursor + noteLen + 0.02);

      activeNodes.push(osc, harmonic);
    }

    cursor += dur;
  }

  const totalMs = Math.max(0, (cursor - ctx.currentTime) * 1000);
  const doneTimer = window.setTimeout(() => {
    if (!cancelled) {
      activeMelodyStop = null;
      onComplete?.();
    }
  }, totalMs + 30);

  const stop = () => {
    if (cancelled) return;
    cancelled = true;
    window.clearTimeout(doneTimer);
    for (const osc of activeNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
  };

  activeMelodyStop = stop;
  return stop;
}

export const soundEngine = {
  play: playSound,
  playSound,
  playMelody,
  stopMelody,
  setMuted: setSoundMuted,
  isMuted: isSoundMuted,
  unlockAudio,
  noteToFrequency,
};

export default soundEngine;

