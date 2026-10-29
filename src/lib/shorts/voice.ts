// Free, on-device narration using open-source Piper voices that run in the
// browser. Produces a single 48 kHz AudioBuffer plus timing + loudness data.
import { computeEnvelope, timeWords } from "./timing";
import type { Story, Timeline, TimedBeat } from "./types";

export const VOICES = [
  { id: "en_US-hfc_male-medium", label: "Documentary (US male)", size: "63 MB" },
  { id: "en_GB-alan-medium", label: "British narrator", size: "63 MB" },
  { id: "en_US-hfc_female-medium", label: "Storyteller (US female)", size: "63 MB" },
  { id: "en_US-amy-low", label: "Quick & light (US female)", size: "28 MB" },
] as const;
export type VoiceId = (typeof VOICES)[number]["id"];

export const SAMPLE_RATE = 48000;
export const ENVELOPE_RATE = 60;
const GAP = 0.18; // seconds of silence between beats
const LEAD_IN = 0.25;

// Characters get pitch-shifted copies of the narrator voice (no extra downloads).
const CHARACTER_PITCH = [0.9, 1.14, 0.84, 1.24];

type Tts = typeof import("@diffusionstudio/vits-web");
let ttsPromise: Promise<Tts> | null = null;
const loadTts = () => (ttsPromise ??= import("@diffusionstudio/vits-web"));

export type VoiceProgress = { phase: "download" | "speak" | "mix"; progress: number; label: string };

export async function isVoiceDownloaded(voiceId: VoiceId): Promise<boolean> {
  try {
    const tts = await loadTts();
    const stored = await tts.stored();
    return stored.includes(voiceId);
  } catch {
    return false;
  }
}

async function decode(ctx: BaseAudioContext, blob: Blob): Promise<AudioBuffer> {
  const buf = await blob.arrayBuffer();
  return await ctx.decodeAudioData(buf);
}

/** Resample to SAMPLE_RATE and shift pitch by playing back at `rate`. */
async function renderAtRate(src: AudioBuffer, rate: number): Promise<AudioBuffer> {
  const length = Math.ceil((src.duration / rate) * SAMPLE_RATE) + 1;
  const off = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const node = off.createBufferSource();
  node.buffer = src;
  node.playbackRate.value = rate;
  node.connect(off.destination);
  node.start();
  return await off.startRendering();
}

/** Trim leading/trailing near-silence so beats feel snappy. */
function trimSilence(buf: AudioBuffer): { from: number; to: number } {
  const data = buf.getChannelData(0);
  const thr = 0.012;
  let from = 0;
  while (from < data.length && Math.abs(data[from] ?? 0) < thr) from++;
  let to = data.length - 1;
  while (to > from && Math.abs(data[to] ?? 0) < thr) to--;
  const pad = Math.floor(SAMPLE_RATE * 0.04);
  return { from: Math.max(0, from - pad), to: Math.min(data.length, to + pad) };
}

export async function synthesizeStory(
  story: Story,
  voiceId: VoiceId,
  onProgress: (p: VoiceProgress) => void,
): Promise<Timeline> {
  const tts = await loadTts();

  const already = (await tts.stored().catch(() => [] as string[])).includes(voiceId);
  if (!already) {
    onProgress({ phase: "download", progress: 0, label: "Downloading free voice (one time)" });
    await tts.download(voiceId, (p) => {
      if (p.total > 0 && p.url.endsWith(".onnx")) {
        onProgress({
          phase: "download",
          progress: p.loaded / p.total,
          label: `Downloading free voice (one time) · ${Math.round(p.loaded / 1e6)} / ${Math.round(p.total / 1e6)} MB`,
        });
      }
    });
  }

  const decodeCtx = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const segments: { buf: AudioBuffer; from: number; to: number }[] = [];
  for (const [i, beat] of story.beats.entries()) {
    onProgress({
      phase: "speak",
      progress: i / story.beats.length,
      label: `Recording voice line ${i + 1} of ${story.beats.length}`,
    });
    const wav = await tts.predict({ text: beat.text, voiceId });
    const raw = await decode(decodeCtx, wav);
    const charIdx = story.characters.findIndex((c) => c.id === beat.speaker);
    const rate = charIdx >= 0 ? (CHARACTER_PITCH[charIdx % CHARACTER_PITCH.length] ?? 1) : 1;
    const buf = await renderAtRate(raw, rate);
    segments.push({ buf, ...trimSilence(buf) });
  }

  onProgress({ phase: "mix", progress: 1, label: "Mixing the soundtrack" });
  const totalSamples =
    Math.ceil(LEAD_IN * SAMPLE_RATE) +
    segments.reduce((s, seg) => s + (seg.to - seg.from) + Math.ceil(GAP * SAMPLE_RATE), 0) +
    Math.ceil(0.6 * SAMPLE_RATE);
  const master = new AudioBuffer({ length: totalSamples, numberOfChannels: 1, sampleRate: SAMPLE_RATE });
  const out = master.getChannelData(0);

  const beats: TimedBeat[] = [];
  let cursor = Math.ceil(LEAD_IN * SAMPLE_RATE);
  segments.forEach((seg, i) => {
    const src = seg.buf.getChannelData(0).subarray(seg.from, seg.to);
    out.set(src, cursor);
    const start = cursor / SAMPLE_RATE;
    const end = (cursor + src.length) / SAMPLE_RATE;
    const beat = story.beats[i];
    if (!beat) return;
    beats.push({
      ...beat,
      index: i,
      start: i === 0 ? 0 : start - GAP / 2,
      end: end + GAP / 2,
      words: timeWords(beat.text, start + 0.03, end - 0.05),
    });
    cursor += src.length + Math.ceil(GAP * SAMPLE_RATE);
  });

  // gentle normalisation so every video has the same loudness
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) {
    const g = 0.92 / peak;
    for (let i = 0; i < out.length; i++) out[i] = (out[i] ?? 0) * g;
  }

  const duration = master.duration;
  const lastBeat = beats[beats.length - 1];
  if (lastBeat) lastBeat.end = duration;

  return {
    duration,
    beats,
    envelope: computeEnvelope([out], SAMPLE_RATE, ENVELOPE_RATE),
    envelopeRate: ENVELOPE_RATE,
    audio: master,
  };
}
