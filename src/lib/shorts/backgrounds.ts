// Flat, OverSimplified-style backdrops drawn procedurally per setting, plus
// time-of-day grading and weather layers.
import { INK } from "./palette";
import type { Setting, TimeOfDay, Weather } from "./types";

type Ctx = CanvasRenderingContext2D;

export const W = 1080;
export const H = 1920;
export const HORIZON = 1150;
export const GROUND = 1480;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sky(ctx: Ctx, top: string, bottom: string, to = HORIZON) {
  const g = ctx.createLinearGradient(0, 0, 0, to);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, to + 2);
}

function ground(ctx: Ctx, color: string, edge?: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  if (edge) {
    ctx.fillStyle = edge;
    ctx.fillRect(0, HORIZON, W, 14);
  }
}

function clouds(ctx: Ctx, t: number, color = "rgba(255,255,255,0.9)", seed = 3) {
  const r = rng(seed);
  for (let i = 0; i < 4; i++) {
    const baseX = r() * W;
    const y = 180 + r() * 560;
    const s = 0.7 + r() * 0.8;
    const x = ((baseX + t * (12 + i * 6)) % (W + 400)) - 200;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 90 * s, 34 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 60 * s, y - 20 * s, 60 * s, 36 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 60 * s, y - 6 * s, 50 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sun(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function outlinedPoly(ctx: Ctx, pts: [number, number][], fill: string, lw = 6) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, lw = 6) {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function hills(ctx: Ctx, color: string, y: number, amp: number, phase: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON + 2);
  for (let x = 0; x <= W; x += 20) {
    ctx.lineTo(x, y - Math.sin(x / 180 + phase) * amp - Math.sin(x / 70 + phase * 2) * amp * 0.25);
  }
  ctx.lineTo(W, HORIZON + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx: Ctx, x: number, base: number, h: number, fill: string) {
  outlinedPoly(
    ctx,
    [
      [x, base - h],
      [x + h * 0.32, base - h * 0.15],
      [x - h * 0.32, base - h * 0.15],
    ],
    fill,
    5,
  );
  rect(ctx, x - 8, base - h * 0.15, 16, h * 0.15, "#6b4426", 4);
}

function house(ctx: Ctx, x: number, base: number, w: number, wall: string, roof: string) {
  const h = w * 0.7;
  rect(ctx, x, base - h, w, h, wall, 5);
  outlinedPoly(
    ctx,
    [
      [x - 16, base - h],
      [x + w / 2, base - h - w * 0.5],
      [x + w + 16, base - h],
    ],
    roof,
    5,
  );
  rect(ctx, x + w * 0.38, base - h * 0.5, w * 0.24, h * 0.5, "#6b4426", 4);
}

export function drawBackground(ctx: Ctx, setting: Setting, t: number) {
  switch (setting) {
    case "battlefield": {
      sky(ctx, "#d98a4e", "#e9c08d");
      sun(ctx, 760, 520, 120, "#f6e0b0");
      for (let i = 0; i < 5; i++) {
        const x = 120 + i * 220;
        const p = (t * 0.15 + i * 0.3) % 1;
        ctx.fillStyle = `rgba(90,80,70,${0.35 - p * 0.25})`;
        ctx.beginPath();
        ctx.ellipse(x + p * 40, HORIZON - 120 - p * 380, 70 + p * 90, 60 + p * 70, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      hills(ctx, "#7c6e4d", HORIZON - 30, 30, 1);
      ground(ctx, "#8e7c52", "#6f603f");
      for (const [x, col] of [
        [140, "#d63a2f"],
        [930, "#2f6fd6"],
      ] as const) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x, HORIZON + 40);
        ctx.lineTo(x, HORIZON - 220);
        ctx.stroke();
        const w = Math.sin(t * 4 + x) * 10;
        outlinedPoly(
          ctx,
          [
            [x, HORIZON - 220],
            [x + 110, HORIZON - 200 + w],
            [x, HORIZON - 150],
          ],
          col,
          5,
        );
      }
      break;
    }
    case "desert": {
      sky(ctx, "#7cc6ee", "#f6dca0");
      sun(ctx, 820, 360, 110, "#fff2b0");
      outlinedPoly(ctx, [[180, HORIZON], [430, HORIZON - 330], [680, HORIZON]], "#e2b765");
      outlinedPoly(ctx, [[600, HORIZON], [800, HORIZON - 240], [1000, HORIZON]], "#d9a955");
      hills(ctx, "#ecc77f", HORIZON + 10, 22, 2);
      ground(ctx, "#f0cf8a");
      break;
    }
    case "ocean": {
      sky(ctx, "#5bb8f0", "#bfe6fb");
      clouds(ctx, t);
      ctx.fillStyle = "#2f7fc6";
      ctx.fillRect(0, HORIZON - 160, W, 200);
      // distant ship
      const sx = 760 + Math.sin(t * 0.6) * 20;
      outlinedPoly(ctx, [[sx - 90, HORIZON - 170], [sx + 90, HORIZON - 170], [sx + 60, HORIZON - 130], [sx - 60, HORIZON - 130]], "#6b4426", 4);
      outlinedPoly(ctx, [[sx - 4, HORIZON - 300], [sx + 70, HORIZON - 190], [sx - 4, HORIZON - 190]], "#fbf6e8", 4);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 6;
      for (let row = 0; row < 3; row++) {
        ctx.beginPath();
        for (let x = -40; x <= W + 40; x += 20) {
          const y = HORIZON - 120 + row * 50 + Math.sin(x / 50 + t * 2 + row) * 8;
          if (x === -40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // ship deck
      ctx.fillStyle = "#9a6a3e";
      ctx.fillRect(0, HORIZON + 40, W, H);
      ctx.strokeStyle = "#6b4426";
      ctx.lineWidth = 5;
      for (let y = HORIZON + 90; y < H; y += 70) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      rect(ctx, 0, HORIZON - 10, W, 50, "#7a4f2c", 6);
      break;
    }
    case "mountains": {
      sky(ctx, "#8fd0f5", "#e4f4fb");
      clouds(ctx, t, "rgba(255,255,255,0.85)", 9);
      outlinedPoly(ctx, [[-60, HORIZON], [260, HORIZON - 520], [560, HORIZON]], "#7d8ba0");
      outlinedPoly(ctx, [[180, HORIZON - 380], [260, HORIZON - 520], [340, HORIZON - 380], [300, HORIZON - 400], [260, HORIZON - 370], [220, HORIZON - 400]], "#ffffff", 4);
      outlinedPoly(ctx, [[420, HORIZON], [760, HORIZON - 620], [1140, HORIZON]], "#6c7a90");
      outlinedPoly(ctx, [[660, HORIZON - 440], [760, HORIZON - 620], [860, HORIZON - 440], [810, HORIZON - 470], [760, HORIZON - 430], [710, HORIZON - 470]], "#ffffff", 4);
      hills(ctx, "#6aa75a", HORIZON + 6, 30, 0.4);
      ground(ctx, "#7db866");
      break;
    }
    case "city": {
      sky(ctx, "#ff9e7a", "#ffd6a0");
      sun(ctx, 540, HORIZON - 220, 160, "#ffe9b0");
      const r = rng(21);
      let x = -20;
      while (x < W) {
        const w = 110 + r() * 90;
        const h = 280 + r() * 420;
        rect(ctx, x, HORIZON - h, w, h, r() > 0.5 ? "#4a4f6a" : "#5b5470", 5);
        ctx.fillStyle = "#ffd76a";
        for (let wy = HORIZON - h + 30; wy < HORIZON - 40; wy += 60) {
          for (let wx = x + 18; wx < x + w - 30; wx += 40) {
            if (r() > 0.45) ctx.fillRect(wx, wy, 18, 26);
          }
        }
        x += w + 6;
      }
      ground(ctx, "#6f7178", "#55575d");
      ctx.fillStyle = "#f4f0e6";
      for (let i = 0; i < 6; i++) ctx.fillRect(40 + i * 190, HORIZON + 180, 100, 14);
      break;
    }
    case "castle": {
      sky(ctx, "#6fc0ef", "#d5eefb");
      clouds(ctx, t, "rgba(255,255,255,0.9)", 5);
      hills(ctx, "#79b267", HORIZON - 40, 40, 2.2);
      const cx = 540;
      rect(ctx, cx - 260, HORIZON - 380, 520, 380, "#b8b2a6");
      for (let i = 0; i < 8; i++) rect(ctx, cx - 260 + i * 68, HORIZON - 420, 40, 40, "#b8b2a6", 5);
      for (const s of [-1, 1]) {
        rect(ctx, cx + s * 300 - 70, HORIZON - 560, 140, 560, "#a9a397");
        outlinedPoly(ctx, [[cx + s * 300 - 90, HORIZON - 560], [cx + s * 300, HORIZON - 720], [cx + s * 300 + 90, HORIZON - 560]], "#d63a2f");
      }
      ctx.beginPath();
      ctx.moveTo(cx - 70, HORIZON);
      ctx.lineTo(cx - 70, HORIZON - 140);
      ctx.arc(cx, HORIZON - 140, 70, Math.PI, 0);
      ctx.lineTo(cx + 70, HORIZON);
      ctx.fillStyle = "#4a3426";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke();
      ground(ctx, "#7db866");
      break;
    }
    case "lab": {
      ctx.fillStyle = "#cfe3df";
      ctx.fillRect(0, 0, W, HORIZON);
      rect(ctx, 150, 280, 780, 460, "#2f4a3e", 10);
      ctx.fillStyle = "#f4f0e6";
      ctx.font = "700 110px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("E = mc²", 540, 470);
      ctx.font = "700 54px 'Archivo Black', sans-serif";
      ctx.fillText("∑ ∫ √π  ?!", 540, 620);
      rect(ctx, 60, 860, 960, 24, "#8a5a36", 5);
      const flasks = ["#4fdc6c", "#ff5ea8", "#5eb8ff", "#ffd23f"];
      flasks.forEach((col, i) => {
        const x = 150 + i * 240;
        ctx.beginPath();
        ctx.moveTo(x - 14, 760);
        ctx.lineTo(x - 14, 800);
        ctx.lineTo(x - 50, 860);
        ctx.lineTo(x + 50, 860);
        ctx.lineTo(x + 14, 800);
        ctx.lineTo(x + 14, 760);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.stroke();
        const p = (t * 0.8 + i * 0.27) % 1;
        ctx.globalAlpha = 1 - p;
        ctx.beginPath();
        ctx.arc(x, 740 - p * 120, 8 + p * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      ground(ctx, "#e8e2d2", "#bdb5a2");
      ctx.strokeStyle = "rgba(0,0,0,0.08)";
      ctx.lineWidth = 4;
      for (let x = -400; x < W; x += 140) {
        ctx.beginPath();
        ctx.moveTo(x, HORIZON);
        ctx.lineTo(x + 400, H);
        ctx.stroke();
      }
      break;
    }
    case "temple": {
      sky(ctx, "#ffb38a", "#ffe3c2");
      sun(ctx, 540, 520, 200, "#ff6b4a");
      hills(ctx, "#b06a6a", HORIZON - 60, 50, 1.4);
      // torii gate
      const tc = "#d63a2f";
      rect(ctx, 250, HORIZON - 560, 40, 560, tc);
      rect(ctx, 790, HORIZON - 560, 40, 560, tc);
      outlinedPoly(ctx, [[160, HORIZON - 600], [920, HORIZON - 600], [960, HORIZON - 650], [120, HORIZON - 650]], "#2b2a2e");
      rect(ctx, 200, HORIZON - 520, 680, 34, tc);
      // blossoms
      const r = rng(7);
      for (let i = 0; i < 18; i++) {
        const bx = (r() * W + t * 30 * (0.5 + r())) % W;
        const by = (r() * HORIZON + t * 60 * (0.5 + r())) % HORIZON;
        ctx.fillStyle = "#ffc1d6";
        ctx.beginPath();
        ctx.ellipse(bx, by, 10, 6, t + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ground(ctx, "#c9b9a0", "#a8987f");
      break;
    }
    case "forest": {
      sky(ctx, "#9bd6ee", "#e3f4ec");
      for (let i = 0; i < 9; i++) pine(ctx, 40 + i * 130, HORIZON + 10, 360 + ((i * 53) % 140), "#4f8f5a");
      for (let i = 0; i < 6; i++) pine(ctx, 100 + i * 190, HORIZON + 40, 300, "#3b7346");
      ground(ctx, "#5b9a4f", "#467d3d");
      break;
    }
    case "space": {
      ctx.fillStyle = "#14122b";
      ctx.fillRect(0, 0, W, H);
      const r = rng(42);
      for (let i = 0; i < 90; i++) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.fillStyle = `rgba(255,255,255,${0.4 + tw * 0.6})`;
        ctx.fillRect(r() * W, r() * HORIZON, 4, 4);
      }
      ctx.beginPath();
      ctx.arc(800, 420, 150, 0, Math.PI * 2);
      ctx.fillStyle = "#3a8fd6";
      ctx.fill();
      ctx.fillStyle = "#4fb36a";
      ctx.beginPath();
      ctx.ellipse(760, 380, 60, 40, 0.4, 0, Math.PI * 2);
      ctx.ellipse(850, 480, 40, 30, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(800, 420, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#b8b6b0";
      ctx.beginPath();
      ctx.moveTo(0, HORIZON);
      for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HORIZON - Math.sin(x / 120) * 18);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#9c9a94";
      for (const [x, y, rr] of [
        [200, 1320, 60],
        [820, 1260, 40],
        [600, 1700, 80],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "palace": {
      ctx.fillStyle = "#8e2b2b";
      ctx.fillRect(0, 0, W, HORIZON);
      for (const x of [90, 990]) {
        rect(ctx, x - 50, 200, 100, HORIZON - 200, "#e9dcc0", 6);
        rect(ctx, x - 70, 170, 140, 40, "#e6b53a", 5);
      }
      ctx.fillStyle = "#e6b53a";
      ctx.beginPath();
      ctx.moveTo(160, 0);
      ctx.quadraticCurveTo(540, 260, 920, 0);
      ctx.fill();
      rect(ctx, 440, 560, 200, 300, "#e6b53a", 6);
      rect(ctx, 420, 840, 240, 120, "#b0342f", 6);
      ctx.fillStyle = "#d9cdb2";
      ctx.fillRect(0, HORIZON, W, H - HORIZON);
      ctx.fillStyle = "#c9bc9f";
      for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) ctx.fillRect(i * 90, HORIZON + j * 100, 90, 100);
      ctx.fillStyle = "#b0342f";
      ctx.beginPath();
      ctx.moveTo(400, HORIZON);
      ctx.lineTo(680, HORIZON);
      ctx.lineTo(820, H);
      ctx.lineTo(260, H);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "pyramids": {
      sky(ctx, "#6cc3ee", "#fbe0a6");
      sun(ctx, 860, 330, 100, "#fff2b0");
      clouds(ctx, t, "rgba(255,255,255,0.7)", 17);
      const pyr = (cx: number, base: number, half: number, h: number) => {
        outlinedPoly(ctx, [[cx - half, base], [cx, base - h], [cx + half, base]], "#e6be6e");
        outlinedPoly(ctx, [[cx, base - h], [cx + half, base], [cx + half * 0.25, base]], "#c99a4c", 5);
        ctx.strokeStyle = "rgba(27,26,23,0.18)";
        ctx.lineWidth = 3;
        for (let k = 1; k < 6; k++) {
          const y = base - (h * k) / 6;
          const w = half * (1 - k / 6);
          ctx.beginPath();
          ctx.moveTo(cx - w, y);
          ctx.lineTo(cx + w, y);
          ctx.stroke();
        }
      };
      pyr(780, HORIZON, 230, 330);
      pyr(330, HORIZON, 320, 480);
      pyr(960, HORIZON, 120, 170);
      // heat shimmer
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 4;
      for (let row = 0; row < 2; row++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 20) {
          const y = HORIZON - 10 - row * 30 + Math.sin(x / 40 + t * 3 + row) * 4;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      hills(ctx, "#efcd86", HORIZON + 14, 16, 3);
      ground(ctx, "#f2d390");
      break;
    }
    case "arena": {
      sky(ctx, "#79c8f1", "#e3f3fb");
      clouds(ctx, t, "rgba(255,255,255,0.85)", 23);
      const top = HORIZON - 560;
      rect(ctx, -20, top, W + 40, 560, "#d8c6a0", 8);
      for (let tier = 0; tier < 3; tier++) {
        const y = top + 40 + tier * 170;
        ctx.fillStyle = INK;
        ctx.fillRect(-20, y + 136, W + 40, 8);
        for (let i = 0; i < 8; i++) {
          const ax = 20 + i * 132;
          ctx.beginPath();
          ctx.moveTo(ax, y + 130);
          ctx.lineTo(ax, y + 50);
          ctx.arc(ax + 40, y + 50, 40, Math.PI, 0);
          ctx.lineTo(ax + 80, y + 130);
          ctx.closePath();
          ctx.fillStyle = "#7a5a3a";
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 5;
          ctx.stroke();
          // cheering crowd heads
          const crowdCols = ["#d63a2f", "#2f6fd6", "#e0a92b", "#3f8f4a"];
          for (let k = 0; k < 2; k++) {
            const hop = Math.abs(Math.sin(t * 6 + i * 1.3 + tier + k * 2)) * 10;
            ctx.beginPath();
            ctx.arc(ax + 24 + k * 32, y + 108 - hop, 13, 0, Math.PI * 2);
            ctx.fillStyle = crowdCols[(i + k + tier) % 4] ?? INK;
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ground(ctx, "#e7c98a", "#c9a964");
      break;
    }
    case "jungle": {
      sky(ctx, "#9fdcc4", "#e6f6d8");
      // stepped Maya temple
      for (let k = 0; k < 5; k++) {
        const w = 420 - k * 70;
        rect(ctx, 540 - w / 2, HORIZON - 80 - k * 80, w, 80, k % 2 ? "#a7a08a" : "#9a937c", 5);
      }
      rect(ctx, 490, HORIZON - 500, 100, 80, "#8a836c", 5);
      for (let i = 0; i < 7; i++) {
        const x = i * 170 - 20;
        ctx.fillStyle = i % 2 ? "#3f8f4a" : "#2f7a3e";
        ctx.beginPath();
        ctx.ellipse(x, HORIZON - 40, 150, 110, 0, Math.PI, 0);
        ctx.fill();
      }
      // hanging vines
      for (let i = 0; i < 6; i++) {
        const x = 60 + i * 190;
        const len = 260 + ((i * 97) % 220);
        const sway = Math.sin(t * 1.4 + i) * 18;
        ctx.strokeStyle = "#2a6333";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.quadraticCurveTo(x + sway, len / 2, x + sway * 1.6, len);
        ctx.stroke();
        ctx.fillStyle = "#4f9a52";
        for (let k = 1; k < 5; k++) {
          const p = k / 5;
          ctx.beginPath();
          ctx.ellipse(x + sway * 1.6 * p * p + (k % 2 ? 14 : -14), len * p, 18, 9, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ground(ctx, "#4f8f3f", "#3c7431");
      break;
    }
    case "snow": {
      sky(ctx, "#a9cbe6", "#eef5fa");
      outlinedPoly(ctx, [[-80, HORIZON], [280, HORIZON - 480], [640, HORIZON]], "#9fb3c8");
      outlinedPoly(ctx, [[400, HORIZON], [780, HORIZON - 560], [1160, HORIZON]], "#8fa5bc");
      outlinedPoly(ctx, [[190, HORIZON - 350], [280, HORIZON - 480], [370, HORIZON - 350], [320, HORIZON - 370], [280, HORIZON - 340], [240, HORIZON - 370]], "#ffffff", 4);
      outlinedPoly(ctx, [[680, HORIZON - 420], [780, HORIZON - 560], [880, HORIZON - 420], [830, HORIZON - 450], [780, HORIZON - 410], [730, HORIZON - 450]], "#ffffff", 4);
      for (let i = 0; i < 7; i++) {
        const x = 60 + i * 160;
        const h = 260 + ((i * 41) % 110);
        pine(ctx, x, HORIZON + 20, h, "#3f6f58");
        outlinedPoly(ctx, [[x, HORIZON + 20 - h], [x + h * 0.14, HORIZON + 20 - h * 0.62], [x - h * 0.14, HORIZON + 20 - h * 0.62]], "#ffffff", 4);
      }
      ground(ctx, "#f4f8fb", "#d8e4ee");
      break;
    }
    case "wild-west": {
      sky(ctx, "#f3a35f", "#fbe0a8");
      sun(ctx, 300, 500, 130, "#fff0b8");
      outlinedPoly(ctx, [[560, HORIZON], [610, HORIZON - 300], [900, HORIZON - 300], [960, HORIZON]], "#c4643c");
      outlinedPoly(ctx, [[-40, HORIZON], [0, HORIZON - 200], [220, HORIZON - 200], [260, HORIZON]], "#b5562f");
      // saloon front
      rect(ctx, 640, HORIZON - 380, 360, 380, "#a7713f", 7);
      rect(ctx, 610, HORIZON - 440, 420, 70, "#8a5a36", 7);
      ctx.fillStyle = PAPER_SIGN;
      ctx.font = "400 46px 'Archivo Black', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SALOON", 820, HORIZON - 404);
      rect(ctx, 770, HORIZON - 170, 100, 170, "#6b4426", 5);
      rect(ctx, 670, HORIZON - 300, 80, 80, "#ffd76a", 5);
      rect(ctx, 890, HORIZON - 300, 80, 80, "#ffd76a", 5);
      // tumbleweed
      const tx = ((t * 160) % (W + 300)) - 150;
      const ty = HORIZON + 40 - Math.abs(Math.sin(t * 5)) * 40;
      ctx.strokeStyle = "#8a6a3a";
      ctx.lineWidth = 5;
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(tx, ty, 40, 34, t * 6 + k, 0, Math.PI * 2);
        ctx.stroke();
      }
      ground(ctx, "#e2b06e", "#c6924f");
      break;
    }
    case "factory": {
      sky(ctx, "#a9a9b2", "#d9d3c8");
      // smokestacks
      for (const [x, h] of [[200, 620], [360, 540], [860, 680]] as const) {
        rect(ctx, x - 40, HORIZON - h, 80, h, "#9b4a36", 6);
        rect(ctx, x - 50, HORIZON - h - 20, 100, 30, "#7a3a2a", 5);
        for (let k = 0; k < 4; k++) {
          const p = (t * 0.35 + k / 4 + x * 0.001) % 1;
          ctx.fillStyle = `rgba(70,68,70,${0.55 * (1 - p)})`;
          ctx.beginPath();
          ctx.arc(x + p * 140, HORIZON - h - 40 - p * 360, 40 + p * 80, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      rect(ctx, 60, HORIZON - 320, 960, 320, "#b45a42", 7);
      // saw-tooth roof
      for (let i = 0; i < 6; i++) {
        outlinedPoly(ctx, [[60 + i * 160, HORIZON - 320], [60 + i * 160, HORIZON - 400], [220 + i * 160, HORIZON - 320]], "#6c737b", 5);
      }
      for (let i = 0; i < 6; i++) rect(ctx, 100 + i * 155, HORIZON - 250, 90, 110, i % 2 ? "#ffd76a" : "#f3c64e", 5);
      // spinning gear on the wall
      ctx.save();
      ctx.translate(540, HORIZON - 70);
      ctx.rotate(t * 1.2);
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = i % 2 ? 46 : 60;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#6c737b";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
      ground(ctx, "#7e7a74", "#5f5c57");
      break;
    }
    case "village":
    default: {
      sky(ctx, "#86cdf2", "#e2f3fb");
      sun(ctx, 860, 340, 90, "#fff0a0");
      clouds(ctx, t, "rgba(255,255,255,0.9)", 11);
      hills(ctx, "#86bf6a", HORIZON - 60, 50, 0.7);
      house(ctx, 110, HORIZON + 10, 200, "#f2e3c4", "#c44b36");
      house(ctx, 740, HORIZON + 10, 230, "#efd9b4", "#8a5a36");
      // chimney smoke
      rect(ctx, 870, HORIZON - 290, 34, 70, "#8a5a36", 5);
      for (let k = 0; k < 4; k++) {
        const p = (t * 0.4 + k / 4) % 1;
        ctx.fillStyle = `rgba(240,240,240,${0.8 * (1 - p)})`;
        ctx.beginPath();
        ctx.arc(887 + Math.sin(p * 6) * 20 + p * 50, HORIZON - 300 - p * 260, 18 + p * 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ground(ctx, "#8cc56f", "#74ab59");
      break;
    }
  }
}

const PAPER_SIGN = "#fbe7b5";

const SKY_SETTINGS = new Set<Setting>([
  "battlefield",
  "desert",
  "ocean",
  "mountains",
  "city",
  "castle",
  "temple",
  "forest",
  "village",
  "pyramids",
  "arena",
  "jungle",
  "snow",
  "wild-west",
  "factory",
]);

/** Whether a setting is outdoors with an open sky (time + weather apply). */
export const hasSky = (setting: Setting) => SKY_SETTINGS.has(setting);

function birds(ctx: Ctx, t: number) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const x = ((t * (60 + i * 14) + i * 290) % (W + 200)) - 100;
    const y = 300 + i * 70 + Math.sin(t * 1.5 + i) * 20;
    const flap = Math.sin(t * 10 + i * 2) * 10;
    ctx.beginPath();
    ctx.moveTo(x - 22, y - flap);
    ctx.quadraticCurveTo(x - 10, y - 8, x, y);
    ctx.quadraticCurveTo(x + 10, y - 8, x + 22, y - flap);
    ctx.stroke();
  }
}

/**
 * Time-of-day grade over the backdrop (not the characters), plus sky life:
 * moon and stars at night, birds on clear days.
 */
export function drawSkyMood(ctx: Ctx, setting: Setting, time: TimeOfDay, weather: Weather, t: number) {
  if (!hasSky(setting)) return;
  if (time === "night") {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#4a5596";
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    if (weather === "clear" || weather === "embers") {
      const r = rng(77);
      for (let i = 0; i < 50; i++) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
        ctx.fillStyle = `rgba(255,250,220,${0.35 + tw * 0.6})`;
        ctx.fillRect(r() * W, 260 + r() * 360, 4, 4);
      }
      ctx.fillStyle = "#fff6d0";
      ctx.beginPath();
      ctx.arc(840, 380, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,246,208,0.15)";
      ctx.beginPath();
      ctx.arc(840, 380, 120, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (time === "sunset") {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ff9a7a");
    g.addColorStop(0.6, "#ffc79a");
    g.addColorStop(1, "#f0c8b0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (weather === "storm" || weather === "rain") {
    ctx.fillStyle = weather === "storm" ? "rgba(40,45,70,0.4)" : "rgba(70,80,100,0.25)";
    ctx.fillRect(0, 0, W, H);
  }
  if (time !== "night" && weather === "clear" && setting !== "factory") birds(ctx, t);
}

/** Foreground weather drawn over the whole scene (characters included). */
export function drawWeather(ctx: Ctx, setting: Setting, weather: Weather, t: number) {
  const outdoor = hasSky(setting);
  if (!outdoor && weather !== "embers" && weather !== "fog") return;
  const r = rng(99);
  switch (weather) {
    case "rain":
    case "storm": {
      const n = weather === "storm" ? 140 : 90;
      ctx.strokeStyle = "rgba(200,220,255,0.65)";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const sx = r() * (W + 300);
        const speed = 1400 + r() * 600;
        const y = ((r() * H + t * speed) % (H + 100)) - 50;
        const x = sx - y * 0.18;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 10, y + 48);
      }
      ctx.stroke();
      if (weather === "storm") {
        const cycle = t % 3.7;
        if (cycle < 0.35) {
          const a = cycle < 0.08 ? 0.7 : 0.7 * (1 - (cycle - 0.08) / 0.27);
          ctx.strokeStyle = `rgba(255,250,200,${Math.min(1, a + 0.3)})`;
          ctx.lineWidth = 10;
          ctx.beginPath();
          const bx = 260 + (Math.floor(t / 3.7) % 3) * 260;
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx - 40, 160);
          ctx.lineTo(bx + 30, 200);
          ctx.lineTo(bx - 30, 380);
          ctx.lineTo(bx + 20, 420);
          ctx.lineTo(bx - 50, 620);
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${a * 0.5})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
      break;
    }
    case "snow": {
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      for (let i = 0; i < 90; i++) {
        const s = 4 + r() * 9;
        const speed = 70 + r() * 110;
        const y = ((r() * H + t * speed) % (H + 40)) - 20;
        const x = (r() * W + Math.sin(t * 1.3 + i) * 30 + W) % W;
        ctx.beginPath();
        ctx.arc(x, y, s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "fog": {
      for (let i = 0; i < 6; i++) {
        const y = 900 + i * 170;
        const x = ((r() * W + t * (20 + i * 8)) % (W + 800)) - 400;
        ctx.fillStyle = "rgba(240,240,236,0.32)";
        ctx.beginPath();
        ctx.ellipse(x, y, 420, 90, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 700, y + 40, 360, 80, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "embers": {
      const g = ctx.createLinearGradient(0, H, 0, H * 0.45);
      g.addColorStop(0, "rgba(255,90,30,0.4)");
      g.addColorStop(1, "rgba(255,90,30,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) {
        const speed = 120 + r() * 180;
        const p = ((r() * H + t * speed) % H) / H;
        const y = H - p * H;
        const x = (r() * W + Math.sin(t * 2 + i) * 40 + W) % W;
        const s = 4 + r() * 6;
        ctx.fillStyle = `rgba(255,${150 + Math.floor(r() * 90)},60,${0.9 * (1 - p)})`;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      break;
    }
    default:
      break;
  }
}

let paperCanvas: HTMLCanvasElement | null = null;
function getPaper(): HTMLCanvasElement {
  if (paperCanvas) return paperCanvas;
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = 360;
  const x = c.getContext("2d");
  if (x) {
    const img = x.createImageData(c.width, c.height);
    const r = rng(1234);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 200 + r() * 55;
      img.data[i] = v;
      img.data[i + 1] = v * 0.97;
      img.data[i + 2] = v * 0.9;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // fibres
    x.strokeStyle = "rgba(120,100,70,0.25)";
    x.lineWidth = 1;
    for (let i = 0; i < 120; i++) {
      const sx = r() * c.width;
      const sy = r() * c.height;
      x.beginPath();
      x.moveTo(sx, sy);
      x.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 30);
      x.stroke();
    }
  }
  paperCanvas = c;
  return c;
}

/** Paper grain + soft vignette on top of the whole frame. */
export function drawPaperOverlay(ctx: Ctx) {
  const pattern = ctx.createPattern(getPaper(), "repeat");
  if (pattern) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(40,25,10,0.35)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
