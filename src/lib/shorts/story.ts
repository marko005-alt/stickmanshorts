import { buildCharacter } from "./characters";
import {
  EMOTIONS,
  POSES,
  SECTIONS,
  SETTINGS,
  type Beat,
  type Character,
  type Story,
} from "./types";

const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback;

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24) || "char";

type RawStory = {
  title?: unknown;
  topic?: unknown;
  characters?: unknown;
  beats?: unknown;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const MAX_CHARACTERS = 4;
export const MAX_ON_SCREEN = 3;

/** Turn loosely-shaped AI output into a safe, renderable Story. */
export function normalizeStory(raw: RawStory, fallbackTopic: string): Story {
  const rawChars = Array.isArray(raw.characters) ? raw.characters.slice(0, MAX_CHARACTERS) : [];
  const idMap = new Map<string, string>();
  const characters: Character[] = [];
  rawChars.forEach((rc, i) => {
    if (!rc || typeof rc !== "object") return;
    const r = rc as Record<string, unknown>;
    const name = str(r.name, 40) || `Character ${i + 1}`;
    let id = slug(str(r.id, 40) || name);
    while (characters.some((c) => c.id === id)) id = `${id}-${i}`;
    idMap.set(str(r.id, 40) || name, id);
    idMap.set(name, id);
    characters.push(
      buildCharacter({
        id,
        name,
        role: str(r.role, 80),
        accessories: Array.isArray(r.accessories)
          ? r.accessories.filter((a): a is string => typeof a === "string")
          : [],
        outfitColor: str(r.outfitColor, 12),
      }),
    );
  });
  const ids = new Set(characters.map((c) => c.id));
  const resolve = (v: unknown): string | null => {
    const s = str(v, 40);
    if (!s) return null;
    if (ids.has(s)) return s;
    return idMap.get(s) ?? (ids.has(slug(s)) ? slug(s) : null);
  };

  const rawBeats = Array.isArray(raw.beats) ? raw.beats.slice(0, 14) : [];
  const beats: Beat[] = [];
  for (const rb of rawBeats) {
    if (!rb || typeof rb !== "object") continue;
    const r = rb as Record<string, unknown>;
    const text = str(r.text, 220).replace(/\s+/g, " ");
    if (!text) continue;
    const speakerId = resolve(r.speaker);
    const onScreen = (Array.isArray(r.onScreen) ? r.onScreen : [])
      .map(resolve)
      .filter((v, i, a): v is string => !!v && a.indexOf(v) === i)
      .slice(0, MAX_ON_SCREEN);
    if (speakerId && !onScreen.includes(speakerId)) {
      if (onScreen.length >= MAX_ON_SCREEN) onScreen.pop();
      onScreen.unshift(speakerId);
    }
    if (onScreen.length === 0 && characters[0]) onScreen.push(characters[0].id);
    beats.push({
      section: pick(SECTIONS, r.section, "story"),
      speaker: speakerId ?? "narrator",
      text,
      emotion: pick(EMOTIONS, r.emotion, "neutral"),
      pose: pick(POSES, r.pose, "idle"),
      setting: pick(SETTINGS, r.setting, "village"),
      onScreen,
    });
  }
  if (beats.length > 0) {
    beats[0].section = "hook";
    if (beats.length > 2) beats[beats.length - 1].section = "cta";
  }

  return {
    title: str(raw.title, 60) || fallbackTopic,
    topic: str(raw.topic, 80) || fallbackTopic,
    characters,
    beats,
  };
}
