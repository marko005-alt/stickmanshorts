import {
  ACCESSORIES,
  BODYWEAR,
  FACEWEAR,
  HEADWEAR,
  HELD_ITEMS,
  OUTFIT_COLORS,
  type Accessory,
  type Bodywear,
  type Character,
  type Facewear,
  type Headwear,
  type HeldItem,
  type OutfitColor,
} from "./types";

/**
 * Context rules: when a character's name/role/description mentions one of
 * these keywords, the listed accessories are attached automatically.
 * Order matters — earlier rules win slot conflicts (e.g. one hat only).
 */
const RULES: { match: RegExp; add: Accessory[]; color?: OutfitColor }[] = [
  { match: /\b(roman|legion|centurion|caesar|gladiator|spartan|greek general)\b/i, add: ["roman-helmet", "cape", "sword"], color: "red" },
  { match: /\b(emperor|augustus|senator|consul)\b/i, add: ["laurel-wreath", "toga"], color: "purple" },
  { match: /\b(samurai|ronin|shogun|daimyo)\b/i, add: ["samurai-helmet", "armor", "katana"], color: "red" },
  { match: /\b(ninja)\b/i, add: ["headband", "katana"], color: "black" },
  { match: /\b(pirate|buccaneer|corsair|blackbeard|privateer)\b/i, add: ["pirate-hat", "eyepatch", "sword"], color: "black" },
  { match: /\b(captain hook)\b/i, add: ["pirate-hat", "hook"], color: "red" },
  { match: /\b(viking|norse|jarl)\b/i, add: ["viking-helmet", "beard", "shield"], color: "brown" },
  { match: /\b(knight|crusader|templar|paladin)\b/i, add: ["knight-helmet", "armor", "sword", "shield"], color: "gray" },
  { match: /\b(pharaoh|cleopatra|tutankhamun|ramses)\b/i, add: ["pharaoh-headdress", "royal-robe"], color: "gold" },
  { match: /\b(king|queen|monarch|tsar|czar|sultan|prince|princess)\b/i, add: ["crown", "royal-robe"], color: "purple" },
  { match: /\b(napoleon|admiral)\b/i, add: ["bicorne", "uniform"], color: "blue" },
  { match: /\b(general|soldier|officer|colonel|commander|sergeant|marshal)\b/i, add: ["military-cap", "uniform"], color: "green" },
  { match: /\b(musketeer|redcoat|rifleman|minuteman)\b/i, add: ["bicorne", "uniform", "musket"], color: "red" },
  { match: /\b(cowboy|sheriff|outlaw|ranger)\b/i, add: ["cowboy-hat", "mustache"], color: "brown" },
  { match: /\b(wizard|sorcerer|alchemist|merlin|magician)\b/i, add: ["wizard-hat", "beard", "flask"], color: "blue" },
  { match: /\b(einstein)\b/i, add: ["wild-hair", "mustache", "lab-coat"], color: "white" },
  { match: /\b(scientist|physicist|chemist|inventor|professor|doctor|researcher|curie|tesla|newton|darwin)\b/i, add: ["glasses", "lab-coat", "flask"], color: "white" },
  { match: /\b(astronomer|galileo|copernicus|kepler)\b/i, add: ["beard", "telescope", "royal-robe"], color: "brown" },
  { match: /\b(astronaut|cosmonaut|gagarin|armstrong)\b/i, add: ["astronaut-helmet"], color: "white" },
  { match: /\b(explorer|navigator|columbus|magellan|conquistador)\b/i, add: ["beard", "telescope", "flag"], color: "blue" },
  { match: /\b(president|politician|businessman|banker|lincoln|tycoon|gentleman)\b/i, add: ["top-hat", "suit"], color: "black" },
  { match: /\b(lincoln)\b/i, add: ["beard"] },
  { match: /\b(artist|painter|poet|french)\b/i, add: ["beret", "mustache"], color: "blue" },
  { match: /\b(philosopher|socrates|plato|aristotle|scholar|monk)\b/i, add: ["beard", "toga", "scroll"], color: "white" },
  { match: /\b(writer|author|historian|scribe|teacher)\b/i, add: ["glasses", "book"], color: "brown" },
  { match: /\b(geisha|courtier)\b/i, add: ["topknot", "kimono"], color: "red" },
  { match: /\b(japanese|edo|feudal japan)\b/i, add: ["topknot", "kimono"], color: "blue" },
  { match: /\b(miner|prospector|gold rush)\b/i, add: ["pickaxe", "beard"], color: "brown" },
  { match: /\b(spearman|hoplite|warrior|tribe|chief)\b/i, add: ["spear", "shield"], color: "brown" },
  { match: /\b(revolutionary|rebel|patriot)\b/i, add: ["flag"], color: "red" },
  { match: /\b(torch|olympian|liberty)\b/i, add: ["torch"] },
  { match: /\b(villain|tyrant|dictator|evil)\b/i, add: ["monocle", "cape"], color: "black" },
];

const isIn = <T extends string>(list: readonly T[], v: string): v is T =>
  (list as readonly string[]).includes(v);

/** Read free text and return the accessories it implies, in rule order. */
export function inferAccessories(text: string): Accessory[] {
  const out: Accessory[] = [];
  for (const rule of RULES) {
    if (rule.match.test(text)) {
      for (const a of rule.add) if (!out.includes(a)) out.push(a);
    }
  }
  return out;
}

export function inferColor(text: string): OutfitColor | null {
  for (const rule of RULES) if (rule.color && rule.match.test(text)) return rule.color;
  return null;
}

/**
 * Sort a flat accessory list into body slots, resolving conflicts:
 * one hat, one outfit, up to 2 face items and 2 held items.
 */
export function assignSlots(list: string[]): {
  headwear: Headwear | null;
  facewear: Facewear[];
  bodywear: Bodywear | null;
  held: HeldItem[];
} {
  let headwear: Headwear | null = null;
  let bodywear: Bodywear | null = null;
  const facewear: Facewear[] = [];
  const held: HeldItem[] = [];
  for (const raw of list) {
    const a = raw.trim().toLowerCase();
    if (!isIn(ACCESSORIES, a)) continue;
    if (isIn(HEADWEAR, a)) {
      if (!headwear) headwear = a;
    } else if (isIn(BODYWEAR, a)) {
      if (!bodywear) bodywear = a;
    } else if (isIn(FACEWEAR, a)) {
      // eyepatch + glasses/monocle can't share an eye
      const eyeItems: Facewear[] = ["glasses", "eyepatch", "monocle"];
      if (eyeItems.includes(a) && facewear.some((f) => eyeItems.includes(f))) continue;
      if (!facewear.includes(a) && facewear.length < 2) facewear.push(a);
    } else if (isIn(HELD_ITEMS, a)) {
      if (!held.includes(a) && held.length < 2) held.push(a);
    }
  }
  // astronaut helmet covers the face
  if (headwear === "astronaut-helmet") facewear.length = 0;
  return { headwear, facewear, bodywear, held };
}

/**
 * Build a fully-dressed character. AI-suggested accessories go first, then
 * anything the name/role implies fills the remaining empty slots. When the
 * character would still wear no hat and no outfit, the story topic
 * (`storyContext`) is used so extras still look like they belong in the era.
 */
export function buildCharacter(input: {
  id: string;
  name: string;
  role: string;
  accessories?: string[];
  outfitColor?: string;
  storyContext?: string;
}): Character {
  const context = `${input.name} ${input.role}`;
  const inferred = inferAccessories(context);
  let slots = assignSlots([...(input.accessories ?? []), ...inferred]);
  let colorHint = inferColor(context);
  if (!slots.headwear && !slots.bodywear && input.storyContext) {
    const fromStory = inferAccessories(input.storyContext);
    if (fromStory.length) {
      slots = assignSlots([...(input.accessories ?? []), ...inferred, ...fromStory]);
      colorHint ??= inferColor(input.storyContext);
    }
  }
  const color: OutfitColor =
    input.outfitColor && isIn(OUTFIT_COLORS, input.outfitColor)
      ? input.outfitColor
      : (colorHint ?? "blue");
  return {
    id: input.id,
    name: input.name.trim().slice(0, 28) || "Someone",
    role: input.role.trim().slice(0, 60),
    outfitColor: color,
    ...slots,
  };
}

export function characterAccessoryList(c: Character): Accessory[] {
  return [
    ...(c.headwear ? [c.headwear] : []),
    ...c.facewear,
    ...(c.bodywear ? [c.bodywear] : []),
    ...c.held,
  ];
}
