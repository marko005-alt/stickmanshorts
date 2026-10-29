// Offline MP4 export with WebCodecs (via mediabunny) — runs faster than real time.
import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  getFirstEncodableAudioCodec,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_MEDIUM,
} from "mediabunny";

import { FRAME_H, FRAME_W, renderFrame } from "./render";
import type { CaptionStyle, Story, Timeline } from "./types";

export const FPS = 30;

export async function exportMp4(
  story: Story,
  timeline: Timeline,
  style: CaptionStyle,
  onProgress: (p: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  if (typeof VideoEncoder === "undefined") {
    throw new Error("This browser can't make MP4 files. Please use Chrome, Edge or Safari.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = FRAME_W;
  canvas.height = FRAME_H;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Canvas is unavailable");

  const videoCodec = await getFirstEncodableVideoCodec(["avc", "hevc", "vp9", "av1"], {
    width: FRAME_W,
    height: FRAME_H,
  });
  if (!videoCodec) throw new Error("No video encoder is available in this browser.");
  const audioCodec = timeline.audio
    ? await getFirstEncodableAudioCodec(["aac", "opus"], {
        numberOfChannels: 1,
        sampleRate: timeline.audio.sampleRate,
      })
    : null;

  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
  const video = new CanvasSource(canvas, { codec: videoCodec, bitrate: QUALITY_HIGH, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: FPS });
  let audio: AudioBufferSource | null = null;
  if (audioCodec && timeline.audio) {
    audio = new AudioBufferSource({ codec: audioCodec, bitrate: QUALITY_MEDIUM });
    output.addAudioTrack(audio);
  }
  await output.start();

  if (audio && timeline.audio) await audio.add(timeline.audio);

  const frames = Math.ceil(timeline.duration * FPS);
  for (let f = 0; f < frames; f++) {
    if (signal?.aborted) {
      await output.cancel();
      throw new DOMException("Export cancelled", "AbortError");
    }
    const t = f / FPS;
    renderFrame(ctx, story, timeline, t, style);
    await video.add(t, 1 / FPS);
    if (f % 5 === 0) onProgress(f / frames);
  }
  video.close();
  audio?.close();
  await output.finalize();
  onProgress(1);
  const buffer = output.target.buffer;
  if (!buffer) throw new Error("Export produced no data");
  return new Blob([buffer], { type: "video/mp4" });
}
