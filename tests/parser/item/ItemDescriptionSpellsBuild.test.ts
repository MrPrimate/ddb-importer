// @vitest-environment jsdom
/**
 * Items DDB ships without their spells get cast activities read from the description
 * (DDBItem #addDescriptionItemSpells), built on real DDB payloads from the private audit fixture
 * submodule (tests/audit/fixtures/items) with no item spells supplied. Skips when the submodule is
 * not populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// Non-literal specifier on purpose: the harness lives in the private submodule, and a literal
// path makes `tsc` resolve it, which fails on CI checkouts where tests/audit is empty.
const HARNESS_MODULE = "../../audit/_classAuditHarness";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const STAFF_OF_FIRE_2014 = "112130694:4761";
const WAND_OF_BINDING_2014 = "112130694:4788";
const BREASTPLATE_OF_BALANCE = "112130694:7526630";
const DEMONOMICON_2014 = "112130694:2407504";
const GLOVES_OF_MIMICRY = "112130694:9445167";
const BLACKRAZOR_2024 = "112130694:9228360";
const BLACKRAZOR_2014 = "112130694:5429";
const WAVE_2024 = "112130694:9229198";
const RING_OF_SHOOTING_STARS_2024 = "112130694:9228968";
const BOOK_OF_VILE_DARKNESS_2024 = "112130694:9228364";
const CROWN_OF_DEEP_WINTER = "112130694:11396508";
const CUBE_OF_FORCE_2024 = "112130694:9228411";
const DRIFTGLOBE_2024 = "112130694:9228521";
const TOME_OF_LIVING_MEMORIES_VERY_RARE = "112130694:9787876";
const WAVE_2014 = "112130694:5431";
const EYE_OF_DENDALLEN = "112130694:11396648";
const WAND_OF_FIREBALLS_2014 = "112130694:4791";
const WAND_OF_STARS = "112130694:9445592";
const HELM_OF_TELEPATHY_2024 = "112130694:9228721";
const WAND_OF_NECROSIS = "112130694:9445590";
const ELEMENTAL_GEM_BLUE_SAPPHIRE_2014 = "112130694:4630";
const CHRONAL_SPHERE = "112130694:9445048";
const GATEWAY_RING = "112130694:9445152";
const HIDE_OF_THE_BRIMSTONE_BEHEMOTH = "112130694:10241346";
const MAROTTE_OF_THE_LORD_OF_FOOLS_3 = "112130694:10241365";
const MASK_OF_LETHICA_NIGHTBORNE_1 = "112130694:10241367";
const MASK_OF_LETHICA_NIGHTBORNE_3 = "112130694:10241369";
const VEIL_OF_THE_WEEPING_WIDOW_3 = "112130694:10241411";
const CROWN_OF_THE_BARROW_KING_1 = "112130694:10241325";
const LANTERN_OF_THE_CHAINED_REAPER_3 = "112130694:10241360";
const MASK_OF_LETHICA_NIGHTBORNE_2 = "112130694:10241368";
const CHIME_OF_OPENING_2024 = "112130694:9228405";
const HARP_OF_GILDED_PLENTY = "112130694:7102422";
const WANTED = [
  STAFF_OF_FIRE_2014, WAND_OF_BINDING_2014, BREASTPLATE_OF_BALANCE, DEMONOMICON_2014, GLOVES_OF_MIMICRY,
  BLACKRAZOR_2024, BLACKRAZOR_2014, WAVE_2024, RING_OF_SHOOTING_STARS_2024, BOOK_OF_VILE_DARKNESS_2024, CROWN_OF_DEEP_WINTER,
  CUBE_OF_FORCE_2024, DRIFTGLOBE_2024, TOME_OF_LIVING_MEMORIES_VERY_RARE, WAVE_2014, EYE_OF_DENDALLEN,
  WAND_OF_FIREBALLS_2014, WAND_OF_STARS, HELM_OF_TELEPATHY_2024, WAND_OF_NECROSIS, ELEMENTAL_GEM_BLUE_SAPPHIRE_2014,
  CHRONAL_SPHERE, GATEWAY_RING, HIDE_OF_THE_BRIMSTONE_BEHEMOTH, MAROTTE_OF_THE_LORD_OF_FOOLS_3,
  MASK_OF_LETHICA_NIGHTBORNE_1, MASK_OF_LETHICA_NIGHTBORNE_3, VEIL_OF_THE_WEEPING_WIDOW_3,
  CROWN_OF_THE_BARROW_KING_1, LANTERN_OF_THE_CHAINED_REAPER_3, MASK_OF_LETHICA_NIGHTBORNE_2, CHIME_OF_OPENING_2024,
  HARP_OF_GILDED_PLENTY,
];

// each spell's level, which the live spell index carries (DDBItem.prepareSpellCompendiumIndex) and
// which decides whether an uncosted spell is an at-will cantrip
const SPELL_LEVELS: Record<string, number> = {
  "Burning Hands": 1, "Fireball": 3, "Wall of Fire": 4, "Hold Monster": 5, "Hold Person": 2, "Lesser Restoration": 2,
  "Tasha's Hideous Laughter": 1, "Magic Circle": 3, "Magic Jar": 6, "Planar Ally": 6, "Planar Binding": 5,
  "Plane Shift": 7, "Summon Fiend": 6, "Mage Hand": 0, "Bigby's Hand": 5, "Haste": 3, "Dominate Beast": 4,
  "Globe of Invulnerability": 6, "Dancing Lights": 0, "Light": 0, "Faerie Fire": 1, "Animate Dead": 3,
  "Circle of Death": 6, "Dominate Monster": 8, "Finger of Death": 7, "Fire Shield": 4, "Mage Armor": 1, "Shield": 1,
  "Leomund's Tiny Hut": 3, "Mordenkainen's Private Sanctum": 4, "Otiluke's Resilient Sphere": 4, "Wall of Force": 5,
  "Daylight": 3, "Guidance": 0, "See Invisibility": 2, "Find Familiar": 1, "Color Spray": 1, "Magic Missile": 1,
  "Hypnotic Pattern": 3, "Prestidigitation": 0, "Detect Thoughts": 2, "Suggestion": 2, "Inflict Wounds": 1,
  "Blight": 4, "Ray of Enfeeblement": 2, "Conjure Elemental": 5, "Slow": 3, "Gate": 9, "Fear": 3, "Darkness": 2,
  "Modify Memory": 5, "False Life": 1, "Mass Suggestion": 6, "Scorching Ray": 2, "Detect Magic": 1, "Knock": 2,
  "Calm Emotions": 2, "Heroes' Feast": 6,
};
const SPELL_NAMES = Object.keys(SPELL_LEVELS);

function fixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

/** Pull the first fixture definition for each wanted definition key. */
function findDefinitions(): Map<string, any> {
  const found = new Map<string, any>();
  const files = fs.readdirSync(FIXTURE_DIR).filter((f) => f.endsWith(".json")).sort();
  for (const file of files) {
    if (found.size === WANTED.length) break;
    const payload = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8"));
    for (const item of payload.data?.items ?? []) {
      if (WANTED.includes(item.definitionKey) && !found.has(item.definitionKey)) found.set(item.definitionKey, item);
    }
  }
  return found;
}

describe.skipIf(!fixturesPresent())("item spells read from the description", () => {
  const docs = new Map<string, any>();
  let characterDocs = new Map<string, any>();
  let leftover: any[] = [];

  // the same fixture items imported as a munch (compendium) or onto a character
  const importItems = async (compendium: boolean): Promise<{ built: Map<string, any>; itemSpells: any[] }> => {
    const { default: DDBCharacter } = await import("../../../src/parser/DDBCharacter");
    const { SystemHelpers } = await import("../../../src/parser/lib/_module");
    const inventory = [...findDefinitions().values()].map((definition, index) => ({
      chargesUsed: 0,
      definitionId: 0,
      definitionTypeId: 0,
      displayAsAttack: null,
      entityTypeId: definition.entityTypeId,
      equipped: false,
      id: index + 1,
      isAttuned: false,
      quantity: 1,
      definition,
      limitedUse: null,
    }));
    const ddbCharacter = new DDBCharacter();
    ddbCharacter.raw.character = {
      system: SystemHelpers.getTemplate("character"),
      type: "character",
      name: "",
      flags: {
        ddbimporter: {
          compendium,
          dndbeyond: {
            effectAbilities: {},
            totalLevels: 0,
            proficiencies: [],
            proficienciesIncludingEffects: [],
            characterValues: [],
          },
        },
      },
    } as any;
    ddbCharacter.source = {
      success: true,
      ddb: {
        character: {
          classes: [],
          race: { racialTraits: [] },
          characterValues: [],
          inventory,
          customItems: null,
          options: { class: [], race: [], feat: [] },
          spells: { item: [] },
          modifiers: { race: [], class: [], background: [], feat: [], item: [], condition: [] },
          feats: [],
        },
      },
    } as any;
    ddbCharacter.raw.itemSpells = [];
    const built = new Map<string, any>();
    for (const doc of await ddbCharacter.getInventory()) {
      built.set(`${doc.flags?.ddbimporter?.entityTypeId}:${doc.flags?.ddbimporter?.definitionId}`, doc);
    }
    return { built, itemSpells: ddbCharacter.raw.itemSpells };
  };

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellNames: SPELL_NAMES, spellIndex: true, spellLevels: SPELL_LEVELS });
    await harness.setupClassAuditEnvironment();

    const munch = await importItems(true);
    for (const [key, doc] of munch.built) docs.set(key, doc);
    leftover = munch.itemSpells;
    characterDocs = (await importItems(false)).built;
  }, 120_000);

  const activities = (id: string): any[] => {
    const doc = docs.get(id);
    expect(doc, `fixture item ${id}`).toBeDefined();
    return Object.values(doc.system.activities);
  };
  const casts = (id: string): any[] => activities(id).filter((activity: any) => activity.type === "cast");
  // casts are named "Spell (Item)", as DDB's own item spells are
  const spellName = (cast: any): string => cast.name.replace(/\s*\(.*\)\s*$/, "");
  const castSummary = (id: string) => casts(id).map((cast) => ({
    name: spellName(cast),
    uuid: cast.spell.uuid,
    charges: cast.consumption.targets.map((target: any) => `${target.type}:${target.value}`),
    save: cast.spell.challenge.save ?? null,
    attack: cast.spell.challenge.attack ?? null,
  }));

  it("reads no cast of a spell the enricher ignores: the elemental gem's summon is its conjure elemental", () => {
    expect(casts(ELEMENTAL_GEM_BLUE_SAPPHIRE_2014)).toEqual([]);
    expect(activities(ELEMENTAL_GEM_BLUE_SAPPHIRE_2014).map((activity: any) => activity.type)).toContain("summon");
  });

  it("casts the Staff of Fire's spells from its inline list, each for its own charge cost", () => {
    expect(castSummary(STAFF_OF_FIRE_2014)).toEqual([
      expect.objectContaining({ name: "Burning Hands", charges: ["itemUses:1"] }),
      expect.objectContaining({ name: "Fireball", charges: ["itemUses:3"] }),
      expect.objectContaining({ name: "Wall of Fire", charges: ["itemUses:4"] }),
    ]);
  });

  it("names each cast after the spell and the item, as DDB's item spells are", () => {
    expect(casts(STAFF_OF_FIRE_2014).map((cast) => cast.name)).toEqual([
      "Burning Hands (Staff of Fire)", "Fireball (Staff of Fire)", "Wall of Fire (Staff of Fire)",
    ]);
  });

  it("links a 2014 item's casts to the 2014 spells", () => {
    for (const cast of casts(STAFF_OF_FIRE_2014)) {
      expect(cast.spell.uuid).toMatch(/\.audspl2014\d+$/);
    }
  });

  it("gives the Wand of Binding's casts the wand's save DC", () => {
    expect(castSummary(WAND_OF_BINDING_2014)).toEqual([
      expect.objectContaining({ name: "Hold Monster", charges: ["itemUses:5"], save: "17" }),
      expect.objectContaining({ name: "Hold Person", charges: ["itemUses:2"], save: "17" }),
    ]);
  });

  it("gives the Wand of Necrosis's casts the wand's save DC and fixed attack bonus", () => {
    expect(castSummary(WAND_OF_NECROSIS)).toContainEqual(
      expect.objectContaining({ name: "Inflict Wounds", save: "15", attack: "7" }),
    );
  });

  it("builds one Lesser Restoration on the Breastplate of Balance", () => {
    const restoration = casts(BREASTPLATE_OF_BALANCE).filter((cast) => (/Lesser Restoration/).test(cast.name));
    expect(restoration).toHaveLength(1);
    expect(restoration[0].consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "2" })]);
    expect(restoration[0].activation.type).toBe("bonus");
  });

  it("keeps the Demonomicon's charges, the free spell spending none", () => {
    expect(docs.get(DEMONOMICON_2014).system.uses.max).toBe("8");
    const byName = Object.fromEntries(casts(DEMONOMICON_2014).map((cast) => [spellName(cast), cast.consumption.targets]));
    expect(byName["Tasha's Hideous Laughter"]).toEqual([]);
    expect(byName["Magic Jar"]).toEqual([expect.objectContaining({ type: "itemUses", value: "3" })]);
  });

  it("keeps the Gloves of Mimicry's charge pool for Pinch, Mage Hand at will and arcane hand once a day", () => {
    const doc = docs.get(GLOVES_OF_MIMICRY);
    expect(doc.system.uses.max).toBe("5");
    const pinch = Object.values(doc.system.activities).find((activity: any) => activity.name === "Pinch") as any;
    expect(pinch.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses" })]);
    expect(castSummary(GLOVES_OF_MIMICRY)).toEqual([
      expect.objectContaining({ name: "Mage Hand", charges: [] }),
      expect.objectContaining({ name: "Bigby's Hand", charges: ["activityUses:1"] }),
    ]);
  });

  it("gives one-off casts a single use that never recovers, kept across a re-import", () => {
    for (const id of [CHRONAL_SPHERE, GATEWAY_RING]) {
      expect(casts(id).length).toBeGreaterThan(0);
      for (const cast of casts(id)) {
        expect(cast.uses).toMatchObject({ max: "1", recovery: [] });
        expect(cast.consumption.targets.map((target: any) => target.type)).toEqual(["activityUses"]);
      }
      expect(docs.get(id).flags.ddbimporter.retainActivityUseSpent).toBe(true);
    }
    expect(casts(CHRONAL_SPHERE).map(spellName).sort()).toEqual(["Haste", "Slow"]);
  });

  it("gives each property of a tiered item its own printed count and reset, and leaves an unlimited one free", () => {
    const cast = (id: string, name: string) => casts(id).find((entry) => spellName(entry) === name);
    expect(cast(HIDE_OF_THE_BRIMSTONE_BEHEMOTH, "Fear").uses).toMatchObject({ max: "3", recovery: [expect.objectContaining({ period: "dusk" })] });
    expect(cast(MASK_OF_LETHICA_NIGHTBORNE_1, "Darkness").uses).toMatchObject({ max: "2", recovery: [expect.objectContaining({ period: "dusk" })] });
    expect(cast(MASK_OF_LETHICA_NIGHTBORNE_3, "Darkness").uses).toMatchObject({ max: "4" });
    expect(cast(MASK_OF_LETHICA_NIGHTBORNE_3, "Modify Memory").uses).toMatchObject({ max: "1", recovery: [expect.objectContaining({ period: "dusk" })] });
    for (const [id, name] of [[MAROTTE_OF_THE_LORD_OF_FOOLS_3, "False Life"], [VEIL_OF_THE_WEEPING_WIDOW_3, "Detect Thoughts"]]) {
      const free = cast(id, name);
      expect(free, name).toBeDefined();
      expect(free.consumption.targets).toEqual([]);
      expect(free.uses?.max ?? "").toBe("");
    }
    expect(cast(MAROTTE_OF_THE_LORD_OF_FOOLS_3, "Mass Suggestion").uses).toMatchObject({ max: "1", recovery: [expect.objectContaining({ period: "dusk" })] });
  });

  it("moves a lone spell's printed count off the item, so the item's other properties spend nothing", () => {
    const cast = (id: string, name: string) => casts(id).find((entry) => spellName(entry) === name);
    expect(cast(CROWN_OF_THE_BARROW_KING_1, "Animate Dead").uses).toMatchObject({ max: "3", recovery: [expect.objectContaining({ period: "dusk" })] });
    for (const [id, name, max] of [[LANTERN_OF_THE_CHAINED_REAPER_3, "Scorching Ray", "3"], [MASK_OF_LETHICA_NIGHTBORNE_2, "Darkness", "4"]]) {
      const doc = docs.get(id);
      expect(doc.system.uses?.max ?? "", name).toBe("");
      expect(cast(id, name).uses).toMatchObject({ max, recovery: [expect.objectContaining({ period: "dusk" })] });
      for (const activity of activities(id)) {
        expect(activity.consumption?.targets ?? [], `${name}: ${activity.name}`).not.toContainEqual(expect.objectContaining({ type: "itemUses", target: "" }));
      }
    }
    expect(cast(LANTERN_OF_THE_CHAINED_REAPER_3, "Detect Magic").consumption.targets).toEqual([]);
  });

  it("gives a character import the munch's pool and cast costs when DDB sends no limitedUse", () => {
    const shape = (doc: any) => ({
      uses: { max: String(doc.system.uses?.max ?? ""), recovery: doc.system.uses?.recovery ?? [] },
      activities: Object.values(doc.system.activities ?? {}).map((activity: any) => ({
        name: activity.name,
        type: activity.type,
        consumption: (activity.consumption?.targets ?? []).map((target: any) => `${target.type}:${target.value}`),
        uses: activity.uses?.max ? { max: activity.uses.max, recovery: activity.uses.recovery } : null,
      })),
    });
    expect(characterDocs.size).toBe(docs.size);
    for (const [key, doc] of docs) {
      expect(shape(characterDocs.get(key)), doc.name).toEqual(shape(doc));
    }
    expect(characterDocs.get(STAFF_OF_FIRE_2014).system.uses.max).toBe("10");
  });

  it("keeps a count with no reset the cast reads on the item, spent by the cast", () => {
    for (const [id, name, max] of [[CHIME_OF_OPENING_2024, "Knock", "10"], [HARP_OF_GILDED_PLENTY, "Calm Emotions", "5"]]) {
      expect(docs.get(id)?.system.uses.max, name).toBe(max);
      const spell = casts(id).find((entry) => spellName(entry) === name);
      expect(spell, name).toBeDefined();
      expect(spell.consumption.targets, name).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
    }
  });

  it("gives Blackrazor's Haste its once-a-day use", () => {
    expect(castSummary(BLACKRAZOR_2024)).toEqual([expect.objectContaining({ name: "Haste", charges: ["activityUses:1"] })]);
    // the 2014 printing says "once per day"
    expect(castSummary(BLACKRAZOR_2014)).toEqual([expect.objectContaining({ name: "Haste", charges: ["activityUses:1"] })]);
    expect(casts(BLACKRAZOR_2014)[0].uses.recovery).toEqual([expect.objectContaining({ period: "day" })]);
  });

  it("casts Wave's once-a-day Globe of Invulnerability from its own use, not the charges", () => {
    expect(docs.get(WAVE_2024).system.uses.max).toBe("3");
    const globe = casts(WAVE_2024).find((cast) => spellName(cast) === "Globe of Invulnerability");
    expect(globe.consumption.targets).toEqual([expect.objectContaining({ type: "activityUses", value: "1" })]);
    expect(globe.uses).toEqual(expect.objectContaining({ max: "1", recovery: [expect.objectContaining({ period: "dawn" })] }));
    expect(globe.spell.level).toBe(9);
    const dominate = casts(WAVE_2024).find((cast) => spellName(cast) === "Dominate Beast");
    expect(dominate.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("leaves the Ring of Shooting Stars' cantrips at will beside its charges", () => {
    const byName = Object.fromEntries(casts(RING_OF_SHOOTING_STARS_2024).map((cast) => [spellName(cast), cast.consumption.targets]));
    expect(byName["Light"]).toEqual([]);
    expect(byName["Dancing Lights"]).toEqual([]);
    expect(byName["Faerie Fire"]).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("casts each of the Book of Vile Darkness's spells once per dawn", () => {
    for (const cast of casts(BOOK_OF_VILE_DARKNESS_2024)) {
      expect(cast.consumption.targets, spellName(cast)).toEqual([expect.objectContaining({ type: "activityUses", value: "1" })]);
      expect(cast.uses, spellName(cast)).toEqual(expect.objectContaining({ max: "1", recovery: [expect.objectContaining({ period: "dawn" })] }));
    }
    expect(casts(BOOK_OF_VILE_DARKNESS_2024).map(spellName).sort()).toEqual(["Animate Dead", "Circle of Death", "Dominate Monster", "Finger of Death"]);
  });

  it("casts the Crown of Deep Winter's Fire Shield once per dawn", () => {
    const [shield] = casts(CROWN_OF_DEEP_WINTER);
    expect(spellName(shield)).toBe("Fire Shield");
    expect(shield.uses).toEqual(expect.objectContaining({ max: "1", recovery: [expect.objectContaining({ period: "dawn" })] }));
    const property = activities(CROWN_OF_DEEP_WINTER).find((activity: any) => activity.type !== "cast");
    expect(property.uses.recovery).toEqual([expect.objectContaining({ period: "sr" })]);
  });

  it("reads the Cube of Force's faces table, which no sentence leads into", () => {
    expect(castSummary(CUBE_OF_FORCE_2024).map(({ name, charges }) => [name, charges])).toEqual([
      ["Mage Armor", ["itemUses:1"]],
      ["Shield", ["itemUses:1"]],
      ["Leomund's Tiny Hut", ["itemUses:3"]],
      ["Mordenkainen's Private Sanctum", ["itemUses:4"]],
      ["Otiluke's Resilient Sphere", ["itemUses:4"]],
      ["Wall of Force", ["itemUses:5"]],
    ]);
  });

  it("gives the Driftglobe its Light at will and Daylight once per dawn", () => {
    const summary = Object.fromEntries(castSummary(DRIFTGLOBE_2024).map(({ name, charges }) => [name, charges]));
    expect(summary).toEqual({ Light: [], Daylight: ["activityUses:1"] });
  });

  it("casts the guidance cantrip the Tome of Living Memories lets you know at will", () => {
    const guidance = castSummary(TOME_OF_LIVING_MEMORIES_VERY_RARE).find(({ name }) => name === "Guidance");
    expect(guidance?.charges).toEqual([]);
  });

  it("gives the 2014 Wave the trident of fish command's Dominate Beast on its own 3 uses, beside the cube's 36 charges", () => {
    expect(docs.get(WAVE_2014).system.uses).toEqual(expect.objectContaining({
      max: "36",
      recovery: [expect.objectContaining({ period: "dawn", type: "formula", formula: "1d20" })],
    }));
    expect(castSummary(WAVE_2014)).toEqual([
      expect.objectContaining({ name: "Dominate Beast", charges: ["activityUses:1"], save: "15" }),
    ]);
    const [dominate] = casts(WAVE_2014);
    expect(dominate.uses).toEqual(expect.objectContaining({
      max: "3",
      recovery: [expect.objectContaining({ period: "dawn", type: "formula", formula: "1d3" })],
    }));
  });

  it("casts the Eye of Dendallen's See Invisibility at will, untouched by its familiar's dusk limit", () => {
    const summary = castSummary(EYE_OF_DENDALLEN);
    expect(summary.map(({ name }) => name)).toEqual(["See Invisibility"]);
    const [cast] = casts(EYE_OF_DENDALLEN);
    expect(cast.consumption.targets).toEqual([]);
    expect(cast.uses?.max ?? "").toBe("");
  });

  it("lets the Wand of Fireballs spend more charges to cast Fireball at a higher level", () => {
    const [fireball] = casts(WAND_OF_FIREBALLS_2014);
    expect(spellName(fireball)).toBe("Fireball");
    expect(fireball.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
    expect(fireball.consumption.scaling).toEqual({ allowed: true, max: "min(@item.uses.value,7)" });
  });

  it("lets the Wand of Stars' per-level spells scale to level 3", () => {
    const byName = Object.fromEntries(casts(WAND_OF_STARS).map((cast) => [spellName(cast), cast.consumption]));
    for (const spell of ["Color Spray", "Magic Missile"]) {
      expect(byName[spell].targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
      expect(byName[spell].scaling.allowed).toBe(true);
    }
    expect(byName["Daylight"].scaling.allowed).toBe(false);
    expect(byName["Light"].targets).toEqual([]);
  });

  it("casts each of the 2024 Helm of Telepathy's spells once per dawn at save DC 13", () => {
    expect(castSummary(HELM_OF_TELEPATHY_2024)).toEqual([
      expect.objectContaining({ name: "Detect Thoughts", charges: ["activityUses:1"], save: "13" }),
      expect.objectContaining({ name: "Suggestion", charges: ["activityUses:1"], save: "13" }),
    ]);
    expect(docs.get(HELM_OF_TELEPATHY_2024).system.uses.max).toBe("");
  });

  it("leaves no description spell on the character's item spells", () => {
    expect(leftover.filter((spell) => spell.flags?.ddbimporter?.descriptionSpell)).toEqual([]);
  });
});
