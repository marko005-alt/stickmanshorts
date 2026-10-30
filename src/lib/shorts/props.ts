// Story-aware scene dressing: which objects, icon, weather and time of day a
// beat gets. AI picks come first; keyword rules on the spoken line fill gaps.
import {
  FOCUS_ICONS,
  SCENE_PROPS,
  SETTINGS,
  TIMES,
  WEATHER,
  type FocusIcon,
  type SceneProp,
  type Setting,
  type TimeOfDay,
  type Weather,
} from "./types";

export const MAX_PROPS = 3;

const isIn = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === "string" && (list as readonly string[]).includes(v);

/** Objects that fit each place when the script names none. */
export const SETTING_PROPS: Record<Setting, SceneProp[]> = {
  battlefield: ["cannon", "banner", "tent"],
  desert: ["palm-tree", "cart"],
  ocean: ["barrel", "anchor", "treasure-chest"],
  mountains: ["tent", "campfire"],
  city: ["statue", "cart"],
  castle: ["banner", "horse"],
  lab: ["chalkboard", "table", "globe"],
  temple: ["statue", "column"],
  forest: ["campfire", "tent"],
  space: ["rocket", "crates"],
  palace: ["throne", "column"],
  village: ["cart", "barrel"],
  pyramids: ["palm-tree", "statue"],
  arena: ["column", "statue"],
  jungle: ["palm-tree", "crates"],
  snow: ["tent", "campfire"],
  "wild-west": ["cactus", "barrel", "horse"],
  factory: ["anvil", "crates"],
};

const PROP_RULES: { match: RegExp; prop: SceneProp }[] = [
  { match: /\b(cannons?|artillery|siege|bombard)/i, prop: "cannon" },
  { match: /\b(camp|campfire|fire ?side|bonfire)/i, prop: "campfire" },
  { match: /\b(treasure|gold|loot|plunder|chest)/i, prop: "treasure-chest" },
  { match: /\b(throne|crowned|reign|ruled?|kingdom)/i, prop: "throne" },
  { match: /\b(tents?|army camp)\b/i, prop: "tent" },
  { match: /\b(rum|barrels?|wine|beer)\b/i, prop: "barrel" },
  { match: /\b(anchor|harbou?r|port|sailed|sailors?|navy|fleet)/i, prop: "anchor" },
  { match: /\b(rockets?|launch|moon|apollo|nasa)/i, prop: "rocket" },
  { match: /\b(statues?|monument|god|goddess)/i, prop: "statue" },
  { match: /\b(senate|temple|parthenon|republic|forum)/i, prop: "column" },
  { match: /\b(horses?|cavalry|rode|riders?|knights?)\b/i, prop: "horse" },
  { match: /\b(trade|merchants?|market|cart|wagon|silk)/i, prop: "cart" },
  { match: /\b(equation|theory|formula|math|relativity|lecture)/i, prop: "chalkboard" },
  { match: /\b(books?|library|wrote|writing|study|studied)/i, prop: "bookshelf" },
  { match: /\b(island|tropical|caribbean|beach)/i, prop: "palm-tree" },
  { match: /\b(cowboy|western|desert|outlaw|saloon)/i, prop: "cactus" },
  { match: /\b(forge|blacksmith|iron|steel|anvil)/i, prop: "anvil" },
  { match: /\b(world|globe|earth|round|continents?|voyage)/i, prop: "globe" },
  { match: /\b(banner|flag|empire|conquer|army|legions?)/i, prop: "banner" },
  { match: /\b(supplies|cargo|crates?|shipment|goods)/i, prop: "crates" },
  { match: /\b(treaty|meeting|deal|signed|council|dinner|feast)/i, prop: "table" },
  { match: /\b(telescope|stars?|planets?|astronom|galileo)/i, prop: "telescope-stand" },
];

const FOCUS_RULES: { match: RegExp; icon: FocusIcon }[] = [
  { match: /\bapples?\b/i, icon: "apple" },
  { match: /\b(nuclear|atoms?|atomic|electron|particle|quantum)/i, icon: "atom" },
  { match: /\b(bombs?|dynamite|gunpowder)/i, icon: "bomb" },
  { match: /\b(explo\w*|blew up|boom|blast|volcano|erupt)/i, icon: "explosion" },
  { match: /\b(idea|invent\w*|discover\w*|genius|realized|figured)/i, icon: "lightbulb" },
  { match: /\b(gold|coins?|treasure|fortune)/i, icon: "coins" },
  { match: /\b(money|rich|tax\w*|debt|bank\w*|dollars?|paid|price|cost)/i, icon: "money-bag" },
  { match: /\b(crown\w*|king|queen|emperor|throne|royal)/i, icon: "crown" },
  { match: /\b(maps?|land|territor\w*|border|continent|explore\w*|route)/i, icon: "map" },
  { match: /\b(letters?|message|treaty|wrote|note|telegram|law)/i, icon: "letter" },
  { match: /\b(died|death|dead|killed|poison\w*|murder\w*|plague)/i, icon: "skull" },
  { match: /\b(love|marr\w*|wife|husband|heart|romance)/i, icon: "heart" },
  { match: /\b(planets?|space|orbit|moon|mars|universe|gravity)/i, icon: "planet" },
  { match: /\b(machines?|engine|factory|industr\w*|gears?|steam)/i, icon: "gear" },
  { match: /\b(won|win|victory|champion|triumph|greatest)/i, icon: "trophy" },
  { match: /\b(potion|chemical|elixir|medicine|cure)/i, icon: "potion" },
  { match: /\b(war|battle|fought|fight|duel|attack\w*|invad\w*)/i, icon: "crossed-swords" },
  { match: /\b(nation|independen\w*|revolution|flag|country)/i, icon: "flag" },
  { match: /\b(years?|centur\w*|hours?|minutes?|days?|time|clock|late)\b/i, icon: "clock" },
  { match: /\?\s*$|\b(why|mystery|secret|nobody knows)\b/i, icon: "question" },
];

/** Scene objects implied by free text, in rule order (max 3). */
export function inferProps(text: string): SceneProp[] {
  const out: SceneProp[] = [];
  for (const r of PROP_RULES) {
    if (out.length >= MAX_PROPS) break;
    if (r.match.test(text) && !out.includes(r.prop)) out.push(r.prop);
  }
  return out;
}

/** Icon for a spoken line, or null when nothing in it stands out. */
export function inferFocus(text: string): FocusIcon | null {
  for (const r of FOCUS_RULES) if (r.match.test(text)) return r.icon;
  return null;
}

export function inferTime(text: string): TimeOfDay {
  if (/\b(night|midnight|dark(ness)?|moonlight|stars)\b/i.test(text)) return "night";
  if (/\b(sunset|dusk|dawn|evening|sunrise)\b/i.test(text)) return "sunset";
  return "day";
}

export function inferWeather(text: string): Weather {
  if (/\b(storm\w*|thunder|lightning|hurricane|typhoon)/i.test(text)) return "storm";
  if (/\b(rain\w*|flood\w*|monsoon)/i.test(text)) return "rain";
  if (/\b(snow\w*|winter|frozen|freez\w*|blizzard|ice age)/i.test(text)) return "snow";
  if (/\b(burn\w*|fire|flames?|blaze|inferno|ashes)\b/i.test(text)) return "embers";
  if (/\b(fog|mist|smoke|gas)\b/i.test(text)) return "fog";
  return "clear";
}

const SETTING_RULES: { match: RegExp; setting: Setting }[] = [
  { match: /\b(pyramid|pharaoh|egypt|nile|sphinx)/i, setting: "pyramids" },
  { match: /\b(colosseum|gladiator|arena|olympi)/i, setting: "arena" },
  { match: /\b(jungle|amazon|rainforest|aztec|maya)/i, setting: "jungle" },
  { match: /\b(arctic|antarctic|siberia|polar|tundra|snow|winter)/i, setting: "snow" },
  { match: /\b(cowboy|wild west|sheriff|saloon|outlaw|gold rush)/i, setting: "wild-west" },
  { match: /\b(factory|industrial|steam engine|railway|workers)/i, setting: "factory" },
  { match: /\b(space|moon|rocket|astronaut|orbit|mars)/i, setting: "space" },
  { match: /\b(ship|sea|ocean|pirate|navy|sail)/i, setting: "ocean" },
  { match: /\b(lab|experiment|scientist|physic|chemis)/i, setting: "lab" },
  { match: /\b(battle|war|army|siege|soldiers)/i, setting: "battlefield" },
  { match: /\b(castle|knight|medieval|crusade)/i, setting: "castle" },
  { match: /\b(samurai|shogun|japan|temple|shrine)/i, setting: "temple" },
  { match: /\b(king|queen|emperor|palace|court)/i, setting: "palace" },
  { match: /\b(desert|sahara|arabia|mongol)/i, setting: "desert" },
  { match: /\b(mountain|alps|himalaya|everest)/i, setting: "mountains" },
  { match: /\b(forest|woods|viking)/i, setting: "forest" },
  { match: /\b(city|london|paris|new york|street)/i, setting: "city" },
];

export function inferSetting(text: string): Setting {
  for (const r of SETTING_RULES) if (r.match.test(text)) return r.setting;
  return "village";
}

/**
 * Resolve the scene dressing for one beat.
 * `context` is the story topic, used when the line itself names no place.
 */
export function dressBeat(
  raw: { setting?: unknown; time?: unknown; weather?: unknown; props?: unknown; focus?: unknown },
  text: string,
  context: string,
): { setting: Setting; time: TimeOfDay; weather: Weather; props: SceneProp[]; focus: FocusIcon | null } {
  const setting = isIn(SETTINGS, raw.setting) ? raw.setting : inferSetting(`${text} ${context}`);
  const time = isIn(TIMES, raw.time) ? raw.time : inferTime(text);
  const weather = isIn(WEATHER, raw.weather) ? raw.weather : inferWeather(text);

  const picked = (Array.isArray(raw.props) ? raw.props : [])
    .filter((p): p is SceneProp => isIn(SCENE_PROPS, p))
    .filter((p, i, a) => a.indexOf(p) === i);
  const props = [...picked];
  for (const p of [...inferProps(text), ...SETTING_PROPS[setting]]) {
    if (props.length >= 2) break;
    if (!props.includes(p)) props.push(p);
  }

  const focus = isIn(FOCUS_ICONS, raw.focus) ? raw.focus : inferFocus(text);
  return { setting, time, weather, props: props.slice(0, MAX_PROPS), focus };
}
