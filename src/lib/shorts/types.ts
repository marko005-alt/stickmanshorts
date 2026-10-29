// Shared, browser-safe types and enums for the Shorts generator.

export const HEADWEAR = [
  "roman-helmet",
  "samurai-helmet",
  "pirate-hat",
  "viking-helmet",
  "knight-helmet",
  "crown",
  "top-hat",
  "cowboy-hat",
  "wizard-hat",
  "military-cap",
  "bicorne",
  "pharaoh-headdress",
  "laurel-wreath",
  "beret",
  "astronaut-helmet",
  "wild-hair",
  "topknot",
  "headband",
] as const;

export const FACEWEAR = ["glasses", "eyepatch", "mustache", "beard", "monocle"] as const;

export const BODYWEAR = [
  "cape",
  "lab-coat",
  "toga",
  "armor",
  "kimono",
  "suit",
  "royal-robe",
  "uniform",
] as const;

export const HELD_ITEMS = [
  "sword",
  "katana",
  "spear",
  "shield",
  "scroll",
  "flask",
  "musket",
  "flag",
  "telescope",
  "book",
  "hook",
  "torch",
  "pickaxe",
] as const;

export const ACCESSORIES = [...HEADWEAR, ...FACEWEAR, ...BODYWEAR, ...HELD_ITEMS] as const;

export type Headwear = (typeof HEADWEAR)[number];
export type Facewear = (typeof FACEWEAR)[number];
export type Bodywear = (typeof BODYWEAR)[number];
export type HeldItem = (typeof HELD_ITEMS)[number];
export type Accessory = (typeof ACCESSORIES)[number];

export const EMOTIONS = ["neutral", "happy", "shocked", "angry", "sad"] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const POSES = ["idle", "point", "cheer", "fight", "think", "shrug"] as const;
export type Pose = (typeof POSES)[number];

export const SETTINGS = [
  "battlefield",
  "desert",
  "ocean",
  "mountains",
  "city",
  "castle",
  "lab",
  "temple",
  "forest",
  "space",
  "palace",
  "village",
] as const;
export type Setting = (typeof SETTINGS)[number];

export const OUTFIT_COLORS = [
  "red",
  "blue",
  "gold",
  "green",
  "purple",
  "brown",
  "gray",
  "black",
  "white",
  "orange",
] as const;
export type OutfitColor = (typeof OUTFIT_COLORS)[number];

export const SECTIONS = ["hook", "story", "cta"] as const;
export type Section = (typeof SECTIONS)[number];

export type Character = {
  id: string;
  name: string;
  role: string;
  outfitColor: OutfitColor;
  headwear: Headwear | null;
  facewear: Facewear[];
  bodywear: Bodywear | null;
  held: HeldItem[]; // max 2 (right hand, left hand)
};

export type Beat = {
  section: Section;
  /** Character id or "narrator" */
  speaker: string;
  text: string;
  emotion: Emotion;
  pose: Pose;
  setting: Setting;
  onScreen: string[];
};

export type Story = {
  title: string;
  topic: string;
  characters: Character[];
  beats: Beat[];
};

export const CAPTION_STYLES = ["neon", "redbox", "single", "classic"] as const;
export type CaptionStyle = (typeof CAPTION_STYLES)[number];

export type TimedWord = { text: string; start: number; end: number };

export type TimedBeat = Beat & {
  index: number;
  start: number;
  end: number;
  words: TimedWord[];
};

export type Timeline = {
  duration: number;
  beats: TimedBeat[];
  /** Loudness envelope sampled at ENVELOPE_RATE per second, normalised 0..1 */
  envelope: Float32Array;
  envelopeRate: number;
  audio: AudioBuffer | null;
};
