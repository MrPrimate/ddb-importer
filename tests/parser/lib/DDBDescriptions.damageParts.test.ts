// @vitest-environment jsdom
import DDBDescriptions from "../../../src/parser/lib/DDBDescriptions";

// =============================================================================
// parseDamageParts - lifted verbatim out of DDBItem so a per-section scan and
// the whole-description scan stay one implementation.
// =============================================================================
describe("DDBDescriptions.parseDamageParts", () => {
  it("reads a save's damage as the main part", () => {
    const { parts, otherParts } = DDBDescriptions.parseDamageParts(
      "<p>make a DC 15 Constitution saving throw, taking 22 (4d10) cold damage on a failed save.</p>",
    );

    expect(otherParts).toHaveLength(0);
    expect(parts).toHaveLength(1);
    expect(parts[0].number).toBe(4);
    expect(parts[0].denomination).toBe(10);
    expect(parts[0].types).toEqual(["cold"]);
  });

  it("splits an ongoing start-of-turn tick into otherParts", () => {
    const { parts, otherParts } = DDBDescriptions.parseDamageParts(
      "taking 22 (4d10) acid damage on a failed save. A creature takes 11 (2d10) acid damage at the start of each of its turns.",
    );

    expect(parts).toHaveLength(1);
    expect(otherParts).toHaveLength(1);
    expect(otherParts[0].number).toBe(2);
  });

  it("returns nothing for text with no damage", () => {
    expect(DDBDescriptions.parseDamageParts("A perfectly ordinary hat.")).toEqual({ parts: [], otherParts: [] });
  });

  it("keeps a second type joined by plus on the same failed save", () => {
    const { parts, otherParts } = DDBDescriptions.parseDamageParts(
      "Each creature in that area must make a DC 15 Dexterity saving throw, taking 9 (2d8) fire damage plus 9 (2d8) thunder damage on a failed save, or half as much damage on a successful one.",
    );

    expect(otherParts).toHaveLength(0);
    expect(parts.map((part) => part.types)).toEqual([["fire"], ["thunder"]]);
  });
});

// =============================================================================
// Damage aimed at objects, and each save's own damage in text naming several
// =============================================================================
describe("DDBDescriptions object damage and per-save damage", () => {
  it("ignores damage dealt to structures or objects", () => {
    const { parts } = DDBDescriptions.parseDamageParts(
      "<p>The blast deals 50 fire damage to all structures in the area. Each creature must make a DC 14 Dexterity saving throw, taking 9 (2d8) fire damage on a failed save.</p>",
    );
    expect(parts.map((part) => `${part.number}d${part.denomination}`)).toEqual(["2d8"]);
  });

  it.each([
    ["Unattended objects in the cone take 13 (3d8) acid damage."],
    ["Each structure and loose object in the area that isn't worn or carried takes 13 (3d8) acid damage plus 4 (1d8) force damage."],
    ["During the charge, objects not worn or carried by a creature take 13 (3d8) acid damage."],
  ])("ignores damage a sentence about objects says they take: %s", (objects) => {
    const { parts } = DDBDescriptions.parseDamageParts(
      `<p>Each creature in a 30-foot cone must make a DC 14 Dexterity saving throw, taking 9 (2d8) acid damage on a failed save. ${objects}</p>`,
    );
    expect(parts.map((part) => `${part.number}d${part.denomination}`)).toEqual(["2d8"]);
  });

  it.each([
    ["If it ends its turn inside an object, it takes 5 (1d10) force damage."],
    ["The animated object has a +4 bonus to hit and deals 5 (1d10) bludgeoning damage on a hit."],
    ["Each creature and object in the area takes 5 (1d10) force damage."],
    ["If the flung object hits a wall, the object and what it hits each take 5 (1d10) bludgeoning damage."],
    ["The object and anything it lands on take 5 (1d10) bludgeoning damage."],
    ["The object and whatever lies beneath it take 5 (1d10) bludgeoning damage."],
  ])("keeps damage a creature takes from a sentence naming objects: %s", (text) => {
    const { parts } = DDBDescriptions.parseDamageParts(`<p>${text}</p>`);
    expect(parts.map((part) => `${part.number}d${part.denomination}`)).toEqual(["1d10"]);
  });

  it("reads each save's damage from its own sentences, bounded by the paragraph", () => {
    const html = [
      "<p>Each creature must succeed on a DC 14 Wisdom saving throw or be frightened. A creature near the rubble must make a DC 14 Dexterity saving throw, taking 7 (2d6) bludgeoning damage on a failed save.</p>",
      "<p><strong>Next Effect.</strong> Stones fall for 9 (2d8) damage. Each creature must succeed on a DC 14 Strength saving throw or be knocked prone.</p>",
    ].join("");
    const texts = DDBDescriptions.saveDamageTexts(html);
    const damage = (key: string) => DDBDescriptions.saveOwnDamageParts(texts.get(key) ?? "")
      .map((part) => `${part.number}d${part.denomination}`);
    expect(damage("|14|wis")).toEqual([]);
    expect(damage("|14|dex")).toEqual(["2d6"]);
    // the next paragraph's damage comes before its own save and belongs to neither
    expect(damage("|14|str")).toEqual([]);
  });

  it("falls back to a save's start-of-turn damage when it deals nothing on the failed save", () => {
    const text = "DC 15 Dexterity saving throw or be swallowed. A swallowed creature takes 10 (3d6) acid damage at the start of each of the monster's turns.";
    expect(DDBDescriptions.saveOwnDamageParts(text).map((part) => `${part.number}d${part.denomination}`)).toEqual(["3d6"]);
  });
});

describe("DDBDescriptions.saveScopes", () => {
  it("splits each save's sentence from the lead-in since the previous save", () => {
    const scopes = DDBDescriptions.saveScopes(
      "<p>A cloud fills a 20-foot-radius sphere. It spreads around corners. Each creature in it must make a DC 15 Constitution saving throw. "
      + "The ceiling collapses above one creature. The creature must succeed on a DC 15 Dexterity saving throw or be buried.</p>",
    );
    expect(scopes.get("|15|con")).toEqual({
      sentence: "Each creature in it must make a DC 15 Constitution saving throw.",
      lead: ["A cloud fills a 20-foot-radius sphere.", "It spreads around corners."],
    });
    expect(scopes.get("|15|dex")).toEqual({
      sentence: "The creature must succeed on a DC 15 Dexterity saving throw or be buried.",
      lead: ["The ceiling collapses above one creature."],
    });
  });
});

describe("DDBDescriptions.saveScopes introductions", () => {
  it("leads each save paragraph after a paragraph ending in a colon", () => {
    const scopes = DDBDescriptions.saveScopes(
      "<p>The device bursts. All creatures within 30 feet of it suffer the following effects:</p>"
      + "<p>Each creature must make a DC 14 Dexterity saving throw, taking 2d6 fire damage on a failed save.</p>"
      + "<p>Each creature must make a DC 14 Constitution saving throw or be deafened.</p>"
      + "<p>Unrelated text.</p><p>A creature must make a DC 14 Wisdom saving throw.</p>",
    );
    const intro = ["The device bursts.", "All creatures within 30 feet of it suffer the following effects:"];
    expect(scopes.get("|14|dex")?.lead).toEqual(intro);
    expect(scopes.get("|14|con")?.lead).toEqual(intro);
    expect(scopes.get("|14|wis")?.lead).toEqual([]);
  });
});

describe("DDBDescriptions.saveRiderDamageParts", () => {
  const dice = (parts: I5eDamagePart[] | null) => parts?.map((part) => `${part.number}d${part.denomination}`) ?? null;
  const save = (ability: string, formula: string) => ({ ability: [ability], dc: { calculation: "", formula } });

  it("reads the save's own damage, not the hit's extra damage before it", () => {
    const html = "<p>When you hit a giant, it takes an extra 2d6 damage and must succeed on a DC 15 Strength saving throw or fall prone.</p>";
    expect(dice(DDBDescriptions.saveRiderDamageParts(html, save("str", "15")))).toEqual([]);
  });

  it("counts damage earlier in the sentence when the sentence ties it to the save", () => {
    const html = "<p>A cone of frost blasts out, dealing 9d8 cold damage to each creature that fails a DC 18 Constitution saving throw, or half as much on a success.</p>";
    expect(dice(DDBDescriptions.saveRiderDamageParts(html, save("con", "18")))).toEqual(["9d8"]);
  });

  it("reads damage that follows the save", () => {
    const html = "<p>The target must make a DC 15 Constitution saving throw, taking 2d10 poison damage on a failed save.</p>";
    expect(dice(DDBDescriptions.saveRiderDamageParts(html, save("con", "15")))).toEqual(["2d10"]);
    expect(DDBDescriptions.saveRiderDamageParts(html, save("dex", "12"))).toBeNull();
  });
});

describe("DDBDescriptions.saveRiderOutcome", () => {
  const save = (ability: string, formula: string) => ({ ability: [ability], dc: { calculation: "", formula } });

  it("splits the failure from the success and ends at an ongoing-damage sentence", () => {
    const html = "<p>The target must succeed on a DC 13 Constitution saving throw or take 2d4 poison damage and have the Poisoned condition. "
      + "On a successful save, it takes half as much damage. The poisoned target takes 1d4 poison damage at the start of each of its turns.</p>";
    const outcome = DDBDescriptions.saveRiderOutcome(html, save("con", "13"))!;
    expect(outcome.failure).toContain("Poisoned condition");
    expect(outcome.success).toContain("half as much");
    expect(outcome.half).toBe(true);
    expect(outcome.failure).not.toContain("start of each");
    expect(DDBDescriptions.saveRiderDamageParts(html, save("con", "13"))?.map((part) => part.number)).toEqual([2]);
  });

  it("finds a save whose DC is written as a sum", () => {
    const html = "<p>You swing the chain. The target must succeed on a Dexterity saving throw (DC 10 plus your Proficiency Bonus) or have the Grappled condition.</p>";
    const outcome = DDBDescriptions.saveRiderOutcome(html, { ability: ["dex"], dc: { calculation: "", formula: "10 + @prof" } })!;
    expect(outcome.failure).toContain("Grappled");
    expect(outcome.lead).toBe("You swing the chain.");
    expect(outcome.half).toBe(false);
  });

  it("keeps a following outcome sentence and gives no damage to a success that takes none", () => {
    const html = "<p>Each creature in a 15-foot cone must make a DC 14 Dexterity saving throw. A creature takes 3d6 poison damage on a failed save.</p>";
    const outcome = DDBDescriptions.saveRiderOutcome(html, save("dex", "14"))!;
    expect(outcome.failure).toContain("3d6");
    expect(outcome.half).toBe(false);
  });
});
