import { describe, expect, it } from "vitest";

import { assignSlots, buildCharacter } from "./characters";
import { normalizeStory } from "./story";
import { timeWords } from "./timing";

describe("context-aware costumes", () => {
  it("gives a Roman general a helmet and a cape", () => {
    const c = buildCharacter({ id: "g", name: "Marcus", role: "Roman general" });
    expect(c.headwear).toBe("roman-helmet");
    expect(c.bodywear).toBe("cape");
  });

  it("gives a scientist glasses and a lab coat", () => {
    const c = buildCharacter({ id: "s", name: "Dr. Lee", role: "scientist" });
    expect(c.facewear).toContain("glasses");
    expect(c.bodywear).toBe("lab-coat");
  });

  it("keeps AI-picked accessories ahead of inferred ones", () => {
    const c = buildCharacter({ id: "p", name: "Anne", role: "pirate", accessories: ["crown"] });
    expect(c.headwear).toBe("crown");
    expect(c.facewear).toContain("eyepatch");
  });

  it("allows only one hat, one outfit and two held items", () => {
    const s = assignSlots(["crown", "top-hat", "toga", "cape", "sword", "shield", "flag"]);
    expect(s.headwear).toBe("crown");
    expect(s.bodywear).toBe("toga");
    expect(s.held).toEqual(["sword", "shield"]);
  });
});

describe("script normalising", () => {
  it("puts the speaking character on screen and marks hook and call to action", () => {
    const story = normalizeStory(
      {
        title: "Test",
        characters: [{ id: "caesar", name: "Caesar", role: "Roman general", accessories: [] }],
        beats: [
          { speaker: "narrator", text: "One.", onScreen: [] },
          { speaker: "caesar", text: "Two.", onScreen: [] },
          { speaker: "narrator", text: "Three.", onScreen: ["caesar"] },
        ],
      },
      "fallback",
    );
    expect(story.beats[1]?.onScreen).toEqual(["caesar"]);
    expect(story.beats[0]?.section).toBe("hook");
    expect(story.beats[2]?.section).toBe("cta");
  });
});

describe("word timing", () => {
  it("spreads words across the spoken line in order", () => {
    const words = timeWords("Rome fell, eventually.", 1, 3);
    expect(words).toHaveLength(3);
    expect(words[0]?.start).toBe(1);
    expect(words[2]?.end).toBeCloseTo(3, 5);
    // a comma after "fell," leaves a short pause before the next word
    expect(words[2]!.start).toBeGreaterThan(words[1]!.end);
  });
});
