import { describe, expect, it } from "vitest";

import { buildCharacter } from "./characters";
import { dressBeat, inferFocus, inferWeather } from "./props";
import { normalizeStory } from "./story";

describe("story-matched scene dressing", () => {
  it("shows an apple icon when the line mentions an apple", () => {
    expect(inferFocus("An apple fell on Newton's head")).toBe("apple");
  });

  it("turns a storm in the line into stormy weather", () => {
    expect(inferWeather("A huge storm wrecked the Spanish fleet")).toBe("storm");
  });

  it("keeps the AI's object picks first and fills the rest from the place", () => {
    const d = dressBeat({ setting: "battlefield", props: ["horse"] }, "They waited.", "");
    expect(d.props[0]).toBe("horse");
    expect(d.props).toContain("cannon");
  });

  it("guesses the place from the story topic when the AI gives none", () => {
    const d = dressBeat({}, "He built something huge.", "Ancient Egypt pharaohs");
    expect(d.setting).toBe("pyramids");
  });

  it("drops objects and icons that are not on the list", () => {
    const d = dressBeat({ setting: "ocean", props: ["spaceship"], focus: "unicorn", weather: "lava" }, "Ahoy.", "");
    expect(d.props).not.toContain("spaceship");
    expect(d.focus).toBeNull();
    expect(d.weather).toBe("clear");
  });

  it("dresses plain extras in the story's era", () => {
    const c = buildCharacter({ id: "x", name: "Bob", role: "farmer", storyContext: "Samurai in feudal Japan" });
    expect(c.headwear).toBe("samurai-helmet");
  });

  it("does not override a character who already has a costume", () => {
    const c = buildCharacter({ id: "x", name: "Ada", role: "scientist", storyContext: "Pirates" });
    expect(c.bodywear).toBe("lab-coat");
    expect(c.headwear).toBeNull();
  });

  it("gives every normalised beat time, weather and objects", () => {
    const story = normalizeStory(
      {
        title: "Night raid",
        characters: [{ id: "a", name: "A", role: "viking" }],
        beats: [{ speaker: "narrator", text: "At midnight the vikings burned the town.", setting: "village" }],
      },
      "Vikings",
    );
    const b = story.beats[0]!;
    expect(b.time).toBe("night");
    expect(b.weather).toBe("embers");
    expect(b.props.length).toBeGreaterThan(0);
  });
});
