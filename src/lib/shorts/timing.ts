import type { TimedWord } from "./types";

/**
 * Spread the words of a spoken line across [start, end] seconds.
 * Longer words get more time; words ending a clause get a small pause.
 */
export function timeWords(text: string, start: number, end: number): TimedWord[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const weights = words.map((w) => {
    const letters = w.replace(/[^\p{L}\p{N}]/gu, "").length;
    const pause = /[.!?]$/.test(w) ? 3 : /[,;:—-]$/.test(w) ? 1.5 : 0;
    return { word: w, speak: letters + 2, pause };
  });
  // the final word's pause is not spoken time
  const last = weights[weights.length - 1];
  if (last) last.pause = 0;
  const total = weights.reduce((s, w) => s + w.speak + w.pause, 0);
  const span = Math.max(0.01, end - start);
  let t = start;
  return weights.map((w) => {
    const speak = (w.speak / total) * span;
    const pause = (w.pause / total) * span;
    const word = { text: w.word, start: t, end: t + speak };
    t += speak + pause;
    return word;
  });
}

/** Index of the word being spoken at time t, or -1 before the first word. */
export function activeWordIndex(words: TimedWord[], t: number): number {
  let idx = -1;
  for (const [i, w] of words.entries()) {
    if (t >= w.start) idx = i;
    else break;
  }
  return idx;
}

/** Group words into short caption chunks (max `size` words, break on punctuation). */
export function chunkWords(words: TimedWord[], size = 3): TimedWord[][] {
  const chunks: TimedWord[][] = [];
  let cur: TimedWord[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= size || /[.!?,;:]$/.test(w.text)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

/** Loudness envelope of mono/stereo channels, normalised so speech peaks ≈ 1. */
export function computeEnvelope(
  channels: Float32Array[],
  sampleRate: number,
  rate: number,
): Float32Array {
  const len = channels[0]?.length ?? 0;
  const hop = Math.max(1, Math.floor(sampleRate / rate));
  const frames = Math.ceil(len / hop);
  const env = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    const from = f * hop;
    const to = Math.min(len, from + hop);
    for (const ch of channels) {
      for (let i = from; i < to; i++) {
        const s = ch[i] ?? 0;
        sum += s * s;
      }
    }
    env[f] = Math.sqrt(sum / Math.max(1, (to - from) * channels.length));
  }
  const sorted = Array.from(env).sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.95)] || 1;
  for (let f = 0; f < frames; f++) env[f] = Math.min(1, (env[f] ?? 0) / ref);
  return env;
}

/** 2-frame mouth: open when the voice is loud enough at time t. */
export function isMouthOpen(env: Float32Array, rate: number, t: number, threshold = 0.28) {
  const v = env[Math.floor(t * rate)];
  return v !== undefined && v > threshold;
}
