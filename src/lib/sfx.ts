import { useSyncExternalStore } from "react";

type ToneOptions = {
  type: OscillatorType;
  freq: number;
  freqEnd?: number;
  dur: number;
  gain: number;
  delay?: number;
  attack?: number;
};

type NoiseOptions = {
  freq: number;
  freqEnd?: number;
  q: number;
  dur: number;
  gain: number;
  delay?: number;
  filter?: BiquadFilterType;
};

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const STORAGE_KEY = "sfx-enabled";
const PENTATONIC = [0, 3, 5, 7, 10] as const;
const listeners = new Set<() => void>();
const lastPlayed = new Map<string, number>();

let enabled = true;
let unlocked = false;
let context: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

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

    gain.gain.value = enabled ? 0.5 : 0;
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    gain.connect(compressor);
    compressor.connect(audio.destination);

    context = audio;
    master = gain;
    noiseBuffer = buffer;
    return audio;
  } catch {
    return null;
  }
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  const audio = ensureAudio();
  if (!audio) return;
  try {
    void audio.resume().catch(() => {});
  } catch {
    // Audio remains silent when the browser rejects the gesture.
  }
}

if (typeof window !== "undefined") {
  const unlockOnGesture = () => {
    window.removeEventListener("pointerdown", unlockOnGesture);
    window.removeEventListener("keydown", unlockOnGesture);
    window.removeEventListener("touchend", unlockOnGesture);
    unlock();
  };
  try {
    window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
    window.addEventListener("keydown", unlockOnGesture, { passive: true });
    window.addEventListener("touchend", unlockOnGesture, { passive: true });
  } catch {
    // Audio remains silent if the browser disallows gesture listeners.
  }
}

function ready(): boolean {
  return Boolean(
    unlocked &&
      enabled &&
      context &&
      master &&
      context.state === "running",
  );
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

function tone({
  type,
  freq,
  freqEnd,
  dur,
  gain,
  delay = 0,
  attack = 0.004,
}: ToneOptions) {
  if (!context || !master) return;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const start = context.currentTime + delay;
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
  envelope.connect(master);
  oscillator.start(start);
  oscillator.stop(end + 0.01);
}

function noise({
  freq,
  freqEnd,
  q,
  dur,
  gain,
  delay = 0,
  filter = "bandpass",
}: NoiseOptions) {
  if (!context || !master || !noiseBuffer) return;
  const source = context.createBufferSource();
  const filterNode = context.createBiquadFilter();
  const envelope = context.createGain();
  const start = context.currentTime + delay;
  const end = start + dur;
  source.buffer = noiseBuffer;
  source.loop = true;
  filterNode.type = filter;
  filterNode.Q.setValueAtTime(q, start);
  filterNode.frequency.setValueAtTime(Math.max(freq, 20), start);
  if (freqEnd !== undefined) {
    filterNode.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), end);
  }
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(
    Math.max(gain, 0.0001),
    start + Math.min(0.025, dur * 0.35),
  );
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);
  source.connect(filterNode);
  filterNode.connect(envelope);
  envelope.connect(master);
  source.start(start);
  source.stop(end + 0.01);
}

function noteFromScale(index: number, octave = 0) {
  const degree = PENTATONIC[index % PENTATONIC.length];
  return 220 * 2 ** ((degree + octave * 12) / 12);
}

function randomNote() {
  return noteFromScale(Math.floor(Math.random() * PENTATONIC.length), 1);
}

function playArpeggio(name: string, gap: number, notes: number[], duration: number) {
  schedule(name, gap, () => {
    notes.forEach((freq, index) => {
      tone({
        type: "triangle",
        freq,
        dur: duration,
        gain: 0.075,
        delay: index * 0.085,
        attack: 0.008,
      });
    });
    tone({
      type: "sine",
      freq: notes[0] * 2,
      dur: duration * 1.6,
      gain: 0.012,
      delay: 0.17,
      attack: 0.02,
    });
  });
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

  if (master && context) {
    try {
      const now = context.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(next ? (context.state === "running" ? 0.5 : 0) : 0, now);
      if (next && unlocked) {
        void context.resume().then(() => {
          if (enabled && master && context) {
            master.gain.setValueAtTime(0.5, context.currentTime);
          }
        }).catch(() => {});
      }
    } catch {
      // A stale or closed audio context is harmless to the UI.
    }
  } else if (next && unlocked) {
    const audio = ensureAudio();
    if (audio) {
      try {
        void audio.resume().catch(() => {});
      } catch {
        // Audio remains silent when the browser rejects the gesture.
      }
    }
  }

  if (changed) notify();
  if (changed && next) confirm();
}

export function useSfxEnabled() {
  return useSyncExternalStore(subscribe, getEnabled, () => true);
}

export function key() {
  schedule("key", 26, () => {
    const freq = randomNote();
    noise({ freq: 1500, q: 1.3, dur: 0.035, gain: 0.035 });
    tone({ type: "triangle", freq: freq * 0.5, dur: 0.028, gain: 0.025 });
  });
}

export function tick() {
  schedule("tick", 24, () => {
    noise({ freq: 3600, q: 2, dur: 0.022, gain: 0.018 });
    tone({ type: "sine", freq: randomNote() * 1.5, dur: 0.018, gain: 0.012 });
  });
}

export function scramble() {
  schedule("scramble", 36, () => {
    const freq = randomNote();
    tone({ type: "square", freq, dur: 0.022, gain: 0.02, attack: 0.002 });
    if (Math.random() < 0.22) {
      tone({ type: "square", freq: freq * 2, dur: 0.018, gain: 0.008, attack: 0.002 });
    }
  });
}

export function lock(progress: number) {
  schedule("lock", 28, () => {
    const p = Math.max(0, Math.min(1, progress));
    const scalePosition = p * (PENTATONIC.length - 1);
    const index = Math.floor(scalePosition);
    const remainder = scalePosition - index;
    const startFreq = noteFromScale(index, 1);
    const endFreq = noteFromScale(Math.min(index + 1, PENTATONIC.length - 1), 1);
    const freq = startFreq * (endFreq / startFreq) ** remainder;
    tone({ type: "sine", freq, dur: 0.07, gain: 0.07, attack: 0.006 });
    noise({ freq: 4800, q: 2, dur: 0.012, gain: 0.009 });
  });
}

export function decoded() {
  playArpeggio("decoded", 250, [440, 523.25, 659.25, 783.99], 0.13);
}

export function click() {
  schedule("click", 65, () => {
    noise({ freq: 1150, q: 1.5, dur: 0.045, gain: 0.09 });
    tone({ type: "sine", freq: 190, freqEnd: 115, dur: 0.065, gain: 0.11, attack: 0.003 });
    noise({ freq: 3200, q: 2, dur: 0.018, gain: 0.025, delay: 0.085 });
  });
}

export function whoosh(ms: number, strength: number) {
  schedule("whoosh", 140, () => {
    const dur = Math.max(0.08, Math.min(ms, 780)) / 1000;
    const level = Math.max(0.01, Math.min(strength, 1)) * 0.055;
    noise({ freq: 350, freqEnd: 2400, q: 0.7, dur, gain: level, filter: "lowpass" });
  });
}

export function select(ms: number) {
  schedule("select", 300, () => {
    const dur = Math.max(0.08, Math.min(ms, 780)) / 1000;
    noise({ freq: 450, freqEnd: 3000, q: 0.8, dur, gain: 0.045, filter: "lowpass" });
    tone({ type: "sawtooth", freq: 260, freqEnd: 660, dur, gain: 0.018, attack: 0.08 });
  });
}

export function dot(index: number) {
  schedule("dot", 100, () => {
    const freq = noteFromScale(Math.max(0, Math.floor(index)), 2);
    tone({ type: "sine", freq, dur: 0.085, gain: 0.035, attack: 0.01 });
  });
}

export function think() {
  schedule("think", 250, () => {
    tone({ type: "sine", freq: 440, dur: 0.12, gain: 0.025, attack: 0.02 });
    tone({ type: "sine", freq: 523.25, dur: 0.12, gain: 0.025, delay: 0.16, attack: 0.02 });
  });
}

export function msgIn() {
  schedule("msgIn", 120, () => {
    tone({ type: "sine", freq: 659.25, dur: 0.09, gain: 0.05 });
    tone({ type: "sine", freq: 783.99, dur: 0.12, gain: 0.04, delay: 0.1 });
  });
}

export function msgOut() {
  schedule("msgOut", 120, () => {
    tone({ type: "triangle", freq: 523.25, freqEnd: 783.99, dur: 0.065, gain: 0.045 });
  });
}

export function swap() {
  schedule("swap", 120, () => {
    noise({ freq: 500, freqEnd: 1800, q: 0.8, dur: 0.11, gain: 0.035, filter: "lowpass" });
    tone({ type: "triangle", freq: 330, freqEnd: 494, dur: 0.15, gain: 0.045 });
  });
}

export function build() {
  schedule("build", 180, () => {
    noise({ freq: 180, freqEnd: 900, q: 0.65, dur: 0.5, gain: 0.075, filter: "lowpass" });
    tone({ type: "sine", freq: 110, freqEnd: 330, dur: 0.48, gain: 0.055, attack: 0.12 });
  });
}

export function theme(toDark: boolean) {
  schedule("theme", 200, () => {
    const start = toDark ? 740 : 330;
    const end = toDark ? 330 : 740;
    noise({
      freq: toDark ? 1800 : 350,
      freqEnd: toDark ? 350 : 1800,
      q: 0.8,
      dur: 0.42,
      gain: 0.04,
      filter: "lowpass",
    });
    tone({ type: "triangle", freq: start, freqEnd: end, dur: 0.42, gain: 0.05, attack: 0.04 });
    tone({ type: "sine", freq: end, dur: 0.11, gain: 0.04, delay: 0.42 });
  });
}

export function complete() {
  playArpeggio("complete", 400, [392, 493.88, 587.33, 783.99], 0.2);
}

export function confirm() {
  schedule("confirm", 200, () => {
    tone({ type: "sine", freq: 587.33, dur: 0.09, gain: 0.045 });
    tone({ type: "sine", freq: 783.99, dur: 0.12, gain: 0.045, delay: 0.11 });
  });
}
