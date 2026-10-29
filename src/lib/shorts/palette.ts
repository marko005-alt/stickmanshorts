// Literal colours used only inside the canvas renderer (video pixels, not UI).
import type { OutfitColor } from "./types";

export const INK = "#1b1a17";
export const PAPER = "#fffaf0";
export const NEON = "#f5ff3b";
export const HOT_RED = "#ff3b30";

export const OUTFIT: Record<OutfitColor, { base: string; dark: string; light: string }> = {
  red: { base: "#d63a2f", dark: "#9e2720", light: "#ef6a5f" },
  blue: { base: "#2f6fd6", dark: "#1f4c96", light: "#6a9bec" },
  gold: { base: "#e0a92b", dark: "#a8791a", light: "#f2cd6a" },
  green: { base: "#3f8f4a", dark: "#2a6333", light: "#72b77b" },
  purple: { base: "#7a4bb5", dark: "#553280", light: "#a37fd6" },
  brown: { base: "#8a5a36", dark: "#5f3d23", light: "#b5845d" },
  gray: { base: "#8b8f96", dark: "#5e6268", light: "#b9bcc1" },
  black: { base: "#2f2c29", dark: "#171513", light: "#55504a" },
  white: { base: "#f3efe4", dark: "#cfc8b6", light: "#ffffff" },
  orange: { base: "#e8792b", dark: "#a8531a", light: "#f5a46a" },
};

export const METAL = { base: "#a9b0b8", dark: "#6c737b", light: "#dfe4e9" };
export const GOLD = { base: "#e6b53a", dark: "#a67c18", light: "#f7dc84" };
