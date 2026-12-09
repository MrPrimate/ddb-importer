// @vitest-environment jsdom
/**
 * A spell DDB ships on an item that the spells compendium lacks builds an unlinked cast, which the item
 * parse turns into a "Cast <Spell>" utility after the enricher's cleanup (DDBItem
 * #convertMissingSpellCasts). Built on
 * a real DDB payload from the private audit fixture submodule; skips when it is not populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// Non-literal specifier on purpose: the harness lives in the private submodule, and a literal
// path makes `tsc` resolve it, which fails on CI checkouts where tests/audit is empty.
const HARNESS_MODULE = "../../audit/_classAuditHarness";

// definition ids are only unique per entity type, so the item is picked by DDB's definitionKey
const STAFF_OF_FIRE_2014 = "112130694:4761";
const WAYFARERS_BOOTS = "112130694:7102444";
const MIMIR = "112130694:7393974";
const POTION_OF_MIND_READING_2024 = "112130694:9228936";

function fixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.endsWith(".json"));
  } catch {
    return false;
  }
}

function findDefinition(key: string): any {
  for (const file of fs.readdirSync(FIXTURE_DIR).filter((f) => f.endsWith(".json")).sort()) {
    const payload = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8"));
    const item = (payload.data?.items ?? []).find((entry: any) => entry.definitionKey === key);
    if (item) return item;
  }
  return null;
}

/** A stand-in for a spell DDB attached to the item, costing `charges` of the item's charges. */
function shippedSpell(name: string, definitionId: number, level: number, itemId: number, charges: number, dc: number | null = null): any {
  return {
    name,
    type: "spell",
    system: { level, activation: { type: "action", value: 1, condition: "" }, source: { rules: "2014" } },
    flags: {
      ddbimporter: {
        originalName: name,
        definitionId,
        is2014: true,
        dndbeyond: {
          lookup: "item",
          lookupId: itemId,
          dc,
          castAtLevel: null,
          spellLimitedUse: { minNumberConsumed: charges, maxNumberConsumed: charges, maxUses: 0 },
        },
      },
    },
  };
}

/**
 * Parses one fixture item as a character's inventory item, with the given item spells shipped on it;
 * `registered` are the ones the spells compendium holds.
 */
async function parseItem(key: string, spells: any[], registered: any[], ddbItemExtra: Record<string, unknown> = {}): Promise<any> {
  const harness = await import(HARNESS_MODULE);
  const { default: DDBCharacter } = await import("../../../src/parser/DDBCharacter");
  const { SystemHelpers } = await import("../../../src/parser/lib/_module");
  const definition = findDefinition(key);
  expect(definition, `${key} fixture`).toBeTruthy();
  const ddbItem = {
    chargesUsed: 0, definitionId: 0, definitionTypeId: 0, displayAsAttack: null, entityTypeId: definition.entityTypeId,
    equipped: false, id: 1, isAttuned: false, quantity: 1, definition, limitedUse: null, ...ddbItemExtra,
  };
  const ddbCharacter = new DDBCharacter();
  ddbCharacter.raw.character = {
    system: SystemHelpers.getTemplate("character"),
    type: "character",
    name: "",
    flags: {
      ddbimporter: {
        compendium: true,
        dndbeyond: { effectAbilities: {}, totalLevels: 0, proficiencies: [], proficienciesIncludingEffects: [], characterValues: [] },
      },
    },
  } as any;
  ddbCharacter.source = {
    success: true,
    ddb: {
      character: {
        classes: [], race: { racialTraits: [] }, characterValues: [], inventory: [ddbItem], customItems: null,
        options: { class: [], race: [], feat: [] }, spells: { item: [] },
        modifiers: { race: [], class: [], background: [], feat: [], item: [], condition: [] }, feats: [],
      },
    },
  } as any;
  if (registered.length > 0) harness.registerAuditSpells(registered);
  ddbCharacter.raw.itemSpells = spells.map((spell) => {
    foundry.utils.setProperty(spell, "flags.ddbimporter.dndbeyond.lookupId", definition.id);
    return spell;
  });
  const [doc] = await ddbCharacter.getInventory();
  return doc;
}

describe.skipIf(!fixturesPresent())("an item spell missing from the spells compendium", () => {
  let doc: any;

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellIndex: true });
    await harness.setupClassAuditEnvironment();

    const burningHands = shippedSpell("Burning Hands", 990002, 1, 0, 1);
    const shield = shippedSpell("Shield", 990003, 1, 0, 1);
    shield.system.activation = { type: "reaction", value: 1, condition: "when you are hit by an attack" };
    // only Burning Hands is in the compendium; Fireball is not
    doc = await parseItem(STAFF_OF_FIRE_2014, [
      burningHands, shippedSpell("Fireball", 990001, 3, 0, 3, 15), shield, shippedSpell("Light", 990004, 0, 0, 0),
    ], [burningHands]);
  }, 120_000);

  const activities = (): any[] => Object.values(doc.system.activities);

  it("builds the cast of the spell the compendium holds", () => {
    expect(activities().filter((activity) => activity.type === "cast").map((activity) => activity.name))
      .toEqual(["Burning Hands"]);
  });

  it("stands a Cast utility in for the missing spell, spending the cast's charges, hidden without the item's magic", () => {
    const fallback = activities().find((activity) => activity.name === "Cast Fireball");
    expect(fallback).toMatchObject({
      type: "utility",
      activation: { type: "action", condition: "Cast Fireball (save DC 15)" },
      visibility: { requireMagic: true },
    });
    expect(fallback.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "3" })]);
  });

  it("keeps the spell's own trigger, and spends nothing for a cantrip", () => {
    const shield = activities().find((activity) => activity.name === "Cast Shield");
    expect(shield.activation).toMatchObject({ type: "reaction", condition: "Cast Shield: when you are hit by an attack" });
    const light = activities().find((activity) => activity.name === "Cast Light");
    expect(light.consumption.targets).toEqual([]);
  });

  it("keeps the id the cast would have, names its spell, and leaves no unlinked cast behind", () => {
    const fallback = activities().find((activity) => activity.name === "Cast Fireball");
    expect(fallback._id).toMatch(/^cast/);
    expect(fallback.flags.ddbimporter.castSpell).toEqual({ name: "Fireball", level: null });
    expect(fallback.flags.ddbimporter.missingSpell).toBeUndefined();
    expect(fallback.spell).toBeUndefined();
    expect(activities().filter((activity) => activity.type === "cast" && !activity.spell?.uuid)).toEqual([]);
  });
});

describe.skipIf(!fixturesPresent())("a once-per-dawn item cast whose spell is missing", () => {
  let doc: any;

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellIndex: true });
    await harness.setupClassAuditEnvironment();
    // DDB records the dawn use as the item's, spent
    doc = await parseItem(WAYFARERS_BOOTS, [shippedSpell("Expeditious Retreat", 990005, 1, 0, 1)], [], {
      limitedUse: { maxUses: 1, numberUsed: 1, resetType: "Dawn", resetTypeDescription: "Dawn" },
    });
  }, 120_000);

  it("moves the item's one use and its spent count onto the Cast utility, so nothing else spends it", () => {
    const activities: any[] = Object.values(doc.system.activities);
    const fallback = activities.find((activity) => activity.name === "Cast Expeditious Retreat");
    expect(fallback).toMatchObject({ type: "utility", uses: { max: "1", spent: 1 } });
    const itemSpenders = activities.filter((activity) => (activity.consumption?.targets ?? [])
      .some((target: any) => target.type === "itemUses"));
    expect(itemSpenders).toEqual([]);
    expect(doc.system.uses.max ?? "").toBe("");
  });
});

describe.skipIf(!fixturesPresent())("an item spell missing from the spells compendium on an enriched item", () => {
  let mimir: any;
  let potion: any;

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub({ spellIndex: true });
    await harness.setupClassAuditEnvironment();
    mimir = await parseItem(MIMIR, [shippedSpell("Legend Lore", 990006, 5, 0, 1)], [], {
      limitedUse: { maxUses: 1, numberUsed: 1, resetType: "Dawn", resetTypeDescription: "Dawn" },
    });
    potion = await parseItem(POTION_OF_MIND_READING_2024, [shippedSpell("Detect Thoughts", 990007, 2, 0, 1)], []);
  }, 120_000);

  it("moves the item's spent dawn use onto the Cast utility (Mimir)", () => {
    const activities: any[] = Object.values(mimir.system.activities);
    const cast = activities.find((activity) => activity.name === "Cast Legend Lore");
    expect(cast).toMatchObject({ type: "utility", uses: { max: "1", spent: 1 } });
    const itemSpenders = activities.filter((activity) => (activity.consumption?.targets ?? [])
      .some((target: any) => target.type === "itemUses"));
    expect(itemSpenders).toEqual([]);
    expect(mimir.system.uses.max ?? "").toBe("");
  });

  it("keeps a spell potion's drink without a Cast utility beside it", () => {
    const activities: any[] = Object.values(potion.system.activities);
    expect(activities.filter((activity) => (/^Cast /).test(activity.name ?? ""))).toEqual([]);
    expect(activities.filter((activity) => activity.type === "cast")).toEqual([]);
    expect(activities.length).toBeGreaterThan(0);
  });
});
