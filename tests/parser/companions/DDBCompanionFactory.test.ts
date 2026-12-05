// @vitest-environment jsdom
import DDBCompanionFactory from "../../../src/parser/companions/DDBCompanionFactory";

// Summon Plant has two printings with different forms; the table lists both and the block text
// decides which are built.
describe("DDBCompanionFactory.subTypesInBlock", () => {
  it("builds only the forms the Arcana Unleashed Plant Spirit block names", () => {
    const text = "Plant Spirit. When you cast the spell, choose Fungus, Tree, or Vine. Speed 30 ft. (Vine only) ...";
    expect(DDBCompanionFactory.subTypesInBlock("Plant Spirit", text)).toEqual(["Fungus", "Tree", "Vine"]);
  });

  it("builds only the GHPG forms when that printing comes back", () => {
    const text = "Plant Spirit. Blooming, Oaken, or Thorny. Armor Class 11 + the spell's level (Oaken)";
    expect(DDBCompanionFactory.subTypesInBlock("Plant Spirit", text)).toEqual(["Blooming", "Oaken", "Thorny"]);
  });

  it("matches whole words only and keeps the full list when the block names no form", () => {
    expect(DDBCompanionFactory.subTypesInBlock("Plant Spirit", "Treeline and vineyard scenery")).toEqual(
      ["Blooming", "Oaken", "Thorny", "Fungus", "Tree", "Vine"],
    );
    expect(DDBCompanionFactory.subTypesInBlock("Not A Multi Companion", "anything")).toEqual([]);
  });

  it("tells the two Shadow Spirit tables apart by the forms each block names", () => {
    const newer = "Shadow Spirit. Hit Points 30 (Lurker only) or 20 (Stalker only). Strike (Infiltrator Only). Bolt (Assassin Only).";
    expect(DDBCompanionFactory.subTypesInBlock("Shadow Spirit", newer)).toEqual(["Infiltrator", "Assassin"]);
    const older = "Shadow Spirit. Fury, Despair or Fear. Weight of Sorrow (Despair Only).";
    expect(DDBCompanionFactory.subTypesInBlock("Shadow Spirit", older)).toEqual(["Fury", "Despair", "Fear"]);
  });
});

/**
 * addCRSummoning merges table data onto the activity, and mergeObject replaces arrays: a creature
 * type restriction the enricher already stated (Wild Companion's fey-only familiar) has to win
 * over the table's generic options.
 */
describe("DDBCompanionFactory.addCRSummoning creature types", () => {
  const run = async (activity: Record<string, any>) => {
    const factory = { originName: "Conjure Woodland Beings", originDocument: { system: { activities: {} as Record<string, any> } }, options: {} };
    await (DDBCompanionFactory.prototype as any).addCRSummoning.call(factory, activity);
    return factory.originDocument.system.activities[activity._id];
  };

  it("keeps the creature types the activity already carries", async () => {
    const result = await run({ _id: "act0000000000001", type: "summon", creatureTypes: ["plant"] });
    expect(result.creatureTypes).toEqual(["plant"]);
    expect(result.summon.mode).toBe("cr");
    expect(result.profiles).toHaveLength(4);
  });

  it("takes the table's creature types when the activity states none", async () => {
    expect((await run({ _id: "act0000000000002", type: "summon", creatureTypes: [] })).creatureTypes).toEqual(["fey"]);
    expect((await run({ _id: "act0000000000003", type: "summon" })).creatureTypes).toEqual(["fey"]);
  });

  it("keeps the bonuses the activity already carries", async () => {
    const bonuses = { ac: "@abilities.wis.mod", hp: "@scale.vermin.greater-vigor", attackDamage: "", saveDamage: "", healing: "" };
    const result = await run({ _id: "act0000000000004", type: "summon", bonuses });
    expect(result.bonuses.ac).toBe("@abilities.wis.mod");
    expect(result.bonuses.hp).toBe("@scale.vermin.greater-vigor");
  });
});

/**
 * addCompanionsToDocuments merges the stat block's summon data over the enricher's activity. The
 * stat block only turns on the matches its wording names, so Dog & Hound's "Bonus equals your
 * Constitution modifier plus your PB" bite would lose the enricher's attack and save matching.
 */
describe("DDBCompanionFactory.addCompanionsToDocuments match flags", () => {
  const run = async (activityMatch: Record<string, any>, statBlockMatch: Record<string, any>) => {
    const originDocument = { name: "Brawler's Best Friend", system: { activities: {} as Record<string, any> } };
    const factory = {
      originName: "Brawler's Best Friend",
      originDocument,
      summons: { match: statBlockMatch, bonuses: {}, profiles: [] },
      getExistingCompendiumCompanions: async () => [],
      getExistingWorldCompanions: async () => [],
    };
    const activity = { _id: "summonHound11111", type: "summon", match: activityMatch, profiles: [], bonuses: {} };
    await (DDBCompanionFactory.prototype as any).addCompanionsToDocuments.call(factory, [], activity);
    return originDocument.system.activities.summonHound11111.match;
  };

  it("keeps the enricher's attack and save matching and its ability", async () => {
    const match = await run(
      { proficiency: true, attacks: true, saves: true, ability: "con", disposition: true },
      { proficiency: false, attacks: false, saves: false, disposition: true },
    );
    expect(match).toEqual({ proficiency: true, attacks: true, saves: true, ability: "con", disposition: true });
  });

  it("still lets the stat block turn on a match the enricher left off", async () => {
    const match = await run(
      { proficiency: true, attacks: true, saves: false },
      { proficiency: false, attacks: true, saves: true, disposition: true },
    );
    expect(match).toMatchObject({ proficiency: true, attacks: true, saves: true });
  });
});
