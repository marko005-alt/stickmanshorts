// Frame compositor: background → time/weather → props → characters → icon →
// captions → overlays. A pure function of (story, timeline, t) so preview and
// export match exactly.
import {
  drawBackground,
  drawPaperOverlay,
  drawSkyMood,
  drawWeather,
  GROUND,
  H,
  HORIZON,
  W,
} from "./backgrounds";
import { drawCharacter } from "./draw-character";
import { HOT_RED, INK, NEON, PAPER } from "./palette";
import { drawFocusIcon, drawSceneProp } from "./scene-props";
import { activeWordIndex, chunkWords, isMouthOpen } from "./timing";
import type { CaptionStyle, Character, Story, Timeline, TimedBeat } from "./types";

type Ctx = CanvasRenderingContext2D;

export const CAPTION_Y = 700;

const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

function slotXs(n: number): number[] {
  if (n <= 1) return [W / 2];
  if (n === 2) return [320, 760];
  return [210, 540, 870];
}
const slotScale = (n: number) => (n <= 1 ? 1.2 : n === 2 ? 1.04 : 0.88);

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawNameTag(ctx: Ctx, name: string, x: number, y: number) {
  ctx.font = "400 34px 'Archivo Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(name.toUpperCase()).width + 36;
  roundRect(ctx, x - w / 2, y - 26, w, 52, 12);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.fillText(name.toUpperCase(), x, y + 2);
}

function drawTitle(ctx: Ctx, title: string) {
  ctx.font = "400 46px 'Archivo Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = title.toUpperCase();
  let size = 46;
  while (ctx.measureText(text).width > 860 && size > 26) {
    size -= 2;
    ctx.font = `400 ${size}px 'Archivo Black', sans-serif`;
  }
  const w = ctx.measureText(text).width + 60;
  ctx.save();
  ctx.translate(W / 2, 170);
  ctx.rotate(-0.02);
  roundRect(ctx, -w / 2 + 8, -38 + 8, w, 76, 16);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -w / 2, -38, w, 76, 16);
  ctx.fillStyle = NEON;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillText(text, 0, 3);
  ctx.restore();
}

function drawSubscribe(ctx: Ctx, local: number) {
  const s = easeOutBack(clamp01(local / 0.5)) * (1 + Math.sin(local * 8) * 0.03);
  ctx.save();
  ctx.translate(W / 2, 920);
  ctx.scale(s, s);
  roundRect(ctx, -230 + 8, -60 + 8, 460, 120, 60);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -230, -60, 460, 120, 60);
  ctx.fillStyle = HOT_RED;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = "400 58px 'Archivo Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FOLLOW", 0, 4);
  ctx.restore();
}

// ───────────────────────── captions ─────────────────────────

type WordLayout = { text: string; width: number; active: boolean; pop: number; idx: number };

function captionFont(style: CaptionStyle, size: number) {
  return style === "classic"
    ? `400 ${size}px 'Archivo Black', sans-serif`
    : `400 ${size}px 'Anton', 'Archivo Black', sans-serif`;
}

function drawCaptionLine(ctx: Ctx, style: CaptionStyle, words: WordLayout[], baseSize: number) {
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  let size = baseSize;
  const measure = () => {
    ctx.font = captionFont(style, size);
    const space = ctx.measureText(" ").width;
    let total = 0;
    for (const w of words) {
      w.width = ctx.measureText(w.text).width;
      total += w.width;
    }
    return total + space * (words.length - 1) + (style === "redbox" ? words.length * 28 : 0);
  };
  let total = measure();
  while (total > 960 && size > 50) {
    size -= 4;
    total = measure();
  }
  ctx.font = captionFont(style, size);
  const space = ctx.measureText(" ").width + (style === "redbox" ? 28 : 0);
  let x = W / 2 - total / 2;
  for (const w of words) {
    const cx = x + w.width / 2 + (style === "redbox" ? 14 : 0);
    const scale = w.active ? 1 + 0.16 * w.pop : 1;
    ctx.save();
    ctx.translate(cx, CAPTION_Y);
    ctx.scale(scale, scale);
    ctx.rotate(w.active && style === "neon" ? -0.03 : 0);
    if (style === "redbox" && w.active) {
      roundRect(ctx, -w.width / 2 - 18, -size * 0.62, w.width + 36, size * 1.2, 18);
      ctx.fillStyle = HOT_RED;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.lineJoin = "round";
    ctx.lineWidth = style === "classic" ? 14 : 20;
    ctx.strokeStyle = INK;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowOffsetY = 10;
    ctx.shadowBlur = 0;
    ctx.strokeText(w.text, -w.width / 2, 0);
    ctx.shadowColor = "transparent";
    ctx.fillStyle =
      style === "neon" ? (w.active ? NEON : PAPER) : style === "classic" ? (w.active ? NEON : PAPER) : PAPER;
    ctx.fillText(w.text, -w.width / 2, 0);
    ctx.restore();
    x += w.width + space;
  }
}

export function drawCaptions(ctx: Ctx, beat: TimedBeat, t: number, style: CaptionStyle) {
  const idx = activeWordIndex(beat.words, t);
  if (idx < 0) return;
  const word = beat.words[idx];
  if (!word) return;
  const pop = 1 - clamp01((t - word.start) / 0.14);

  if (style === "single") {
    const text = word.text.toUpperCase();
    const appear = easeOutBack(clamp01((t - word.start) / 0.12));
    ctx.save();
    ctx.translate(W / 2, CAPTION_Y);
    ctx.scale(0.6 + 0.4 * appear, 0.6 + 0.4 * appear);
    let size = 190;
    ctx.font = captionFont(style, size);
    while (ctx.measureText(text).width > 940 && size > 70) {
      size -= 6;
      ctx.font = captionFont(style, size);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 26;
    ctx.strokeStyle = INK;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowOffsetY = 12;
    ctx.strokeText(text, 0, 0);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = [NEON, PAPER, HOT_RED][idx % 3] ?? NEON;
    ctx.fillText(text, 0, 0);
    ctx.restore();
    return;
  }

  const size = style === "classic" ? 4 : 3;
  const chunks = chunkWords(beat.words, size);
  let offset = 0;
  for (const chunk of chunks) {
    const first = offset;
    offset += chunk.length;
    if (idx >= first && idx < offset) {
      const layout: WordLayout[] = chunk.map((w, i) => ({
        text: style === "classic" ? w.text : w.text.toUpperCase(),
        width: 0,
        active: first + i === idx,
        pop,
        idx: first + i,
      }));
      drawCaptionLine(ctx, style, layout, style === "classic" ? 92 : 124);
      return;
    }
  }
}

// ───────────────────────── frame ─────────────────────────

function beatAt(timeline: Timeline, t: number): TimedBeat | null {
  const beats = timeline.beats;
  if (!beats.length) return null;
  for (let i = beats.length - 1; i >= 0; i--) {
    const b = beats[i];
    if (b && t >= b.start) return b;
  }
  return beats[0] ?? null;
}

const poseFor = (beat: TimedBeat, id: string, i: number) =>
  beat.speaker === id || (beat.speaker === "narrator" && i === 0) ? beat.pose : "idle";

function drawCast(
  ctx: Ctx,
  story: Story,
  beat: TimedBeat,
  prev: TimedBeat | null,
  t: number,
  timeline: Timeline | null,
) {
  const local = t - beat.start;
  const cast = beat.onScreen
    .map((id) => story.characters.find((c) => c.id === id))
    .filter((c): c is Character => !!c);
  const xs = slotXs(cast.length);
  const scale = slotScale(cast.length);
  const prevCast = prev?.onScreen ?? [];
  const prevXs = slotXs(prevCast.length);

  cast.forEach((c, i) => {
    const targetX = xs[i] ?? W / 2;
    const pi = prevCast.indexOf(c.id);
    const entering = pi < 0 && beat.index !== 0; // first frame doubles as the thumbnail
    const fromX = pi >= 0 ? (prevXs[pi] ?? targetX) : !entering ? targetX : targetX < W / 2 ? -260 : W + 260;
    const dur = entering ? 0.6 : 0.4;
    const p = easeOut(clamp01(local / dur));
    const x = fromX + (targetX - fromX) * p;
    const moving = Math.abs(targetX - fromX) > 20;
    const walk = moving ? clamp01((1 - p) * 3) : 0;
    const speaking = beat.speaker === c.id;
    const mouthOpen =
      speaking && !!timeline && isMouthOpen(timeline.envelope, timeline.envelopeRate, t);
    const emotion = speaking || beat.speaker === "narrator" || i === 0 ? beat.emotion : "neutral";
    const pose = poseFor(beat, c.id, i);
    const prevPose = prev && pi >= 0 ? poseFor(prev, c.id, pi) : pose;
    let y = GROUND + Math.sin(t * 2.2 + i * 1.7) * 4;
    if (mouthOpen) y -= 6;
    if (emotion === "shocked") y -= Math.max(0, 1 - local / 0.4) * 80 * Math.abs(Math.sin(local * 8));
    if (emotion === "happy") y -= Math.abs(Math.sin(t * 5 + i)) * 10;
    const shake = emotion === "angry" ? Math.sin(t * 45 + i) * 3 : 0;
    const restFacing: 1 | -1 = cast.length === 1 ? 1 : targetX > W / 2 ? -1 : 1;
    const facing: 1 | -1 = walk > 0.3 ? (targetX > fromX ? 1 : -1) : restFacing;

    // OverSimplified-style burst behind whoever reacts strongly
    if ((speaking || (beat.speaker === "narrator" && i === 0)) && (emotion === "shocked" || emotion === "angry") && local < 1.2) {
      drawBurst(ctx, x, GROUND - 260 * scale, t, emotion === "angry", 1 - clamp01((local - 0.8) / 0.4));
    }

    drawCharacter(ctx, c, {
      x: x + shake,
      y,
      scale: scale * (speaking ? 1.06 : 1),
      facing,
      emotion,
      pose,
      mouthOpen,
      speaking,
      t,
      seed: i * 2.3,
      walk,
      prevPose,
      poseBlend: easeOut(clamp01(local / 0.3)),
    });
    if (p > 0.6) drawNameTag(ctx, c.name, x, GROUND + 70);
  });
}

function drawBurst(ctx: Ctx, x: number, y: number, t: number, angry: boolean, alpha: number) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.4);
  ctx.globalAlpha = alpha * (angry ? 0.35 : 0.5);
  ctx.fillStyle = angry ? HOT_RED : PAPER;
  for (let i = 0; i < 16; i++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.beginPath();
    ctx.moveTo(-18, -120);
    ctx.lineTo(0, -620);
    ctx.lineTo(18, -120);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ───────────────────────── props + focus icon ─────────────────────────

const PROP_SLOTS = [
  { x: 135, y: GROUND - 60, s: 0.8 },
  { x: 945, y: GROUND - 60, s: 0.8 },
  { x: 540, y: HORIZON + 70, s: 0.55 },
];

function drawProps(ctx: Ctx, beat: TimedBeat, prev: TimedBeat | null, t: number, instant: boolean) {
  const local = t - beat.start;
  const sameScene = !!prev && prev.setting === beat.setting;
  // draw the distant (centre) slot first so near props overlap it
  const order = [2, 0, 1];
  for (const slot of order) {
    const prop = beat.props[slot];
    const pos = PROP_SLOTS[slot];
    if (!prop || !pos) continue;
    const isNew = !(sameScene && prev?.props.includes(prop));
    const appear = instant || !isNew ? 1 : easeOutBack(clamp01((local - slot * 0.08) / 0.4));
    if (appear <= 0) continue;
    const flip = slot === 1 ? -1 : 1;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(pos.s * flip, pos.s * appear);
    // shadow
    ctx.beginPath();
    ctx.ellipse(0, 4, 120, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fill();
    drawSceneProp(ctx, prop, t, slot * 1.7);
    ctx.restore();
  }
}

const FOCUS_Y = 420;

function focusAppear(beat: TimedBeat, prev: TimedBeat | null, next: TimedBeat | null, t: number) {
  if (!beat.focus) return 0;
  const local = t - beat.start;
  const fresh = !prev || prev.focus !== beat.focus;
  const inK = fresh ? easeOutBack(clamp01((local - 0.12) / 0.45)) : 1;
  const leaving = !next || next.focus !== beat.focus;
  const outK = leaving && next ? clamp01((beat.end - t) / 0.18) : 1;
  return Math.min(inK, outK) * 0.9;
}

// ───────────────────────── cover ─────────────────────────

/** Cover frame shown before the voice-over is ready. */
function drawCover(ctx: Ctx, story: Story | null, t: number) {
  const first = story?.beats[0];
  const setting = first?.setting ?? "village";
  drawBackground(ctx, setting, t);
  if (story) {
    const fakeBeat: TimedBeat = {
      ...(first ?? {
        section: "hook",
        speaker: "narrator",
        text: "",
        emotion: "happy",
        pose: "cheer",
        setting,
        time: "day",
        weather: "clear",
        props: [],
        focus: null,
        onScreen: [],
      }),
      onScreen: story.characters.slice(0, 3).map((c) => c.id),
      speaker: "narrator",
      emotion: "neutral",
      pose: "idle",
      index: 0,
      start: -10,
      end: 0,
      words: [],
    };
    drawSkyMood(ctx, setting, fakeBeat.time, fakeBeat.weather, t);
    drawProps(ctx, fakeBeat, null, t, true);
    drawCast(ctx, story, fakeBeat, null, t, null);
    drawWeather(ctx, setting, fakeBeat.weather, t);
    if (fakeBeat.focus) drawFocusIcon(ctx, fakeBeat.focus, W / 2, FOCUS_Y, t, 0.9);
    drawTitle(ctx, story.title);
  } else {
    drawCharacter(
      ctx,
      {
        id: "host",
        name: "You",
        role: "",
        outfitColor: "red",
        headwear: null,
        facewear: [],
        bodywear: null,
        held: [],
      },
      {
        x: W / 2,
        y: GROUND,
        scale: 1.25,
        facing: 1,
        emotion: "happy",
        pose: Math.floor(t / 1.2) % 2 ? "cheer" : "point",
        mouthOpen: Math.floor(t * 4) % 2 === 0,
        speaking: true,
        t,
        seed: 0,
      },
    );
    const layout: WordLayout[] = ["YOUR", "SHORT", "HERE"].map((w, i) => ({
      text: w,
      width: 0,
      active: Math.floor(t * 2) % 3 === i,
      pop: 0,
      idx: i,
    }));
    drawCaptionLine(ctx, "neon", layout, 124);
  }
  drawPaperOverlay(ctx);
}

/** Page-swipe wipe used when the story moves to a new place. */
function drawWipe(ctx: Ctx, local: number) {
  const dur = 0.34;
  if (local >= dur) return;
  const p = easeOut(clamp01(local / dur));
  const edge = -260 + (W + 620) * p;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(edge + 180, 0);
  ctx.lineTo(W + 400, 0);
  ctx.lineTo(W + 400, H);
  ctx.lineTo(edge - 180, H);
  ctx.closePath();
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.lineWidth = 16;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(edge + 180 + 40, 0);
  ctx.lineTo(edge - 180 + 40, H);
  ctx.lineWidth = 22;
  ctx.strokeStyle = NEON;
  ctx.stroke();
  ctx.restore();
}

export function renderFrame(
  ctx: Ctx,
  story: Story | null,
  timeline: Timeline | null,
  t: number,
  style: CaptionStyle,
) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (!story || !timeline || timeline.beats.length === 0) {
    drawCover(ctx, story, t);
    ctx.restore();
    return;
  }
  const beat = beatAt(timeline, t);
  if (!beat) {
    ctx.restore();
    return;
  }
  const prev = beat.index > 0 ? (timeline.beats[beat.index - 1] ?? null) : null;
  const next = timeline.beats[beat.index + 1] ?? null;
  const local = t - beat.start;
  const span = Math.max(0.5, beat.end - beat.start);
  const progress = clamp01(local / span);

  // camera: zoom punch on every beat, slow push-in + drift, shake on shocks
  const punch = 1 + 0.035 * Math.max(0, 1 - local / 0.35);
  const push = 1 + 0.045 * easeOut(progress);
  const drift = (beat.index % 2 ? 1 : -1) * 24 * (progress - 0.5);
  const shakeK = beat.emotion === "shocked" ? Math.max(0, 1 - local / 0.35) : 0;
  const shakeX = Math.sin(t * 70) * 10 * shakeK;
  const shakeY = Math.cos(t * 55) * 8 * shakeK;
  ctx.save();
  ctx.translate(W / 2 + drift + shakeX, H * 0.6 + shakeY);
  ctx.scale(punch * push, punch * push);
  ctx.translate(-W / 2, -H * 0.6);
  drawBackground(ctx, beat.setting, t);
  drawSkyMood(ctx, beat.setting, beat.time, beat.weather, t);
  drawProps(ctx, beat, prev, t, beat.index === 0);
  drawCast(ctx, story, beat, prev, t, timeline);
  ctx.restore();

  drawWeather(ctx, beat.setting, beat.weather, t);
  if (beat.section === "cta") drawSubscribe(ctx, local);
  if (beat.focus) drawFocusIcon(ctx, beat.focus, W / 2, FOCUS_Y, t, focusAppear(beat, prev, next, t));
  drawPaperOverlay(ctx);
  if (prev && prev.setting !== beat.setting) drawWipe(ctx, local);
  drawTitle(ctx, story.title);
  drawCaptions(ctx, beat, t, style);
  ctx.restore();
}

export { W as FRAME_W, H as FRAME_H };
