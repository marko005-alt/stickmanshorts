// Procedural stickman renderer. Everything is drawn in a local space where the
// feet sit at (0, 0) and the character faces right (+x).
import { GOLD, INK, METAL, OUTFIT, PAPER } from "./palette";
import type { Character, Emotion, HeldItem, Pose } from "./types";

type Ctx = CanvasRenderingContext2D;
type P = { x: number; y: number };

const HEAD_R = 50;
const HEAD_Y = -342;
const NECK_Y = -292;
const SHOULDER_Y = -262;
const HIP_Y = -135;
const LW = 10;

type ArmPose = { elbow: P; hand: P; tilt: number };
const POSE_ARMS: Record<Pose, { r: ArmPose; l: ArmPose }> = {
  idle: {
    r: { elbow: { x: 40, y: -200 }, hand: { x: 62, y: -140 }, tilt: 0.15 },
    l: { elbow: { x: -40, y: -200 }, hand: { x: -62, y: -140 }, tilt: -0.15 },
  },
  point: {
    r: { elbow: { x: 78, y: -268 }, hand: { x: 152, y: -290 }, tilt: 1.25 },
    l: { elbow: { x: -40, y: -200 }, hand: { x: -62, y: -140 }, tilt: -0.15 },
  },
  cheer: {
    r: { elbow: { x: 62, y: -322 }, hand: { x: 88, y: -398 }, tilt: 0.25 },
    l: { elbow: { x: -62, y: -322 }, hand: { x: -88, y: -398 }, tilt: -0.25 },
  },
  fight: {
    r: { elbow: { x: 72, y: -302 }, hand: { x: 118, y: -334 }, tilt: 0.65 },
    l: { elbow: { x: 58, y: -222 }, hand: { x: 108, y: -232 }, tilt: 1.1 },
  },
  think: {
    r: { elbow: { x: 62, y: -212 }, hand: { x: 24, y: -296 }, tilt: -0.35 },
    l: { elbow: { x: -46, y: -196 }, hand: { x: -16, y: -160 }, tilt: 0.2 },
  },
  shrug: {
    r: { elbow: { x: 56, y: -214 }, hand: { x: 116, y: -266 }, tilt: 0.9 },
    l: { elbow: { x: -56, y: -214 }, hand: { x: -116, y: -266 }, tilt: -0.9 },
  },
};

export type CharacterDrawOptions = {
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1;
  emotion: Emotion;
  pose: Pose;
  mouthOpen: boolean;
  speaking: boolean;
  t: number;
  seed: number;
  /** 0 = standing still, 1 = full walking stride */
  walk?: number;
  /** Pose held before this one; arms blend from it while poseBlend < 1 */
  prevPose?: Pose;
  poseBlend?: number;
};

function line(ctx: Ctx, a: P, b: P, w = LW, color = INK) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function polyline(ctx: Ctx, pts: P[], w = LW, color = INK) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
}

function fillStroke(ctx: Ctx, fill: string, w = 6) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.stroke();
}

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function torsoPath(ctx: Ctx, topW: number, bottomW: number, top: number, bottom: number) {
  ctx.beginPath();
  ctx.moveTo(-topW / 2, top + 8);
  ctx.quadraticCurveTo(-topW / 2, top, -topW / 2 + 10, top);
  ctx.lineTo(topW / 2 - 10, top);
  ctx.quadraticCurveTo(topW / 2, top, topW / 2, top + 8);
  ctx.lineTo(bottomW / 2, bottom);
  ctx.lineTo(-bottomW / 2, bottom);
  ctx.closePath();
}

// ───────────────────────── outfits ─────────────────────────

function drawCapeBack(ctx: Ctx, c: Character, t: number) {
  if (c.bodywear !== "cape" && c.bodywear !== "royal-robe") return;
  const col = c.bodywear === "royal-robe" ? OUTFIT[c.outfitColor].dark : OUTFIT[c.outfitColor].base;
  const flap = Math.sin(t * 3) * 10;
  ctx.beginPath();
  ctx.moveTo(-30, SHOULDER_Y - 6);
  ctx.lineTo(30, SHOULDER_Y - 6);
  ctx.quadraticCurveTo(70 + flap, -150, 64 + flap * 1.6, -40);
  ctx.quadraticCurveTo(0, -24 + flap, -86 - flap * 1.2, -46);
  ctx.quadraticCurveTo(-74, -150, -30, SHOULDER_Y - 6);
  ctx.closePath();
  fillStroke(ctx, col, 6);
}

function drawOutfit(ctx: Ctx, c: Character) {
  const o = OUTFIT[c.outfitColor];
  switch (c.bodywear) {
    case "lab-coat": {
      torsoPath(ctx, 78, 104, SHOULDER_Y - 6, -70);
      fillStroke(ctx, "#fbfbf7");
      line(ctx, { x: 0, y: SHOULDER_Y + 4 }, { x: 0, y: -72 }, 4);
      polyline(ctx, [{ x: -18, y: SHOULDER_Y - 4 }, { x: 0, y: -210 }, { x: 18, y: SHOULDER_Y - 4 }], 4);
      ctx.beginPath();
      ctx.rect(-36, -170, 22, 18);
      fillStroke(ctx, "#fbfbf7", 3);
      line(ctx, { x: -30, y: -172 }, { x: -30, y: -184 }, 4, "#2f6fd6");
      break;
    }
    case "toga": {
      torsoPath(ctx, 74, 92, SHOULDER_Y - 6, -96);
      fillStroke(ctx, "#f5f1e6");
      ctx.beginPath();
      ctx.moveTo(-36, SHOULDER_Y - 2);
      ctx.lineTo(-20, SHOULDER_Y - 6);
      ctx.lineTo(46, -110);
      ctx.lineTo(30, -98);
      ctx.closePath();
      fillStroke(ctx, o.base, 4);
      break;
    }
    case "armor": {
      torsoPath(ctx, 80, 70, SHOULDER_Y - 8, HIP_Y + 8);
      const plate = c.headwear === "samurai-helmet" ? o.base : METAL.base;
      fillStroke(ctx, plate);
      for (let y = -228; y < HIP_Y; y += 22) line(ctx, { x: -32, y }, { x: 32, y }, 3);
      // pauldrons
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * 40, SHOULDER_Y + 2, 22, 14, 0, 0, Math.PI * 2);
        fillStroke(ctx, plate, 4);
      }
      // skirt
      ctx.beginPath();
      ctx.moveTo(-34, HIP_Y + 6);
      ctx.lineTo(34, HIP_Y + 6);
      ctx.lineTo(42, -92);
      ctx.lineTo(-42, -92);
      ctx.closePath();
      fillStroke(ctx, c.headwear === "samurai-helmet" ? o.dark : METAL.dark, 4);
      break;
    }
    case "kimono": {
      torsoPath(ctx, 82, 96, SHOULDER_Y - 6, -60);
      fillStroke(ctx, o.base);
      polyline(ctx, [{ x: -22, y: SHOULDER_Y - 4 }, { x: 10, y: -196 }], 8, PAPER);
      polyline(ctx, [{ x: 22, y: SHOULDER_Y - 4 }, { x: -6, y: -205 }], 8, PAPER);
      ctx.beginPath();
      ctx.rect(-43, -178, 86, 26);
      fillStroke(ctx, GOLD.base, 4);
      break;
    }
    case "suit": {
      torsoPath(ctx, 76, 72, SHOULDER_Y - 6, HIP_Y + 16);
      fillStroke(ctx, "#2b2a2e");
      ctx.beginPath();
      ctx.moveTo(-16, SHOULDER_Y - 4);
      ctx.lineTo(0, -200);
      ctx.lineTo(16, SHOULDER_Y - 4);
      ctx.closePath();
      fillStroke(ctx, PAPER, 3);
      ctx.beginPath();
      ctx.moveTo(-6, SHOULDER_Y + 2);
      ctx.lineTo(6, SHOULDER_Y + 2);
      ctx.lineTo(9, -212);
      ctx.lineTo(0, -198);
      ctx.lineTo(-9, -212);
      ctx.closePath();
      fillStroke(ctx, o.base === "#2f2c29" ? "#d63a2f" : o.base, 3);
      break;
    }
    case "royal-robe": {
      torsoPath(ctx, 84, 128, SHOULDER_Y - 6, -24);
      fillStroke(ctx, o.base);
      ctx.beginPath();
      ctx.rect(-66, -46, 132, 22);
      fillStroke(ctx, "#fbf8f1", 4);
      for (let x = -54; x <= 54; x += 18) {
        circle(ctx, x, -35, 3);
        ctx.fillStyle = INK;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(0, SHOULDER_Y + 2, 46, 14, 0, 0, Math.PI * 2);
      fillStroke(ctx, "#fbf8f1", 4);
      break;
    }
    case "uniform": {
      torsoPath(ctx, 78, 70, SHOULDER_Y - 6, HIP_Y + 14);
      fillStroke(ctx, o.base);
      for (let y = -236; y < HIP_Y; y += 24) {
        circle(ctx, 0, y, 4.5);
        fillStroke(ctx, GOLD.base, 2);
      }
      ctx.beginPath();
      ctx.rect(-36, -158, 72, 12);
      fillStroke(ctx, INK, 2);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.rect(s * 40 - 16, SHOULDER_Y - 10, 32, 10);
        fillStroke(ctx, GOLD.base, 3);
      }
      break;
    }
    default:
      break;
  }
}

// ───────────────────────── held items ─────────────────────────

function drawItem(ctx: Ctx, item: HeldItem, hand: P, tilt: number, c: Character, t: number) {
  const o = OUTFIT[c.outfitColor];
  ctx.save();
  ctx.translate(hand.x, hand.y);
  if (item !== "shield" && item !== "scroll" && item !== "book") ctx.rotate(tilt);
  switch (item) {
    case "sword": {
      ctx.beginPath();
      ctx.moveTo(-7, -20);
      ctx.lineTo(-7, -140);
      ctx.lineTo(0, -160);
      ctx.lineTo(7, -140);
      ctx.lineTo(7, -20);
      ctx.closePath();
      fillStroke(ctx, METAL.light, 4);
      ctx.beginPath();
      ctx.rect(-24, -22, 48, 10);
      fillStroke(ctx, GOLD.base, 4);
      line(ctx, { x: 0, y: -12 }, { x: 0, y: 18 }, 9, "#6b4426");
      break;
    }
    case "katana": {
      ctx.beginPath();
      ctx.moveTo(-4, -24);
      ctx.quadraticCurveTo(-14, -110, 2, -196);
      ctx.quadraticCurveTo(4, -110, 6, -24);
      ctx.closePath();
      fillStroke(ctx, METAL.light, 4);
      ctx.beginPath();
      ctx.ellipse(0, -22, 16, 5, 0, 0, Math.PI * 2);
      fillStroke(ctx, GOLD.base, 3);
      line(ctx, { x: 0, y: -16 }, { x: 0, y: 40 }, 8, INK);
      break;
    }
    case "spear": {
      line(ctx, { x: 0, y: 110 }, { x: 0, y: -220 }, 7, "#7a5130");
      ctx.beginPath();
      ctx.moveTo(-12, -216);
      ctx.lineTo(0, -262);
      ctx.lineTo(12, -216);
      ctx.closePath();
      fillStroke(ctx, METAL.light, 4);
      break;
    }
    case "shield": {
      circle(ctx, 18, 0, 60);
      fillStroke(ctx, o.base, 7);
      circle(ctx, 18, 0, 46);
      ctx.strokeStyle = METAL.base;
      ctx.lineWidth = 6;
      ctx.stroke();
      circle(ctx, 18, 0, 14);
      fillStroke(ctx, METAL.light, 4);
      break;
    }
    case "scroll": {
      ctx.beginPath();
      ctx.rect(-6, -46, 62, 70);
      fillStroke(ctx, "#f3e4bf", 4);
      for (let y = -32; y < 14; y += 12) line(ctx, { x: 6, y }, { x: 46, y }, 3, "#8a7a5a");
      for (const y of [-50, 28]) {
        ctx.beginPath();
        ctx.rect(-10, y - 6, 70, 12);
        fillStroke(ctx, "#d9c08c", 3);
      }
      break;
    }
    case "flask": {
      ctx.beginPath();
      ctx.moveTo(-8, -64);
      ctx.lineTo(-8, -38);
      ctx.arc(0, -12, 28, -Math.PI / 2 - 0.3, Math.PI * 1.5 + 0.3, false);
      ctx.lineTo(8, -64);
      ctx.closePath();
      fillStroke(ctx, "#dff3f0", 4);
      ctx.beginPath();
      ctx.arc(0, -12, 22, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fillStyle = "#4fdc6c";
      ctx.fill();
      const b = (t * 1.5) % 1;
      circle(ctx, 4, -70 - b * 50, 6 * (1 - b) + 2);
      ctx.fillStyle = "#4fdc6c";
      ctx.fill();
      break;
    }
    case "musket": {
      ctx.rotate(-0.4);
      line(ctx, { x: 0, y: 60 }, { x: 0, y: -60 }, 16, "#7a5130");
      line(ctx, { x: 0, y: -50 }, { x: 0, y: -210 }, 7, METAL.dark);
      break;
    }
    case "flag": {
      line(ctx, { x: 0, y: 40 }, { x: 0, y: -270 }, 6, "#7a5130");
      const w = Math.sin(t * 5) * 8;
      ctx.beginPath();
      ctx.moveTo(3, -268);
      ctx.quadraticCurveTo(50, -282 + w, 100, -268);
      ctx.lineTo(100, -206);
      ctx.quadraticCurveTo(50, -220 - w, 3, -206);
      ctx.closePath();
      fillStroke(ctx, o.base, 5);
      break;
    }
    case "telescope": {
      ctx.rotate(0.9);
      ctx.beginPath();
      ctx.moveTo(-8, 20);
      ctx.lineTo(-14, -110);
      ctx.lineTo(14, -110);
      ctx.lineTo(8, 20);
      ctx.closePath();
      fillStroke(ctx, GOLD.base, 4);
      line(ctx, { x: -12, y: -60 }, { x: 12, y: -60 }, 4);
      break;
    }
    case "book": {
      ctx.beginPath();
      ctx.rect(-4, -40, 48, 64);
      fillStroke(ctx, o.dark, 5);
      line(ctx, { x: 6, y: -40 }, { x: 6, y: 24 }, 4, GOLD.base);
      break;
    }
    case "hook": {
      ctx.beginPath();
      ctx.arc(0, -26, 18, Math.PI * 0.5, Math.PI * 1.8, true);
      ctx.strokeStyle = METAL.light;
      ctx.lineWidth = 9;
      ctx.stroke();
      break;
    }
    case "torch": {
      line(ctx, { x: 0, y: 30 }, { x: 0, y: -80 }, 10, "#7a5130");
      const f = Math.sin(t * 18) * 6;
      ctx.beginPath();
      ctx.moveTo(-20, -84);
      ctx.quadraticCurveTo(-22, -130, 0 + f, -150);
      ctx.quadraticCurveTo(22, -126, 20, -84);
      ctx.closePath();
      fillStroke(ctx, "#ff9a1f", 4);
      ctx.beginPath();
      ctx.moveTo(-9, -88);
      ctx.quadraticCurveTo(0, -128, 9, -88);
      ctx.closePath();
      ctx.fillStyle = "#fff06a";
      ctx.fill();
      break;
    }
    case "pickaxe": {
      line(ctx, { x: 0, y: 40 }, { x: 0, y: -150 }, 8, "#7a5130");
      ctx.beginPath();
      ctx.moveTo(-70, -120);
      ctx.quadraticCurveTo(0, -176, 70, -120);
      ctx.quadraticCurveTo(0, -156, -70, -120);
      ctx.closePath();
      fillStroke(ctx, METAL.base, 5);
      break;
    }
  }
  ctx.restore();
}

// ───────────────────────── head, face, hats ─────────────────────────

function drawFace(ctx: Ctx, emotion: Emotion, mouthOpen: boolean, t: number, c: Character) {
  const eyeY = -6;
  const ex = 18;
  const hasPatch = c.facewear.includes("eyepatch");
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";

  // Eyes
  const blink = (t * 0.7 + c.id.length * 0.13) % 3.2 < 0.12;
  for (const s of [-1, 1]) {
    if (hasPatch && s === 1) continue;
    const x = s * ex + 6;
    if (blink && emotion !== "shocked") {
      line(ctx, { x: x - 6, y: eyeY }, { x: x + 6, y: eyeY }, 4);
    } else if (emotion === "happy") {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, eyeY + 4, 7, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (emotion === "shocked") {
      circle(ctx, x, eyeY, 10);
      ctx.fillStyle = PAPER;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
      circle(ctx, x + 1, eyeY, 4);
      ctx.fillStyle = INK;
      ctx.fill();
    } else {
      circle(ctx, x, eyeY, 6);
      ctx.fill();
    }
  }
  // Brows
  if (emotion === "angry") {
    line(ctx, { x: -24 + 6, y: -26 }, { x: -6 + 6, y: -18 }, 5);
    line(ctx, { x: 24 + 6, y: -26 }, { x: 6 + 6, y: -18 }, 5);
  } else if (emotion === "sad") {
    line(ctx, { x: -26 + 6, y: -18 }, { x: -8 + 6, y: -25 }, 4);
    line(ctx, { x: 26 + 6, y: -18 }, { x: 8 + 6, y: -25 }, 4);
  } else if (emotion === "shocked") {
    line(ctx, { x: -26 + 6, y: -28 }, { x: -10 + 6, y: -31 }, 4);
    line(ctx, { x: 26 + 6, y: -28 }, { x: 10 + 6, y: -31 }, 4);
  }

  // Mouth (2-frame: open / closed)
  const mx = 8;
  const my = 22;
  ctx.lineWidth = 5;
  if (mouthOpen) {
    ctx.beginPath();
    if (emotion === "happy") {
      ctx.moveTo(mx - 16, my - 4);
      ctx.quadraticCurveTo(mx, my + 26, mx + 16, my - 4);
      ctx.closePath();
    } else if (emotion === "shocked") {
      ctx.ellipse(mx, my + 2, 10, 14, 0, 0, Math.PI * 2);
    } else if (emotion === "angry") {
      ctx.rect(mx - 15, my - 6, 30, 14);
    } else {
      ctx.ellipse(mx, my, 13, 10, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = "#5a1d1a";
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    if (emotion === "happy") {
      ctx.arc(mx, my - 8, 15, 0.25 * Math.PI, 0.75 * Math.PI);
    } else if (emotion === "sad") {
      ctx.arc(mx, my + 12, 13, 1.2 * Math.PI, 1.8 * Math.PI);
    } else if (emotion === "shocked") {
      ctx.ellipse(mx, my + 2, 6, 8, 0, 0, Math.PI * 2);
    } else if (emotion === "angry") {
      ctx.moveTo(mx - 14, my + 2);
      ctx.lineTo(mx - 5, my - 2);
      ctx.lineTo(mx + 4, my + 2);
      ctx.lineTo(mx + 14, my - 2);
    } else {
      ctx.moveTo(mx - 12, my);
      ctx.lineTo(mx + 12, my);
    }
    ctx.stroke();
  }
}

function drawFacewear(ctx: Ctx, c: Character, t: number) {
  for (const f of c.facewear) {
    switch (f) {
      case "glasses": {
        ctx.lineWidth = 4;
        ctx.strokeStyle = INK;
        for (const s of [-1, 1]) {
          circle(ctx, s * 18 + 6, -6, 13);
          ctx.fillStyle = "rgba(200,230,255,0.25)";
          ctx.fill();
          ctx.stroke();
        }
        line(ctx, { x: 1, y: -8 }, { x: 11, y: -8 }, 4);
        line(ctx, { x: -6, y: -8 }, { x: -46, y: -14 }, 4);
        break;
      }
      case "monocle": {
        circle(ctx, 24, -6, 14);
        ctx.lineWidth = 4;
        ctx.strokeStyle = GOLD.dark;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, 6);
        ctx.quadraticCurveTo(44, 40, 30, 60 + Math.sin(t * 2) * 3);
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
      case "eyepatch": {
        line(ctx, { x: -46, y: -24 }, { x: 46, y: 4 }, 4);
        ctx.beginPath();
        ctx.ellipse(24, -6, 13, 11, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        break;
      }
      case "mustache": {
        ctx.beginPath();
        ctx.moveTo(8, 10);
        ctx.quadraticCurveTo(-8, 4, -18, 18);
        ctx.quadraticCurveTo(-4, 14, 8, 16);
        ctx.quadraticCurveTo(20, 14, 34, 18);
        ctx.quadraticCurveTo(24, 4, 8, 10);
        ctx.fillStyle = c.headwear === "wild-hair" ? "#d8d4cc" : "#3a2a1e";
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
      case "beard": {
        const col = c.headwear === "wizard-hat" || c.role.match(/old|philosoph/i) ? "#e4e1da" : c.outfitColor === "brown" ? "#5a3a22" : "#3a2a1e";
        ctx.beginPath();
        ctx.moveTo(-40, 6);
        ctx.quadraticCurveTo(-36, 70, 8, 84);
        ctx.quadraticCurveTo(50, 70, 50, 6);
        ctx.quadraticCurveTo(30, 34, 8, 34);
        ctx.quadraticCurveTo(-16, 34, -40, 6);
        ctx.closePath();
        fillStroke(ctx, col, 4);
        break;
      }
    }
  }
}

function drawHeadwear(ctx: Ctx, c: Character, t: number) {
  const o = OUTFIT[c.outfitColor];
  const R = HEAD_R;
  switch (c.headwear) {
    case "roman-helmet": {
      // crest
      ctx.beginPath();
      ctx.moveTo(-46, -36);
      ctx.quadraticCurveTo(0, -120, 46, -36);
      ctx.quadraticCurveTo(0, -84, -46, -36);
      ctx.closePath();
      fillStroke(ctx, "#d63a2f", 5);
      ctx.beginPath();
      ctx.arc(0, -4, R + 4, Math.PI, 0);
      ctx.lineTo(R + 4, 6);
      ctx.lineTo(R - 10, 6);
      ctx.lineTo(R - 10, -12);
      ctx.lineTo(-R + 10, -12);
      ctx.lineTo(-R + 10, 30);
      ctx.lineTo(-R - 4, 30);
      ctx.closePath();
      fillStroke(ctx, GOLD.base, 6);
      break;
    }
    case "samurai-helmet": {
      ctx.beginPath();
      ctx.moveTo(-R - 26, 6);
      ctx.quadraticCurveTo(-R - 6, -20, -R, -18);
      ctx.arc(0, -10, R + 2, Math.PI, 0);
      ctx.quadraticCurveTo(R + 6, -20, R + 26, 6);
      ctx.lineTo(R + 4, -2);
      ctx.lineTo(-R - 4, -2);
      ctx.closePath();
      fillStroke(ctx, "#2d2a33", 6);
      // golden crescent horns
      ctx.beginPath();
      ctx.moveTo(-8, -50);
      ctx.quadraticCurveTo(-60, -80, -56, -128);
      ctx.quadraticCurveTo(-36, -84, 0, -66);
      ctx.quadraticCurveTo(36, -84, 56, -128);
      ctx.quadraticCurveTo(60, -80, 8, -50);
      ctx.closePath();
      fillStroke(ctx, GOLD.base, 5);
      circle(ctx, 0, -54, 9);
      fillStroke(ctx, o.base, 4);
      break;
    }
    case "pirate-hat": {
      ctx.beginPath();
      ctx.moveTo(-R - 34, -20);
      ctx.quadraticCurveTo(-30, -112, 0, -96);
      ctx.quadraticCurveTo(30, -112, R + 34, -20);
      ctx.quadraticCurveTo(0, -48, -R - 34, -20);
      ctx.closePath();
      fillStroke(ctx, "#1f1d1b", 6);
      circle(ctx, 0, -64, 11);
      ctx.fillStyle = PAPER;
      ctx.fill();
      line(ctx, { x: -10, y: -48 }, { x: 10, y: -44 }, 4, PAPER);
      break;
    }
    case "viking-helmet": {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * (R - 6), -24);
        ctx.quadraticCurveTo(s * (R + 40), -40, s * (R + 30), -104);
        ctx.quadraticCurveTo(s * (R + 14), -54, s * (R - 18), -46);
        ctx.closePath();
        fillStroke(ctx, "#f4ead2", 5);
      }
      ctx.beginPath();
      ctx.arc(0, -10, R + 2, Math.PI, 0);
      ctx.closePath();
      fillStroke(ctx, METAL.base, 6);
      ctx.beginPath();
      ctx.rect(-R - 2, -18, R * 2 + 4, 12);
      fillStroke(ctx, METAL.dark, 4);
      line(ctx, { x: 8, y: -10 }, { x: 8, y: 14 }, 8, METAL.dark);
      break;
    }
    case "knight-helmet": {
      ctx.beginPath();
      ctx.arc(0, 0, R + 6, Math.PI * 0.82, Math.PI * 2.18);
      ctx.lineTo(R - 4, 46);
      ctx.lineTo(R - 4, -26);
      ctx.lineTo(-R + 12, -26);
      ctx.lineTo(-R + 12, 46);
      ctx.closePath();
      fillStroke(ctx, METAL.base, 6);
      ctx.beginPath();
      ctx.moveTo(-4, -R - 4);
      ctx.quadraticCurveTo(-30, -R - 50 + Math.sin(t * 4) * 4, -60, -R - 30);
      ctx.quadraticCurveTo(-30, -R - 24, -4, -R - 4);
      ctx.closePath();
      fillStroke(ctx, o.base, 4);
      break;
    }
    case "crown": {
      ctx.beginPath();
      ctx.moveTo(-38, -36);
      ctx.lineTo(-44, -92);
      ctx.lineTo(-20, -64);
      ctx.lineTo(0, -102);
      ctx.lineTo(20, -64);
      ctx.lineTo(44, -92);
      ctx.lineTo(38, -36);
      ctx.closePath();
      fillStroke(ctx, GOLD.base, 5);
      for (const [x, col] of [
        [-22, "#d63a2f"],
        [0, "#2f6fd6"],
        [22, "#3f8f4a"],
      ] as const) {
        circle(ctx, x, -48, 6);
        fillStroke(ctx, col, 2);
      }
      break;
    }
    case "top-hat": {
      ctx.beginPath();
      ctx.rect(-34, -150, 68, 112);
      fillStroke(ctx, "#1f1d1b", 6);
      ctx.beginPath();
      ctx.rect(-34, -62, 68, 16);
      fillStroke(ctx, o.base === "#2f2c29" ? "#d63a2f" : o.base, 4);
      ctx.beginPath();
      ctx.ellipse(0, -38, R + 20, 10, 0, 0, Math.PI * 2);
      fillStroke(ctx, "#1f1d1b", 6);
      break;
    }
    case "cowboy-hat": {
      ctx.beginPath();
      ctx.moveTo(-34, -40);
      ctx.quadraticCurveTo(-36, -104, -12, -96);
      ctx.quadraticCurveTo(0, -84, 12, -96);
      ctx.quadraticCurveTo(36, -104, 34, -40);
      ctx.closePath();
      fillStroke(ctx, "#a8723f", 6);
      ctx.beginPath();
      ctx.moveTo(-R - 40, -54);
      ctx.quadraticCurveTo(0, -12, R + 40, -54);
      ctx.quadraticCurveTo(0, -28, -R - 40, -54);
      ctx.closePath();
      fillStroke(ctx, "#a8723f", 6);
      break;
    }
    case "wizard-hat": {
      ctx.beginPath();
      ctx.moveTo(-40, -36);
      ctx.quadraticCurveTo(-6, -120, 26 + Math.sin(t * 2) * 6, -186);
      ctx.quadraticCurveTo(24, -110, 42, -36);
      ctx.closePath();
      fillStroke(ctx, o.base, 6);
      ctx.beginPath();
      ctx.ellipse(0, -36, R + 22, 12, 0, 0, Math.PI * 2);
      fillStroke(ctx, o.dark, 6);
      ctx.fillStyle = GOLD.light;
      for (const [x, y] of [
        [-6, -76],
        [12, -118],
      ] as const) {
        circle(ctx, x, y, 6);
        ctx.fill();
      }
      break;
    }
    case "military-cap": {
      ctx.beginPath();
      ctx.moveTo(-R + 2, -30);
      ctx.quadraticCurveTo(-R - 8, -80, 0, -84);
      ctx.quadraticCurveTo(R + 14, -80, R + 2, -30);
      ctx.closePath();
      fillStroke(ctx, o.base === "#f3efe4" ? "#3f8f4a" : o.base, 6);
      ctx.beginPath();
      ctx.moveTo(-4, -32);
      ctx.quadraticCurveTo(40, -36, R + 30, -18);
      ctx.lineTo(-4, -22);
      ctx.closePath();
      fillStroke(ctx, "#1f1d1b", 4);
      circle(ctx, 8, -56, 9);
      fillStroke(ctx, GOLD.base, 3);
      break;
    }
    case "bicorne": {
      ctx.beginPath();
      ctx.moveTo(-R - 46, -30);
      ctx.quadraticCurveTo(0, -150, R + 46, -30);
      ctx.quadraticCurveTo(0, -60, -R - 46, -30);
      ctx.closePath();
      fillStroke(ctx, "#1f1d1b", 6);
      circle(ctx, 18, -66, 12);
      fillStroke(ctx, "#d63a2f", 3);
      circle(ctx, 18, -66, 5);
      ctx.fillStyle = "#2f6fd6";
      ctx.fill();
      break;
    }
    case "pharaoh-headdress": {
      ctx.beginPath();
      ctx.moveTo(-R - 4, 0);
      ctx.arc(0, -6, R + 6, Math.PI, 0);
      ctx.lineTo(R + 20, 90);
      ctx.lineTo(R - 6, 90);
      ctx.lineTo(R - 12, 0);
      ctx.lineTo(-R + 12, 0);
      ctx.lineTo(-R + 6, 90);
      ctx.lineTo(-R - 20, 90);
      ctx.closePath();
      fillStroke(ctx, GOLD.base, 6);
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "#2f4fa6";
      ctx.lineWidth = 9;
      for (let y = -60; y < 100; y += 22) {
        ctx.beginPath();
        ctx.moveTo(-R - 30, y);
        ctx.lineTo(R + 30, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.rect(-R + 2, -26, R * 2 - 4, 14);
      fillStroke(ctx, GOLD.light, 4);
      circle(ctx, 4, -40, 8);
      fillStroke(ctx, "#3f8f4a", 3);
      break;
    }
    case "laurel-wreath": {
      ctx.fillStyle = "#3f8f4a";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 7; i++) {
        for (const s of [-1, 1]) {
          const a = Math.PI + 0.2 + i * 0.19;
          const x = Math.cos(a) * (R + 2) * s;
          const y = Math.sin(a) * (R + 2) - 6;
          ctx.beginPath();
          ctx.ellipse(x, y, 11, 5, a * s + Math.PI / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    }
    case "beret": {
      ctx.beginPath();
      ctx.ellipse(-6, -40, R + 14, 22, -0.18, 0, Math.PI * 2);
      fillStroke(ctx, c.outfitColor === "blue" ? "#d63a2f" : o.base, 6);
      line(ctx, { x: -10, y: -64 }, { x: -6, y: -76 }, 6);
      break;
    }
    case "astronaut-helmet": {
      circle(ctx, 0, 4, R + 26);
      ctx.fillStyle = "rgba(180,220,255,0.22)";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 4, R + 14, Math.PI * 1.15, Math.PI * 1.45);
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 8;
      ctx.stroke();
      break;
    }
    case "wild-hair": {
      ctx.beginPath();
      const n = 11;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI * 0.85 + (i / n) * Math.PI * 1.3;
        const rr = R + (i % 2 ? 30 : 12) + Math.sin(t * 3 + i) * 3;
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr - 6;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.arc(0, -6, R - 10, Math.PI * 2.15, Math.PI * 0.85, true);
      ctx.closePath();
      fillStroke(ctx, "#ecebe6", 5);
      break;
    }
    case "topknot": {
      ctx.beginPath();
      ctx.arc(0, -2, R + 2, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(0, -30, -R - 1, -6);
      ctx.closePath();
      fillStroke(ctx, "#1f1d1b", 5);
      ctx.beginPath();
      ctx.ellipse(-4, -R - 16, 12, 20, 0.3, 0, Math.PI * 2);
      fillStroke(ctx, "#1f1d1b", 5);
      break;
    }
    case "headband": {
      ctx.beginPath();
      ctx.rect(-R - 1, -32, R * 2 + 2, 14);
      fillStroke(ctx, "#d63a2f", 4);
      const w = Math.sin(t * 6) * 8;
      polyline(ctx, [{ x: -R, y: -26 }, { x: -R - 34, y: -14 + w }], 8, "#d63a2f");
      polyline(ctx, [{ x: -R, y: -24 }, { x: -R - 28, y: 2 + w }], 8, "#d63a2f");
      break;
    }
    default:
      break;
  }
}

function drawEmotionFx(ctx: Ctx, emotion: Emotion, t: number) {
  ctx.save();
  ctx.translate(0, HEAD_Y);
  if (emotion === "shocked") {
    ctx.fillStyle = "#ff3b30";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.font = "900 72px 'Archivo Black', sans-serif";
    ctx.textAlign = "center";
    const j = Math.sin(t * 20) * 4;
    ctx.strokeText("!", 70, -66 + j);
    ctx.fillText("!", 70, -66 + j);
    // sweat drop
    ctx.beginPath();
    ctx.moveTo(-50, -30);
    ctx.quadraticCurveTo(-62, -6, -52, 2);
    ctx.quadraticCurveTo(-40, -6, -50, -30);
    ctx.fillStyle = "#8fd3ff";
    ctx.fill();
    ctx.stroke();
  } else if (emotion === "angry") {
    for (let i = 0; i < 2; i++) {
      const p = (t * 1.6 + i * 0.5) % 1;
      ctx.globalAlpha = 1 - p;
      circle(ctx, (i ? 52 : -46) + p * 10 * (i ? 1 : -1), -60 - p * 50, 10 + p * 12);
      ctx.fillStyle = "#f2f2f2";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // anger mark
    ctx.strokeStyle = "#d63a2f";
    ctx.lineWidth = 5;
    for (const [a, b, c2, d] of [
      [44, -48, 54, -38],
      [64, -48, 54, -38],
      [44, -28, 54, -38],
      [64, -28, 54, -38],
    ] as const) {
      line(ctx, { x: a, y: b }, { x: c2, y: d }, 5, "#d63a2f");
    }
  } else if (emotion === "sad") {
    const p = (t * 0.9) % 1;
    ctx.beginPath();
    ctx.ellipse(-8, 10 + p * 60, 5, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#6cc0ff";
    ctx.globalAlpha = 1 - p * 0.8;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (emotion === "happy") {
    ctx.fillStyle = "rgba(255,120,120,0.45)";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 30 + 6, 14, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpP = (a: P, b: P, k: number): P => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
const lerpArm = (a: ArmPose, b: ArmPose, k: number): ArmPose => ({
  elbow: lerpP(a.elbow, b.elbow, k),
  hand: lerpP(a.hand, b.hand, k),
  tilt: lerp(a.tilt, b.tilt, k),
});

/** Arm positions for this instant: blended from the previous pose, plus pose-specific motion. */
function animatedArms(o: CharacterDrawOptions): { r: ArmPose; l: ArmPose } {
  const to = POSE_ARMS[o.pose];
  const from = POSE_ARMS[o.prevPose ?? o.pose];
  const k = o.poseBlend ?? 1;
  const r = lerpArm(from.r, to.r, k);
  const l = lerpArm(from.l, to.l, k);
  const t = o.t + o.seed;
  const add = (a: ArmPose, dx: number, dy: number, dt = 0, elbowShare = 0.4) => {
    a.hand = { x: a.hand.x + dx, y: a.hand.y + dy };
    a.elbow = { x: a.elbow.x + dx * elbowShare, y: a.elbow.y + dy * elbowShare };
    a.tilt += dt;
  };
  const w = k; // pose motion fades in with the blend
  switch (o.pose) {
    case "cheer":
      add(r, Math.sin(t * 8) * 16 * w, Math.cos(t * 8) * 8 * w, Math.sin(t * 8) * 0.2 * w);
      add(l, -Math.sin(t * 8 + 1) * 16 * w, Math.cos(t * 8 + 1) * 8 * w, -Math.sin(t * 8 + 1) * 0.2 * w);
      break;
    case "fight": {
      const swingK = Math.pow(Math.max(0, Math.sin(t * 4.5)), 3);
      add(r, swingK * 46 * w, swingK * 40 * w, swingK * 0.9 * w, 0.5);
      add(l, Math.sin(t * 4.5 + 2) * 6 * w, 0);
      break;
    }
    case "point":
      add(r, Math.max(0, Math.sin(t * 6)) * 14 * w, Math.sin(t * 6) * 4 * w);
      break;
    case "think":
      add(r, 0, -Math.abs(Math.sin(t * 4)) * 8 * w, 0, 0.1);
      break;
    case "shrug": {
      const s = Math.abs(Math.sin(t * 3)) * 14 * w;
      add(r, 0, -s);
      add(l, 0, -s);
      break;
    }
    default:
      add(r, 0, Math.sin(t * 2.2) * 3);
      add(l, 0, Math.sin(t * 2.2 + 0.4) * 3);
  }
  // gesture while talking
  if (o.speaking) {
    const g = Math.sin(o.t * 9 + o.seed) * 7;
    add(r, 0, g);
    add(l, 0, -g * 0.5);
  }
  // arms swing opposite to the legs while walking
  const walk = o.walk ?? 0;
  if (walk > 0) {
    const ph = o.t * 11 + o.seed;
    const sw = Math.sin(ph) * 34 * walk;
    add(r, -sw, 0, -sw * 0.004);
    add(l, sw, 0, sw * 0.004);
  }
  return { r, l };
}

export function drawCharacter(ctx: Ctx, c: Character, o: CharacterDrawOptions) {
  const { r, l } = animatedArms(o);
  const hasRobe = c.bodywear === "royal-robe";
  const walk = o.walk ?? 0;
  const ph = o.t * 11 + o.seed;

  // body language: lean forward when angry/sad, back when shocked, breathe always
  const lean =
    (o.emotion === "angry" ? 0.08 : o.emotion === "sad" ? 0.06 : o.emotion === "shocked" ? -0.07 : 0) +
    walk * 0.08 +
    (o.pose === "fight" ? 0.05 : 0);
  const breathe = 1 + Math.sin(o.t * 2.2 + o.seed) * 0.014;
  const upper = () => {
    ctx.translate(0, HIP_Y);
    ctx.rotate(lean);
    ctx.scale(1, breathe);
    ctx.translate(0, -HIP_Y);
  };

  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(o.scale * o.facing, o.scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ground shadow (shrinks when the body bobs up)
  const bob = Math.abs(Math.sin(ph)) * 12 * walk;
  ctx.beginPath();
  ctx.ellipse(0, 4, 80 - bob * 1.5, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fill();
  ctx.translate(0, -bob);

  ctx.save();
  upper();
  drawCapeBack(ctx, c, o.t + walk * o.t);
  ctx.restore();

  // legs (stride while walking)
  const lift = (v: number) => -Math.max(0, v) * 30 * walk;
  const footL: P = { x: lerp(-40, Math.sin(ph) * 52, walk), y: lift(Math.cos(ph)) + bob };
  const footR: P = { x: lerp(40, -Math.sin(ph) * 52, walk), y: lift(-Math.cos(ph)) + bob };
  if (!hasRobe) {
    for (const [foot, side] of [
      [footL, -1],
      [footR, 1],
    ] as const) {
      const knee = lerpP({ x: side * 8, y: HIP_Y + 10 }, { x: foot.x * 0.5 + 16, y: (HIP_Y + foot.y) / 2 }, walk);
      polyline(ctx, [foot, knee, { x: 0, y: HIP_Y }]);
      line(ctx, foot, { x: foot.x + 18, y: foot.y }, 12);
    }
  } else {
    for (const [foot, side] of [
      [footL, -1],
      [footR, 1],
    ] as const) {
      const f = { x: lerp(side * 34, foot.x * 0.6, walk), y: foot.y };
      line(ctx, { x: side * 26, y: -24 }, f);
      line(ctx, f, { x: f.x + 18, y: f.y }, 12);
    }
  }

  ctx.save();
  upper();
  // torso
  line(ctx, { x: 0, y: NECK_Y }, { x: 0, y: HIP_Y });
  drawOutfit(ctx, c);

  // held item in the left (back) hand goes behind the arm
  const [rightItem, leftItem] = c.held;
  if (leftItem) drawItem(ctx, leftItem, l.hand, l.tilt, c, o.t);

  // arms
  const sleeve = c.bodywear && c.bodywear !== "cape" && c.bodywear !== "toga" ? 14 : LW;
  const sleeveCol =
    c.bodywear === "lab-coat" ? "#fbfbf7" : c.bodywear === "suit" ? "#2b2a2e" : c.bodywear === "armor" ? METAL.base : c.bodywear ? OUTFIT[c.outfitColor].base : INK;
  for (const arm of [l, r]) {
    if (sleeve > LW) {
      polyline(ctx, [{ x: 0, y: SHOULDER_Y }, arm.elbow], sleeve + 6);
      polyline(ctx, [{ x: 0, y: SHOULDER_Y }, arm.elbow], sleeve, sleeveCol);
      line(ctx, arm.elbow, arm.hand);
    } else {
      polyline(ctx, [{ x: 0, y: SHOULDER_Y }, arm.elbow, arm.hand]);
    }
    if (!(arm === r && rightItem === "hook")) {
      circle(ctx, arm.hand.x, arm.hand.y, 9);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }
  if (rightItem) drawItem(ctx, rightItem, r.hand, r.tilt, c, o.t);

  // head: nods while talking, tilts with mood
  ctx.save();
  ctx.translate(0, HEAD_Y);
  const nod = o.speaking ? Math.sin(o.t * 7 + o.seed) * 0.06 : Math.sin(o.t * 1.3 + o.seed) * 0.025;
  const tiltHead = (o.pose === "think" ? -0.12 : o.emotion === "sad" ? 0.12 : o.emotion === "shocked" ? -0.06 : 0) + nod;
  ctx.rotate(tiltHead);
  if (c.headwear === "pharaoh-headdress") drawHeadwear(ctx, c, o.t); // sits behind face sides
  circle(ctx, 0, 0, HEAD_R);
  ctx.fillStyle = o.emotion === "angry" ? "#ffd7c9" : PAPER;
  ctx.fill();
  ctx.lineWidth = LW;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawFace(ctx, o.emotion, o.mouthOpen, o.t, c);
  drawFacewear(ctx, c, o.t);
  if (c.headwear !== "pharaoh-headdress") drawHeadwear(ctx, c, o.t);
  ctx.restore();

  drawEmotionFx(ctx, o.emotion, o.t);
  ctx.restore();
  ctx.restore();
}

/** Height of the tallest point above the feet, in local units (for name tags). */
export const CHARACTER_TOP = HEAD_Y - HEAD_R - 60;
