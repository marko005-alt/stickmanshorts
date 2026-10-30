// Procedural scene objects (standing behind the cast) and the big "focus" icon
// that pops in above the characters. Local space: props stand on (0, 0) and
// grow upward (−y); icons are centred on (0, 0) and fit in a ~120px radius.
import { GOLD, HOT_RED, INK, METAL, NEON, PAPER } from "./palette";
import type { FocusIcon, SceneProp } from "./types";

type Ctx = CanvasRenderingContext2D;

const WOOD = "#9a6a3e";
const WOOD_DARK = "#6b4426";
const STONE = "#c9c3b6";
const STONE_DARK = "#a39d90";

function fs(ctx: Ctx, fill: string, w = 6) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.stroke();
}
function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, lw = 6) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  fs(ctx, fill, lw);
}
function circ(ctx: Ctx, x: number, y: number, r: number, fill: string, lw = 6) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  fs(ctx, fill, lw);
}
function poly(ctx: Ctx, pts: [number, number][], fill: string, lw = 6) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  fs(ctx, fill, lw);
}
function stroke(ctx: Ctx, pts: [number, number][], w = 6, color = INK) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function wheel(ctx: Ctx, x: number, y: number, r: number, spin = 0) {
  circ(ctx, x, y, r, WOOD);
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 4;
    stroke(ctx, [
      [x + Math.cos(a) * r, y + Math.sin(a) * r],
      [x - Math.cos(a) * r, y - Math.sin(a) * r],
    ], 4);
  }
  circ(ctx, x, y, r * 0.22, WOOD_DARK, 4);
}
function puff(ctx: Ctx, x: number, y: number, r: number, alpha: number, color = "235,232,225") {
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(${color},${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.7, y - r * 0.3, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x - r * 0.6, y - r * 0.2, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
}
function flame(ctx: Ctx, x: number, y: number, h: number, t: number, seed: number) {
  const f = 1 + Math.sin(t * 13 + seed) * 0.12 + Math.sin(t * 7.3 + seed * 2) * 0.08;
  const sway = Math.sin(t * 6 + seed) * h * 0.08;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.32, y);
  ctx.quadraticCurveTo(x - h * 0.4, y - h * 0.6 * f, x + sway, y - h * f);
  ctx.quadraticCurveTo(x + h * 0.4, y - h * 0.6 * f, x + h * 0.32, y);
  ctx.closePath();
  fs(ctx, "#ff8a2a", 5);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.16, y);
  ctx.quadraticCurveTo(x - h * 0.2, y - h * 0.35 * f, x + sway * 0.6, y - h * 0.6 * f);
  ctx.quadraticCurveTo(x + h * 0.2, y - h * 0.35 * f, x + h * 0.16, y);
  ctx.closePath();
  ctx.fillStyle = "#ffe066";
  ctx.fill();
}
function sparks(ctx: Ctx, x: number, y: number, t: number, n: number, rise: number, spread: number) {
  for (let i = 0; i < n; i++) {
    const p = (t * 0.9 + i / n) % 1;
    const sx = x + Math.sin(i * 12.9 + p * 4) * spread * p;
    ctx.fillStyle = `rgba(255,${180 + ((i * 30) % 70)},60,${1 - p})`;
    ctx.fillRect(sx - 3, y - p * rise - 3, 6, 6);
  }
}

/** Draw one scene object standing on (0,0). `t` drives its idle animation. */
export function drawSceneProp(ctx: Ctx, prop: SceneProp, t: number, seed = 0) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  switch (prop) {
    case "cannon": {
      const cycle = (t + seed) % 3.4;
      const recoil = cycle < 0.25 ? Math.sin((cycle / 0.25) * Math.PI) * 16 : 0;
      ctx.save();
      ctx.translate(-recoil, 0);
      ctx.save();
      ctx.translate(-10, -70);
      ctx.rotate(-0.32);
      poly(ctx, [[-90, -30], [120, -22], [120, 22], [-90, 34]], "#3b3a3f");
      rect(ctx, 112, -28, 20, 56, "#3b3a3f", 5);
      rect(ctx, -40, -34, 14, 68, GOLD.base, 4);
      ctx.restore();
      wheel(ctx, -20, -50, 50, -t * 0.2);
      ctx.restore();
      if (cycle < 1.4) {
        const p = cycle / 1.4;
        puff(ctx, 140 + p * 120, -150 - p * 90, 30 + p * 50, 0.9 * (1 - p));
        if (cycle < 0.12) circ(ctx, 140, -150, 34, NEON, 4);
      }
      break;
    }
    case "campfire": {
      const glow = ctx.createRadialGradient(0, -40, 10, 0, -40, 220);
      glow.addColorStop(0, "rgba(255,170,60,0.45)");
      glow.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-220, -260, 440, 300);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        circ(ctx, Math.cos(a) * 70, -6 + Math.sin(a) * 14, 16, STONE_DARK, 4);
      }
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(0.35);
      rect(ctx, -70, -12, 140, 24, WOOD, 5);
      ctx.restore();
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(-0.35);
      rect(ctx, -70, -12, 140, 24, WOOD_DARK, 5);
      ctx.restore();
      flame(ctx, -22, -24, 90, t, 1);
      flame(ctx, 24, -24, 110, t, 2.4);
      flame(ctx, 0, -24, 140, t, 4.1);
      sparks(ctx, 0, -120, t, 8, 160, 60);
      break;
    }
    case "treasure-chest": {
      rect(ctx, -90, -100, 180, 100, WOOD);
      ctx.beginPath();
      ctx.ellipse(0, -110, 70, 26, 0, 0, Math.PI * 2);
      fs(ctx, GOLD.base, 4);
      for (const [x, y] of [[-40, -128], [10, -136], [44, -122]] as const) circ(ctx, x, y, 16, GOLD.light, 4);
      ctx.save();
      ctx.translate(-90, -100);
      ctx.rotate(-0.5 - Math.sin(t * 2) * 0.04);
      poly(ctx, [[0, 0], [180, 0], [180, -50], [90, -74], [0, -50]], WOOD_DARK);
      ctx.restore();
      rect(ctx, -96, -64, 192, 18, GOLD.base, 4);
      rect(ctx, -14, -72, 28, 34, GOLD.dark, 4);
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.7 + i * 0.33) % 1;
        const s = Math.sin(p * Math.PI) * 14;
        const x = -50 + i * 50;
        const y = -150 - i * 10;
        stroke(ctx, [[x - s, y], [x + s, y]], 4, PAPER);
        stroke(ctx, [[x, y - s], [x, y + s]], 4, PAPER);
      }
      break;
    }
    case "throne": {
      poly(ctx, [[-70, -330], [70, -330], [80, -120], [-80, -120]], GOLD.base);
      poly(ctx, [[-50, -300], [50, -300], [56, -140], [-56, -140]], HOT_RED, 4);
      circ(ctx, 0, -350, 22, GOLD.light, 5);
      rect(ctx, -96, -140, 192, 46, GOLD.base);
      rect(ctx, -90, -96, 24, 96, GOLD.dark, 5);
      rect(ctx, 66, -96, 24, 96, GOLD.dark, 5);
      rect(ctx, -110, -170, 30, 60, GOLD.base, 5);
      rect(ctx, 80, -170, 30, 60, GOLD.base, 5);
      break;
    }
    case "tent": {
      const flap = Math.sin(t * 2.4 + seed) * 6;
      poly(ctx, [[-170, 0], [0, -250], [170, 0]], "#efe4c8");
      for (const x of [-60, 60]) stroke(ctx, [[0, -250], [x * 1.9, 0]], 4, "rgba(27,26,23,0.35)");
      poly(ctx, [[-40 - flap, 0], [0, -150], [40 + flap, 0]], "#3b2c22", 5);
      stroke(ctx, [[0, -250], [0, -310]], 6);
      const w = Math.sin(t * 5 + seed) * 8;
      poly(ctx, [[0, -310], [60, -296 + w], [0, -276]], HOT_RED, 4);
      break;
    }
    case "barrel": {
      ctx.beginPath();
      ctx.moveTo(-50, 0);
      ctx.quadraticCurveTo(-72, -70, -50, -140);
      ctx.lineTo(50, -140);
      ctx.quadraticCurveTo(72, -70, 50, 0);
      ctx.closePath();
      fs(ctx, WOOD);
      for (const y of [-28, -112]) stroke(ctx, [[-60, y], [60, y]], 8, "#4a4a50");
      ctx.beginPath();
      ctx.ellipse(0, -140, 50, 12, 0, 0, Math.PI * 2);
      fs(ctx, WOOD_DARK, 5);
      break;
    }
    case "anchor": {
      ctx.save();
      ctx.rotate(0.12);
      stroke(ctx, [[0, -40], [0, -260]], 16);
      stroke(ctx, [[0, -40], [0, -260]], 8, METAL.base);
      circ(ctx, 0, -280, 22, "rgba(0,0,0,0)", 8);
      stroke(ctx, [[-50, -220], [50, -220]], 14);
      ctx.beginPath();
      ctx.arc(0, -90, 80, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 16;
      ctx.stroke();
      ctx.strokeStyle = METAL.base;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "rocket": {
      const hover = Math.sin(t * 3) * 3;
      ctx.save();
      ctx.translate(0, hover);
      poly(ctx, [[-50, -40], [-90, 0], [-40, -10]], HOT_RED);
      poly(ctx, [[50, -40], [90, 0], [40, -10]], HOT_RED);
      ctx.beginPath();
      ctx.moveTo(-50, -10);
      ctx.lineTo(-50, -230);
      ctx.quadraticCurveTo(0, -360, 50, -230);
      ctx.lineTo(50, -10);
      ctx.closePath();
      fs(ctx, "#f3efe4");
      circ(ctx, 0, -200, 24, "#5eb8ff", 6);
      rect(ctx, -50, -70, 100, 18, HOT_RED, 4);
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.8 + i / 4) % 1;
        puff(ctx, (i % 2 ? 1 : -1) * p * 70, -6, 16 + p * 30, 0.7 * (1 - p));
      }
      break;
    }
    case "statue": {
      rect(ctx, -70, -90, 140, 90, STONE_DARK);
      rect(ctx, -84, -110, 168, 24, STONE);
      const g = "#b9b4a8";
      stroke(ctx, [[-30, -110], [0, -200], [30, -110]], 14);
      stroke(ctx, [[-30, -110], [0, -200], [30, -110]], 6, g);
      stroke(ctx, [[0, -200], [0, -290]], 14);
      stroke(ctx, [[0, -200], [0, -290]], 6, g);
      stroke(ctx, [[0, -280], [50, -320], [70, -380]], 14);
      stroke(ctx, [[0, -280], [50, -320], [70, -380]], 6, g);
      stroke(ctx, [[0, -280], [-50, -240]], 14);
      stroke(ctx, [[0, -280], [-50, -240]], 6, g);
      circ(ctx, 0, -325, 32, g);
      break;
    }
    case "column": {
      rect(ctx, -60, -24, 120, 24, STONE_DARK, 5);
      rect(ctx, -44, -360, 88, 336, STONE, 6);
      for (const x of [-22, 0, 22]) stroke(ctx, [[x, -350], [x, -34]], 3, "rgba(27,26,23,0.35)");
      rect(ctx, -66, -384, 132, 26, STONE_DARK, 5);
      circ(ctx, -56, -372, 14, STONE, 4);
      circ(ctx, 56, -372, 14, STONE, 4);
      break;
    }
    case "horse": {
      const bob = Math.sin(t * 2.2 + seed) * 6;
      const tail = Math.sin(t * 3.1 + seed) * 0.3;
      const coat = "#9b6a43";
      for (const x of [-80, -50, 60, 90]) stroke(ctx, [[x, -110], [x + 4, 0]], 14);
      ctx.save();
      ctx.translate(-120, -170);
      ctx.rotate(0.5 + tail);
      stroke(ctx, [[0, 0], [-10, 90]], 18, "#3a2618");
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(0, -150, 130, 56, 0, 0, Math.PI * 2);
      fs(ctx, coat);
      ctx.save();
      ctx.translate(100, -180);
      ctx.rotate(-0.6 + bob * 0.01);
      rect(ctx, -10, -120, 56, 130, coat);
      ctx.restore();
      ctx.save();
      ctx.translate(176, -300 + bob);
      ctx.rotate(0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, 66, 30, 0, 0, Math.PI * 2);
      fs(ctx, coat);
      circ(ctx, -18, -10, 5, INK, 0);
      poly(ctx, [[-44, -24], [-36, -56], [-24, -26]], coat, 4);
      ctx.restore();
      stroke(ctx, [[110, -250], [140, -320 + bob]], 14, "#3a2618");
      rect(ctx, -30, -214, 70, 22, HOT_RED, 4);
      break;
    }
    case "cart": {
      rect(ctx, -140, -150, 280, 70, WOOD);
      ctx.beginPath();
      ctx.ellipse(-10, -150, 130, 50, 0, Math.PI, 0);
      fs(ctx, "#e8c25a", 5);
      for (let i = -3; i <= 3; i++) stroke(ctx, [[i * 30, -150], [i * 30 + 10, -185]], 3, "#b8902f");
      stroke(ctx, [[140, -110], [240, -70]], 8);
      wheel(ctx, -80, -60, 58, t * 0.1);
      wheel(ctx, 90, -60, 58, t * 0.1);
      break;
    }
    case "chalkboard": {
      stroke(ctx, [[-120, 0], [-90, -300]], 10, WOOD_DARK);
      stroke(ctx, [[120, 0], [90, -300]], 10, WOOD_DARK);
      rect(ctx, -150, -320, 300, 200, "#2f4a3e", 10);
      ctx.fillStyle = "#f4f0e6";
      ctx.font = "700 46px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("E=mc²", 0, -250);
      const p = (t * 0.5) % 1;
      ctx.strokeStyle = "#f4f0e6";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 20 * p; i++) {
        const x = -110 + i * 11;
        const y = -170 + Math.sin(i * 1.3) * 10;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }
    case "bookshelf": {
      rect(ctx, -110, -340, 220, 340, WOOD);
      const cols = ["#d63a2f", "#2f6fd6", "#3f8f4a", "#e0a92b", "#7a4bb5", "#e8792b"];
      for (let row = 0; row < 3; row++) {
        const y = -320 + row * 106;
        rect(ctx, -96, y + 86, 192, 10, WOOD_DARK, 3);
        for (let i = 0; i < 7; i++) {
          const h = 60 + ((i * 17 + row * 11) % 24);
          rect(ctx, -92 + i * 26, y + 86 - h, 22, h, cols[(i + row) % cols.length] ?? HOT_RED, 3);
        }
      }
      break;
    }
    case "palm-tree": {
      const sway = Math.sin(t * 1.6 + seed) * 0.06;
      ctx.save();
      ctx.rotate(sway);
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(30, -200, 10, -420);
      ctx.lineTo(34, -420);
      ctx.quadraticCurveTo(54, -200, 18, 0);
      ctx.closePath();
      fs(ctx, "#a9773f");
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 2 + i) * 0.05;
        ctx.save();
        ctx.translate(22, -420);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(80, -40, 170, 20);
        ctx.quadraticCurveTo(80, 10, 0, 0);
        fs(ctx, "#3f9a4f", 5);
        ctx.restore();
      }
      circ(ctx, 10, -410, 14, WOOD_DARK, 4);
      circ(ctx, 34, -404, 14, WOOD_DARK, 4);
      ctx.restore();
      break;
    }
    case "cactus": {
      const c = "#4f9a52";
      const arm = (x: number, y: number, s: number) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + s * 60, y);
        ctx.lineTo(x + s * 60, y - 90);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 46;
        ctx.stroke();
        ctx.strokeStyle = c;
        ctx.lineWidth = 34;
        ctx.stroke();
      };
      arm(0, -150, -1);
      arm(0, -210, 1);
      stroke(ctx, [[0, 0], [0, -330]], 66);
      stroke(ctx, [[0, 0], [0, -330]], 54, c);
      stroke(ctx, [[0, -20], [0, -310]], 3, "rgba(27,26,23,0.35)");
      break;
    }
    case "anvil": {
      rect(ctx, -60, -100, 120, 100, WOOD_DARK);
      poly(ctx, [[-110, -170], [90, -170], [140, -150], [90, -130], [40, -130], [30, -100], [-50, -100], [-60, -130], [-100, -130]], "#4a4a50");
      const cycle = (t + seed) % 1.6;
      if (cycle < 0.5) sparks(ctx, 0, -180, cycle * 2, 10, 120, 110);
      rect(ctx, 20, -230 + (cycle < 0.15 ? 40 : 0), 60, 34, METAL.dark, 4);
      break;
    }
    case "globe": {
      stroke(ctx, [[0, 0], [0, -110]], 12, WOOD_DARK);
      rect(ctx, -60, -16, 120, 16, WOOD_DARK, 4);
      circ(ctx, 0, -200, 90, "#3a8fd6");
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -200, 86, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#4fb36a";
      const off = ((t * 40) % 360) - 180;
      for (const [x, y, rx, ry] of [[-40, -230, 40, 24], [30, -180, 30, 40], [110, -220, 34, 20], [-140, -170, 30, 30]] as const) {
        for (const k of [0, 360]) {
          ctx.beginPath();
          ctx.ellipse(x + off + k - 180, y, rx, ry, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, -200, 104, Math.PI * 0.6, Math.PI * 2.4);
      ctx.strokeStyle = GOLD.dark;
      ctx.lineWidth = 8;
      ctx.stroke();
      break;
    }
    case "banner": {
      stroke(ctx, [[0, 0], [0, -400]], 10, WOOD_DARK);
      circ(ctx, 0, -406, 10, GOLD.base, 4);
      ctx.beginPath();
      ctx.moveTo(0, -390);
      for (let x = 0; x <= 150; x += 10) ctx.lineTo(x, -390 + Math.sin(x / 30 - t * 5 + seed) * 10);
      for (let x = 150; x >= 0; x -= 10) ctx.lineTo(x, -270 + Math.sin(x / 30 - t * 5 + seed) * 10);
      ctx.closePath();
      fs(ctx, seed % 2 ? "#2f6fd6" : HOT_RED, 5);
      circ(ctx, 70, -330 + Math.sin(70 / 30 - t * 5 + seed) * 10, 22, GOLD.base, 4);
      break;
    }
    case "crates": {
      const crate = (x: number, y: number, s: number) => {
        rect(ctx, x - s / 2, y - s, s, s, "#c08a50");
        stroke(ctx, [[x - s / 2, y - s], [x + s / 2, y]], 5, WOOD_DARK);
        stroke(ctx, [[x + s / 2, y - s], [x - s / 2, y]], 5, WOOD_DARK);
      };
      crate(-70, 0, 130);
      crate(70, 0, 120);
      crate(-10, -130, 110);
      break;
    }
    case "table": {
      rect(ctx, -170, -150, 340, 26, WOOD, 6);
      stroke(ctx, [[-140, -124], [-150, 0]], 14, WOOD_DARK);
      stroke(ctx, [[140, -124], [150, 0]], 14, WOOD_DARK);
      ctx.save();
      ctx.translate(-50, -158);
      ctx.rotate(-0.08);
      rect(ctx, -60, -14, 120, 14, "#f3e6c4", 4);
      ctx.restore();
      rect(ctx, 60, -230, 26, 76, PAPER, 4);
      flame(ctx, 73, -232, 40, t, 3);
      break;
    }
    case "telescope-stand": {
      stroke(ctx, [[0, -150], [-80, 0]], 8, WOOD_DARK);
      stroke(ctx, [[0, -150], [80, 0]], 8, WOOD_DARK);
      stroke(ctx, [[0, -150], [0, 0]], 8, WOOD_DARK);
      ctx.save();
      ctx.translate(0, -170);
      ctx.rotate(-0.6 + Math.sin(t * 0.8) * 0.06);
      rect(ctx, -90, -20, 120, 40, GOLD.base);
      rect(ctx, 30, -26, 90, 52, GOLD.dark);
      ctx.restore();
      break;
    }
  }
  ctx.restore();
}

/** Height of each prop in local units, used to keep tall ones behind the title. */
export const PROP_HEIGHT: Partial<Record<SceneProp, number>> = {
  "palm-tree": 470,
  banner: 410,
  column: 390,
  statue: 380,
  throne: 380,
  bookshelf: 340,
  cactus: 330,
  chalkboard: 320,
  rocket: 330,
  horse: 340,
};

// ───────────────────────── focus icons ─────────────────────────

function star(ctx: Ctx, r1: number, r2: number, n: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = rot + (i / (n * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function sword(ctx: Ctx, angle: number) {
  ctx.save();
  ctx.rotate(angle);
  poly(ctx, [[-8, 40], [-8, -110], [0, -130], [8, -110], [8, 40]], METAL.light, 5);
  rect(ctx, -34, 34, 68, 14, GOLD.base, 5);
  stroke(ctx, [[0, 50], [0, 92]], 14, WOOD_DARK);
  ctx.restore();
}

function drawIcon(ctx: Ctx, icon: FocusIcon, t: number) {
  switch (icon) {
    case "apple": {
      circ(ctx, -26, 10, 66, "#e2362d");
      circ(ctx, 26, 10, 66, "#e2362d");
      ctx.beginPath();
      ctx.ellipse(0, 12, 70, 60, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e2362d";
      ctx.fill();
      stroke(ctx, [[0, -46], [10, -90]], 9, WOOD_DARK);
      ctx.beginPath();
      ctx.ellipse(40, -74, 34, 16, -0.5, 0, Math.PI * 2);
      fs(ctx, "#4fb36a", 5);
      ctx.beginPath();
      ctx.ellipse(-36, -14, 14, 24, 0.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fill();
      break;
    }
    case "coins": {
      for (const [x, n] of [[-50, 4], [30, 6], [90, 3]] as const) {
        for (let i = 0; i < n; i++) {
          ctx.beginPath();
          ctx.ellipse(x, 70 - i * 22, 46, 16, 0, 0, Math.PI * 2);
          fs(ctx, i % 2 ? GOLD.base : GOLD.light, 5);
        }
      }
      const spin = Math.abs(Math.cos(t * 4));
      ctx.beginPath();
      ctx.ellipse(-30, -70, 50 * spin + 4, 50, 0, 0, Math.PI * 2);
      fs(ctx, GOLD.light, 6);
      break;
    }
    case "crown": {
      poly(ctx, [[-100, 60], [-110, -50], [-55, 0], [0, -80], [55, 0], [110, -50], [100, 60]], GOLD.base, 7);
      rect(ctx, -100, 40, 200, 30, GOLD.dark, 6);
      for (const [x, y, c] of [[-110, -50, HOT_RED], [0, -80, "#2f6fd6"], [110, -50, HOT_RED]] as const) circ(ctx, x, y, 14, c, 5);
      circ(ctx, 0, 10, 16, "#3fbf6a", 5);
      break;
    }
    case "map": {
      poly(ctx, [[-120, -80], [-40, -100], [40, -80], [120, -100], [120, 90], [40, 110], [-40, 90], [-120, 110]], "#f2dfae", 7);
      stroke(ctx, [[-40, -100], [-40, 90]], 3, "rgba(27,26,23,0.3)");
      stroke(ctx, [[40, -80], [40, 110]], 3, "rgba(27,26,23,0.3)");
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -t * 30;
      stroke(ctx, [[-90, 60], [-50, 0], [10, 30], [60, -30]], 6, HOT_RED);
      ctx.setLineDash([]);
      stroke(ctx, [[54, -60], [90, -24]], 10, HOT_RED);
      stroke(ctx, [[90, -60], [54, -24]], 10, HOT_RED);
      break;
    }
    case "letter": {
      rect(ctx, -120, -76, 240, 152, PAPER, 7);
      stroke(ctx, [[-120, -76], [0, 14], [120, -76]], 6);
      circ(ctx, 0, 14, 28 + Math.sin(t * 6) * 2, HOT_RED, 6);
      break;
    }
    case "bomb": {
      circ(ctx, -10, 20, 86, "#2f2c29", 7);
      rect(ctx, -22, -82, 44, 30, "#55504a", 6);
      ctx.beginPath();
      ctx.moveTo(0, -84);
      ctx.quadraticCurveTo(30, -130, 70, -110);
      ctx.strokeStyle = WOOD_DARK;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.save();
      ctx.translate(72, -112);
      ctx.rotate(t * 8);
      star(ctx, 30 + Math.sin(t * 30) * 6, 12, 6);
      fs(ctx, NEON, 4);
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(-44, -14, 16, 26, 0.6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fill();
      break;
    }
    case "lightbulb": {
      const glow = 0.5 + 0.5 * Math.sin(t * 5);
      ctx.save();
      ctx.rotate(t * 0.6);
      for (let i = 0; i < 10; i++) {
        ctx.rotate(Math.PI / 5);
        stroke(ctx, [[0, -110 - glow * 8], [0, -132 - glow * 12]], 8, NEON);
      }
      ctx.restore();
      circ(ctx, 0, -20, 74, `rgb(255,${226 + glow * 20},90)`, 7);
      rect(ctx, -34, 50, 68, 46, METAL.base, 6);
      stroke(ctx, [[-34, 66], [34, 66]], 4);
      stroke(ctx, [[-34, 82], [34, 82]], 4);
      stroke(ctx, [[-20, -10], [0, 16], [20, -10]], 5, "#c98a12");
      break;
    }
    case "atom": {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 120, 40, 0, 0, Math.PI * 2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.stroke();
        const a = t * 3 + i * 2;
        circ(ctx, Math.cos(a) * 120, Math.sin(a) * 40, 13, "#5eb8ff", 4);
        ctx.restore();
      }
      circ(ctx, 0, 0, 28, HOT_RED, 6);
      break;
    }
    case "clock": {
      circ(ctx, 0, 0, 110, PAPER, 8);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        stroke(ctx, [[Math.cos(a) * 86, Math.sin(a) * 86], [Math.cos(a) * 98, Math.sin(a) * 98]], 6);
      }
      const m = t * 4;
      stroke(ctx, [[0, 0], [Math.sin(m) * 80, -Math.cos(m) * 80]], 8);
      stroke(ctx, [[0, 0], [Math.sin(m / 12) * 50, -Math.cos(m / 12) * 50]], 11);
      circ(ctx, 0, 0, 10, HOT_RED, 4);
      break;
    }
    case "skull": {
      ctx.beginPath();
      ctx.arc(0, -16, 90, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(44, 80);
      ctx.lineTo(-44, 80);
      ctx.closePath();
      fs(ctx, PAPER, 7);
      circ(ctx, -34, -6, 24, INK, 0);
      circ(ctx, 34, -6, 24, INK, 0);
      poly(ctx, [[0, 24], [-12, 46], [12, 46]], INK, 2);
      for (const x of [-24, 0, 24]) stroke(ctx, [[x, 64], [x, 82]], 5);
      break;
    }
    case "heart": {
      const b = 1 + Math.max(0, Math.sin(t * 7)) * 0.1;
      ctx.save();
      ctx.scale(b, b);
      ctx.beginPath();
      ctx.moveTo(0, 96);
      ctx.bezierCurveTo(-150, 0, -90, -120, 0, -50);
      ctx.bezierCurveTo(90, -120, 150, 0, 0, 96);
      fs(ctx, HOT_RED, 7);
      ctx.beginPath();
      ctx.ellipse(-50, -34, 16, 24, 0.6, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fill();
      ctx.restore();
      break;
    }
    case "money-bag": {
      ctx.beginPath();
      ctx.moveTo(-30, -60);
      ctx.bezierCurveTo(-140, 0, -120, 100, 0, 100);
      ctx.bezierCurveTo(120, 100, 140, 0, 30, -60);
      ctx.closePath();
      fs(ctx, "#c8a165", 7);
      poly(ctx, [[-30, -60], [-50, -100], [0, -84], [50, -100], [30, -60]], "#c8a165", 6);
      stroke(ctx, [[-36, -62], [36, -62]], 10, WOOD_DARK);
      ctx.fillStyle = "#2f6b3a";
      ctx.font = "400 100px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, 26);
      break;
    }
    case "planet": {
      ctx.beginPath();
      ctx.ellipse(0, 0, 140, 34, -0.3, Math.PI, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = GOLD.light;
      ctx.lineWidth = 6;
      ctx.stroke();
      circ(ctx, 0, 0, 76, "#e8792b", 7);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.clip();
      for (const y of [-30, 10, 44]) stroke(ctx, [[-80, y], [80, y + 10]], 12, "rgba(255,220,160,0.6)");
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(0, 0, 140, 34, -0.3, 0, Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = GOLD.light;
      ctx.lineWidth = 6;
      ctx.stroke();
      break;
    }
    case "gear": {
      ctx.save();
      ctx.rotate(t * 1.5);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a0 = (i / 10) * Math.PI * 2;
        const a1 = a0 + Math.PI / 10;
        ctx.lineTo(Math.cos(a0) * 82, Math.sin(a0) * 82);
        ctx.lineTo(Math.cos(a0 + 0.06) * 112, Math.sin(a0 + 0.06) * 112);
        ctx.lineTo(Math.cos(a1 - 0.06) * 112, Math.sin(a1 - 0.06) * 112);
        ctx.lineTo(Math.cos(a1) * 82, Math.sin(a1) * 82);
      }
      ctx.closePath();
      fs(ctx, METAL.base, 7);
      circ(ctx, 0, 0, 32, PAPER, 6);
      ctx.restore();
      break;
    }
    case "trophy": {
      ctx.beginPath();
      ctx.moveTo(-80, -90);
      ctx.lineTo(80, -90);
      ctx.quadraticCurveTo(80, 20, 0, 30);
      ctx.quadraticCurveTo(-80, 20, -80, -90);
      fs(ctx, GOLD.base, 7);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * 86, -50, 30, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9;
        ctx.stroke();
      }
      rect(ctx, -14, 28, 28, 40, GOLD.dark, 6);
      rect(ctx, -60, 66, 120, 30, WOOD_DARK, 6);
      ctx.fillStyle = PAPER;
      star(ctx, 26, 11, 5, -Math.PI / 2);
      ctx.save();
      ctx.translate(0, -40);
      star(ctx, 26, 11, 5, -Math.PI / 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case "question": {
      ctx.fillStyle = HOT_RED;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.lineJoin = "round";
      ctx.font = "400 230px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.rotate(Math.sin(t * 3) * 0.1);
      ctx.strokeText("?", 0, 10);
      ctx.fillText("?", 0, 10);
      break;
    }
    case "explosion": {
      const p = 1 + Math.sin(t * 14) * 0.06;
      ctx.save();
      ctx.scale(p, p);
      star(ctx, 130, 70, 12, t * 0.5);
      fs(ctx, HOT_RED, 7);
      star(ctx, 90, 48, 10, -t * 0.7);
      fs(ctx, "#ff9a2a", 6);
      star(ctx, 54, 30, 8, t);
      fs(ctx, NEON, 5);
      ctx.restore();
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.font = "400 54px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeText("BOOM!", 0, 4);
      ctx.fillText("BOOM!", 0, 4);
      break;
    }
    case "potion": {
      rect(ctx, -22, -110, 44, 50, "#cfe8f0", 6);
      rect(ctx, -30, -126, 60, 20, WOOD, 5);
      circ(ctx, 0, 20, 90, "#cfe8f0", 7);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 20, 84, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#4fdc6c";
      ctx.beginPath();
      ctx.moveTo(-100, 10);
      for (let x = -100; x <= 100; x += 10) ctx.lineTo(x, 10 + Math.sin(x / 20 + t * 4) * 6);
      ctx.lineTo(100, 120);
      ctx.lineTo(-100, 120);
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.8 + i / 4) % 1;
        ctx.globalAlpha = 1 - q;
        circ(ctx, Math.sin(i * 3 + q * 5) * 30, 60 - q * 210, 8 + q * 8, "#4fdc6c", 3);
        ctx.globalAlpha = 1;
      }
      break;
    }
    case "flag": {
      stroke(ctx, [[-90, 110], [-90, -120]], 10, WOOD_DARK);
      ctx.beginPath();
      ctx.moveTo(-90, -110);
      for (let x = 0; x <= 190; x += 10) ctx.lineTo(-90 + x, -110 + Math.sin(x / 34 - t * 5) * 12);
      for (let x = 190; x >= 0; x -= 10) ctx.lineTo(-90 + x, 10 + Math.sin(x / 34 - t * 5) * 12);
      ctx.closePath();
      fs(ctx, HOT_RED, 6);
      ctx.save();
      ctx.translate(10, -50 + Math.sin(100 / 34 - t * 5) * 12);
      star(ctx, 34, 14, 5, -Math.PI / 2);
      fs(ctx, NEON, 4);
      ctx.restore();
      break;
    }
    case "crossed-swords": {
      const clash = Math.max(0, Math.sin(t * 6)) * 0.08;
      sword(ctx, -0.7 - clash);
      sword(ctx, 0.7 + clash);
      if (clash > 0.06) {
        ctx.save();
        ctx.translate(0, -60);
        star(ctx, 30, 12, 6, t * 4);
        fs(ctx, NEON, 4);
        ctx.restore();
      }
      break;
    }
  }
}

/**
 * Focus icon inside a round paper badge with a spinning neon sunburst.
 * `appear` 0..1 drives the pop-in (0 = hidden).
 */
export function drawFocusIcon(ctx: Ctx, icon: FocusIcon, x: number, y: number, t: number, appear: number) {
  if (appear <= 0) return;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.4) * 10);
  ctx.scale(appear, appear);
  ctx.rotate((1 - appear) * -0.8 + Math.sin(t * 1.7) * 0.05);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // sunburst rays
  ctx.save();
  ctx.rotate(t * 0.5);
  ctx.fillStyle = NEON;
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(-16, -150);
    ctx.lineTo(0, -205);
    ctx.lineTo(16, -150);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // badge
  ctx.beginPath();
  ctx.arc(10, 12, 158, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 158, 0, Math.PI * 2);
  fs(ctx, PAPER, 9);
  drawIcon(ctx, icon, t);
  ctx.restore();
}
