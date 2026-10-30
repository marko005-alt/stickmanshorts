import { createServerFn } from "@tanstack/react-start";
import {
  generateResponse,
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
} from "@lovable.dev/ai-gateway";
import { z } from "zod";

import { normalizeStory } from "./story";
import {
  ACCESSORIES,
  EMOTIONS,
  FOCUS_ICONS,
  OUTFIT_COLORS,
  POSES,
  SCENE_PROPS,
  SECTIONS,
  SETTINGS,
  TIMES,
  WEATHER,
  type Story,
} from "./types";

const SYSTEM_PROMPT = `You write fast, funny, punchy 30-second YouTube Shorts scripts about history and science, in the style of OverSimplified: casual, witty, slightly absurd, but factually grounded.

Structure:
- Beat 1 (section "hook"): a jaw-dropping hook question or claim, max 14 words.
- Beats 2..N-1 (section "story"): the story, fast-paced, one idea per beat.
- Last beat (section "cta"): short call to action, e.g. "Follow for more history in 30 seconds!"

Rules:
- 7 to 10 beats total, 70 to 90 words in total (about 30 seconds read aloud).
- Each beat 5 to 14 words. Plain spoken English, no emojis, no stage directions, no quotes around text.
- 2 to 4 characters. Each gets a short id (lowercase, no spaces), a short display name and a role that describes who they are (e.g. "Roman general", "Japanese samurai", "German physicist").
- Pick accessories that fit each character's era and job from the allowed list: at most 1 hat, 1 outfit, 2 face items and 2 held items.
- About half the beats should be spoken by a character in first person (speaker = that character's id); the rest by "narrator".
- onScreen lists 1 to 3 character ids visible in that beat. The speaking character must be on screen.
- Pick an emotion, pose and setting for every beat that matches what is happening.

Scene dressing (make every frame show the story, like OverSimplified):
- setting: the real place of that moment (Egypt -> pyramids, gladiators -> arena, Wild West -> wild-west, Industrial Revolution -> factory). Change setting when the story moves.
- time and weather: match the story (a night raid -> night, Napoleon in Russia -> snow, a city burning -> embers, a sea battle in a storm -> storm). Most beats are day + clear.
- props: 1 to 3 objects standing in the scene that belong to this moment (pirates -> treasure-chest, barrel; a treaty -> table; a siege -> cannon, tent).
- focus: one big icon for the key thing the line talks about (Newton's apple -> apple, taxes -> money-bag, a discovery -> lightbulb, a death -> skull). Use "none" only when nothing fits.`;

const beatSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "section",
    "speaker",
    "text",
    "emotion",
    "pose",
    "setting",
    "time",
    "weather",
    "props",
    "focus",
    "onScreen",
  ],
  properties: {
    section: { type: "string", enum: [...SECTIONS] },
    speaker: { type: "string", description: 'A character id, or "narrator"' },
    text: { type: "string" },
    emotion: { type: "string", enum: [...EMOTIONS] },
    pose: { type: "string", enum: [...POSES] },
    setting: { type: "string", enum: [...SETTINGS] },
    time: { type: "string", enum: [...TIMES] },
    weather: { type: "string", enum: [...WEATHER] },
    props: { type: "array", items: { type: "string", enum: [...SCENE_PROPS] } },
    focus: { type: "string", enum: [...FOCUS_ICONS, "none"] },
    onScreen: { type: "array", items: { type: "string" } },
  },
} as const;

const storySchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "topic", "characters", "beats"],
  properties: {
    title: { type: "string", description: "Catchy title, max 6 words" },
    topic: { type: "string" },
    characters: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "role", "accessories", "outfitColor"],
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          role: { type: "string" },
          accessories: { type: "array", items: { type: "string", enum: [...ACCESSORIES] } },
          outfitColor: { type: "string", enum: [...OUTFIT_COLORS] },
        },
      },
    },
    beats: { type: "array", items: beatSchema },
  },
} as const;

function extractText(response: unknown): string {
  if (!response || typeof response !== "object") return "";
  const r = response as { output_text?: unknown; output?: unknown };
  if (typeof r.output_text === "string") return r.output_text;
  const parts: string[] = [];
  if (Array.isArray(r.output)) {
    for (const item of r.output) {
      if (!item || typeof item !== "object") continue;
      const content = (item as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const c of content) {
        if (c && typeof c === "object" && (c as { type?: unknown }).type === "output_text") {
          const t = (c as { text?: unknown }).text;
          if (typeof t === "string") parts.push(t);
        }
      }
    }
  }
  return parts.join("");
}

export type ScriptResult = { story: Story; error: null } | { story: null; error: string };

export const generateScript = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ topic: z.string().trim().max(160) }).parse(input),
  )
  .handler(async ({ data }): Promise<ScriptResult> => {
    const topic = data.topic;
    const ask = topic
      ? `Topic: ${topic}`
      : "Pick a surprising, little-known but true moment from world history and write about it.";
    try {
      const response = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: SYSTEM_PROMPT,
        input: `${ask}\n\nReturn the script as JSON.`,
        reasoning: { effort: "low" },
        text: {
          format: { type: "json_schema", name: "shorts_script", strict: true, schema: storySchema },
        },
      });
      const raw = extractText(response);
      if (!raw) return { story: null, error: "The script writer returned nothing. Try again." };
      const story = normalizeStory(JSON.parse(raw), topic || "A moment in history");
      if (story.beats.length < 3 || story.characters.length === 0) {
        return { story: null, error: "The script came back incomplete. Try again." };
      }
      return { story, error: null };
    } catch (err) {
      console.error("generateScript failed", err);
      if (err instanceof PaymentRequiredError)
        return { story: null, error: "AI credits ran out. Add credits to keep writing scripts." };
      if (err instanceof RateLimitError)
        return { story: null, error: "Too many requests right now. Wait a moment and try again." };
      if (err instanceof GatewayError)
        return { story: null, error: "The script writer is unavailable right now. Try again." };
      return { story: null, error: "Couldn't write the script. Please try again." };
    }
  });
