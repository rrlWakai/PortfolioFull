import { useSyncExternalStore } from "react";

// Overall output level for the complete SFX mix.
const MASTER_VOLUME = 0.9;
// Mechanical key and decode-stroke level.
const KEY_LOUDNESS = 1;

type ToneOptions = {
  type: OscillatorType;
  freq: number;
  freqEnd?: number;
  dur: number;
  gain: number;
  delay?: number;
  attack?: number;
  pan?: number;
};

type NoiseOptions = {
  freq: number;
  freqEnd?: number;
  q: number;
  dur: number;
  gain: number;
  delay?: number;
  attack?: number;
  filter?: BiquadFilterType;
  pan?: number;
};

type StrokeOptions = {
  gain: number;
  pitch: number;
  delay?: number;
};

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const STORAGE_KEY = "sfx-enabled";
const PENTATONIC = [0, 3, 5, 7, 10] as const;
const listeners = new Set<() => void>();
const lastPlayed = new Map<string, number>();

let enabled = true;
let context: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let unlockListener: (() => void) | null = null;
let unlockPending = false;
let audioGateResolve: (() => void) | null = null;
let audioGateReleased = false;

export const audioGate = new Promise<void>((resolve) => {
  audioGateResolve = resolve;
});

if (typeof window !== "undefined") {
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    enabled = true;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getEnabled() {
  return enabled;
}

function removeUnlockListeners() {
  if (typeof window === "undefined" || !unlockListener) return;
  window.removeEventListener("pointerdown", unlockListener);
  window.removeEventListener("keydown", unlockListener);
  window.removeEventListener("touchend", unlockListener);
  unlockListener = null;
}

export function releaseAudioGate() {
  if (audioGateReleased) return;
  audioGateReleased = true;
  audioGateResolve?.();
  audioGateResolve = null;
}

function ensureAudio(): AudioContext | null {
  if (context) return context;
  if (typeof window === "undefined") return null;

  try {
    const AudioContextConstructor =
      window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!AudioContextConstructor) return null;

    const audio = new AudioContextConstructor();
    const gain = audio.createGain();
    const compressor = audio.createDynamicsCompressor();
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) {
      channel[i] = Math.random() * 2 - 1;
    }

    gain.gain.value = enabled ? MASTER_VOLUME : 0;
    compressor.threshold.value = -14;
    compressor.knee.value = 8;
    compressor.ratio.value = 10;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.09;
    gain.connect(compressor);
    compressor.connect(audio.destination);

    context = audio;
    master = gain;
    noiseBuffer = buffer;
    audio.onstatechange = () => {
      if (audio.state === "running") removeUnlockListeners();
    };
    if (audio.state === "running") removeUnlockListeners();
    return audio;
  } catch {
    return null;
  }
}

export function isAudioRunning() {
  return context?.state === "running";
}

export function audioNeedsGesture() {
  if (!enabled) return false;
  const audio = ensureAudio();
  return Boolean(audio && audio.state !== "running");
}

export function unlockAudio() {
  const audio = ensureAudio();
  if (!audio || unlockPending) return;

  unlockPending = true;
  try {
    const silentBuffer = audio.createBuffer(1, 1, audio.sampleRate);
    const source = audio.createBufferSource();
    source.buffer = silentBuffer;
    source.connect(audio.destination);
    source.start();
    source.stop(audio.currentTime + 0.01);
  } catch {
    // The resume attempt below remains useful if the silent-buffer trick is unsupported.
  }

  try {
    void audio.resume().then(() => {
      unlockPending = false;
      if (audio.state === "running") removeUnlockListeners();
    }).catch(() => {
      unlockPending = false;
    });
  } catch {
    unlockPending = false;
  }
}

if (typeof window !== "undefined") {
  unlockListener = () => unlockAudio();
  try {
    window.addEventListener("pointerdown", unlockListener, { passive: true });
    window.addEventListener("keydown", unlockListener, { passive: true });
    window.addEventListener("touchend", unlockListener, { passive: true });
  } catch {
    unlockListener = null;
  }
}

function ready() {
  return Boolean(enabled && context?.state === "running" && master);
}

function schedule(name: string, gap: number, play: (audio: AudioContext) => void) {
  try {
    const audio = context;
    if (!ready() || !audio) return;
    const now = Date.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < gap) return;
    lastPlayed.set(name, now);
    play(audio);
  } catch {
    // Audio must never interrupt the animation that triggered it.
  }
}

function connectOutput(source: AudioNode, audio: AudioContext, pan?: number) {
  if (!master) return;
  if (pan !== undefined && typeof audio.createStereoPanner === "function") {
    const panner = audio.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(panner);
    panner.connect(master);
    return;
  }
  source.connect(master);
}

function tone(
  {
    type,
    freq,
    freqEnd,
    dur,
    gain,
    delay = 0,
    attack = 0.004,
    pan,
  }: ToneOptions,
  audio = context,
) {
  if (!audio || !master) return;
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  const start = audio.currentTime + delay;
  const end = start + dur;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(Math.max(freq, 1), start);
  if (freqEnd !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), end);
  }
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(
    Math.max(gain, 0.0001),
    start + Math.min(attack, dur * 0.45),
  );
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(envelope);
  connectOutput(envelope, audio, pan);
  oscillator.start(start);
  oscillator.stop(end + 0.015);
}

function noise(
  {
    freq,
    freqEnd,
    q,
    dur,
    gain,
    delay = 0,
    attack,
    filter = "bandpass",
    pan,
  }: NoiseOptions,
  audio = context,
) {
  if (!audio || !master || !noiseBuffer) return;
  const source = audio.createBufferSource();
  const filterNode = audio.createBiquadFilter();
  const envelope = audio.createGain();
  const start = audio.currentTime + delay;
  const end = start + dur;
  source.buffer = noiseBuffer;
  source.loop = true;
  filterNode.type = filter;
  filterNode.Q.setValueAtTime(q, start);
  filterNode.frequency.setValueAtTime(Math.max(freq, 20), start);
  if (freqEnd !== undefined) {
    filterNode.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), end);
  }
  const attackTime = Math.min(attack ?? 0.025, dur);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(
    Math.max(gain, 0.0001),
    start + attackTime,
  );
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);
  source.connect(filterNode);
  filterNode.connect(envelope);
  connectOutput(envelope, audio, pan);
  source.start(start);
  source.stop(end + 0.015);
}

function stroke(audio: AudioContext, { gain, pitch, delay = 0 }: StrokeOptions) {
  const pitchJitter = 0.93 + Math.random() * 0.14;
  const levelJitter = 0.82 + Math.random() * 0.28;
  const pan = -0.2 + Math.random() * 0.4;
  const level = gain * levelJitter;
  const pitched = pitch * pitchJitter;

  noise(
    {
      freq: 4600 * pitched,
      q: 1.1,
      dur: 0.014,
      gain: level * 1.7,
      delay,
      attack: 0.0008,
      pan,
    },
    audio,
  );
  noise(
    {
      freq: 1100 * pitched,
      q: 0.7,
      dur: 0.055,
      gain: level * 1.5,
      delay,
      attack: 0.003,
      pan,
    },
    audio,
  );
  tone(
    {
      type: "sine",
      freq: 210 * pitched,
      freqEnd: 62 * pitched,
      dur: 0.095,
      gain: level * 0.6,
      delay,
      attack: 0.003,
      pan,
    },
    audio,
  );
  noise(
    {
      freq: 3300 * pitched,
      q: 1.6,
      dur: 0.012,
      gain: level * 0.8,
      delay: delay + 0.045 + Math.random() * 0.012,
      attack: 0.0008,
      pan,
    },
    audio,
  );
}

function noteFromScale(index: number, octave = 0) {
  const degree = PENTATONIC[Math.max(0, Math.min(PENTATONIC.length - 1, index))];
  return 220 * 2 ** ((degree + octave * 12) / 12);
}

function playArpeggio(
  audio: AudioContext,
  notes: number[],
  { gain = 0.13, delay = 0.085, duration = 0.16, shimmer = 0.025 } = {},
) {
  notes.forEach((freq, index) => {
    tone(
      {
        type: "triangle",
        freq,
        dur: duration,
        gain,
        delay: index * delay,
        attack: 0.008,
      },
      audio,
    );
  });
  tone(
    {
      type: "sine",
      freq: notes[0] * 2,
      dur: duration * 1.7,
      gain: shimmer,
      delay: delay * 2,
      attack: 0.02,
    },
    audio,
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function isSfxEnabled() {
  return enabled;
}

export function setSfxEnabled(next: boolean) {
  const changed = enabled !== next;
  enabled = next;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    }
  } catch {
    // The preference remains active for this page when storage is unavailable.
  }

  if (next) {
    unlockAudio();
    if (master && context) {
      try {
        master.gain.setValueAtTime(
          MASTER_VOLUME,
          context.currentTime,
        );
      } catch {
        // A stale or closed audio context is harmless to the UI.
      }
    }
    if (typeof window !== "undefined") {
      window.setTimeout(() => confirm(), 80);
    }
  } else if (master && context) {
    try {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setValueAtTime(0, context.currentTime);
    } catch {
      // Muting must remain effective even if the context has closed.
    }
  }

  if (changed) notify();
}

export function useSfxEnabled() {
  return useSyncExternalStore(subscribe, getEnabled, () => true);
}

export function key() {
  schedule("key", 20, (audio) => {
    stroke(audio, { gain: 0.9 * KEY_LOUDNESS, pitch: 1 });
  });
}

export function tick() {
  schedule("tick", 30, (audio) => {
    stroke(audio, { gain: 0.6 * KEY_LOUDNESS, pitch: 1.15 });
  });
}

export function scramble() {
  schedule("scramble", 38, (audio) => {
    const random = Math.random();
    const count = random < 0.2 ? 3 : random < 0.75 ? 2 : 1;
    let delay = 0;
    for (let i = 0; i < count; i += 1) {
      if (i > 0) delay += 0.008 + Math.random() * 0.014;
      stroke(audio, {
        gain: 0.5 * KEY_LOUDNESS,
        pitch: 0.95 + Math.random() * 0.5,
        delay,
      });
    }
  });
}

export function lock(progress: number) {
  schedule("lock", 30, (audio) => {
    stroke(audio, { gain: 0.95 * KEY_LOUDNESS, pitch: 0.88 });
    const p = clamp(progress, 0, 1) * (PENTATONIC.length - 1);
    const index = Math.floor(p);
    const fraction = p - index;
    const first = noteFromScale(index, 1);
    const second = noteFromScale(Math.min(index + 1, PENTATONIC.length - 1), 1);
    const freq = first * (second / first) ** fraction;
    tone({ type: "sine", freq, dur: 0.1, gain: 0.13, attack: 0.008 }, audio);
  });
}

export function decoded() {
  schedule("decoded", 250, (audio) => {
    stroke(audio, { gain: 1.1 * KEY_LOUDNESS, pitch: 0.62 });
    playArpeggio(audio, [392, 493.88, 587.33, 783.99], {
      gain: 0.15,
      duration: 0.18,
      shimmer: 0.035,
    });
  });
}

export function click() {
  schedule("click", 55, () => {
    noise({ freq: 1700, q: 1.3, dur: 0.045, gain: 0.24, attack: 0.002 });
    tone({
      type: "sine",
      freq: 320,
      freqEnd: 110,
      dur: 0.075,
      gain: 0.26,
      attack: 0.003,
    });
    noise({
      freq: 3600,
      q: 2,
      dur: 0.018,
      gain: 0.07,
      delay: 0.09,
      attack: 0.001,
    });
  });
}

export function whoosh(durMs = 420, strength = 1) {
  void durMs;
  void strength;
  // cursor sounds removed
}

export function select(durMs = 780) {
  void durMs;
  // cursor sounds removed
}

export function dot(index: number) {
  schedule("dot", 100, () => {
    const freq = noteFromScale(Math.max(0, Math.floor(index)), 2);
    tone({ type: "sine", freq, dur: 0.09, gain: 0.075, attack: 0.01 });
  });
}

export function think() {
  schedule("think", 250, () => {
    tone({ type: "sine", freq: 440, dur: 0.14, gain: 0.06, attack: 0.02 });
    tone({
      type: "sine",
      freq: 523.25,
      dur: 0.14,
      gain: 0.06,
      delay: 0.16,
      attack: 0.02,
    });
  });
}

export function msgIn() {
  schedule("msgIn", 120, () => {
    tone({ type: "sine", freq: 659.25, dur: 0.11, gain: 0.1 });
    tone({ type: "sine", freq: 783.99, dur: 0.14, gain: 0.09, delay: 0.11 });
  });
}

export function msgOut() {
  schedule("msgOut", 120, () => {
    tone({
      type: "triangle",
      freq: 523.25,
      freqEnd: 783.99,
      dur: 0.085,
      gain: 0.09,
    });
  });
}

export function swap() {
  schedule("swap", 120, () => {
    noise({
      freq: 500,
      freqEnd: 1800,
      q: 0.8,
      dur: 0.13,
      gain: 0.085,
      attack: 0.015,
      filter: "lowpass",
    });
    tone({ type: "triangle", freq: 330, freqEnd: 494, dur: 0.17, gain: 0.1 });
  });
}

export function build() {
  schedule("build", 180, () => {
    noise({
      freq: 180,
      freqEnd: 900,
      q: 0.65,
      dur: 0.5,
      gain: 0.15,
      attack: 0.12,
      filter: "lowpass",
    });
    tone({
      type: "sine",
      freq: 110,
      freqEnd: 330,
      dur: 0.48,
      gain: 0.12,
      attack: 0.12,
    });
  });
}

export function theme(toDark: boolean) {
  schedule("theme", 200, (audio) => {
    const startFreq = toDark ? 740 : 330;
    const endFreq = toDark ? 330 : 740;
    noise({
      freq: toDark ? 1800 : 350,
      freqEnd: toDark ? 350 : 1800,
      q: 0.8,
      dur: 0.62,
      gain: 0.1,
      attack: 0.12,
      filter: "lowpass",
    }, audio);
    tone({
      type: "triangle",
      freq: startFreq,
      freqEnd: endFreq,
      dur: 0.62,
      gain: 0.12,
      attack: 0.04,
    }, audio);
    tone({
      type: "sine",
      freq: endFreq,
      dur: 0.13,
      gain: 0.1,
      delay: 0.42,
    }, audio);
    stroke(audio, {
      gain: 0.55 * KEY_LOUDNESS,
      pitch: toDark ? 0.78 : 1.18,
      delay: 0.62,
    });
  });
}

export function complete() {
  schedule("complete", 400, (audio) => {
    playArpeggio(audio, [392, 493.88, 587.33, 783.99], {
      gain: 0.16,
      duration: 0.2,
      shimmer: 0.035,
    });
  });
}

export function confirm() {
  schedule("confirm", 160, (audio) => {
    stroke(audio, { gain: 0.48 * KEY_LOUDNESS, pitch: 1.05 });
    tone({ type: "sine", freq: 587.33, dur: 0.1, gain: 0.12 });
    tone({
      type: "sine",
      freq: 783.99,
      dur: 0.13,
      gain: 0.12,
      delay: 0.12,
    });
  });
}

export const sfx = { swap, click, tick }
