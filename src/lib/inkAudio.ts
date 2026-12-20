"use client";

/**
 * Procedural zero-asset Web Audio paper & ink micro-sound synthesizer.
 * Strictly OFF by default; AudioContext is only created after explicit user opt-in.
 */

type Listener = (enabled: boolean) => void;

let enabled = false;
let ctx: AudioContext | null = null;
const listeners = new Set<Listener>();

function ensureContext(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtor =
      typeof AudioContext === "function"
        ? AudioContext
        : "webkitAudioContext" in window &&
            typeof (window as Record<string, unknown>).webkitAudioContext === "function"
          ? ((window as Record<string, unknown>).webkitAudioContext as typeof AudioContext)
          : null;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  const active = ctx;
  if (active.state === "suspended") {
    void active.resume();
  }
  return active;
}

export function isInkAudioEnabled(): boolean {
  return enabled;
}

export function subscribeInkAudio(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function toggleInkAudio(): boolean {
  enabled = !enabled;
  if (enabled) {
    ensureContext();
    playPrismMorph();
  }
  listeners.forEach((fn) => fn(enabled));
  return enabled;
}

/**
 * Filtered paper-wind swoosh + subtle sub-pressure pulse on sky shockwave click.
 */
export function playShockwave(): void {
  const audio = ensureContext();
  if (!audio) return;

  const now = audio.currentTime;
  const dur = 0.24;

  // Filtered noise whisper
  const bufferSize = Math.floor(audio.sampleRate * dur);
  const noiseBuffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
  }
  const noise = audio.createBufferSource();
  noise.buffer = noiseBuffer;

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + dur);
  filter.Q.value = 1.6;

  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start(now);

  // Soft low pressure thump
  const osc = audio.createOscillator();
  const oscGain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(128, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
  oscGain.gain.setValueAtTime(0.045, now);
  oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
  osc.connect(oscGain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

/**
 * Delicate crystalline harmonic resonance on 3D prism morph or MBTI type selection.
 */
export function playPrismMorph(): void {
  const audio = ensureContext();
  if (!audio) return;

  const now = audio.currentTime;
  const freqs = [587.33, 880]; // D5 + A5 crisp open fifth
  freqs.forEach((f, idx) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.008, now + 0.22);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.036 : 0.015, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.24);

    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  });
}

/**
 * Soft water-droplet chirp when cursor/hover disturbs the reflection pool.
 */
export function playWaterDrop(): void {
  const audio = ensureContext();
  if (!audio) return;

  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.085);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.026, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.095);

  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}
