// @vitest-environment jsdom
/**
 * Rarity generation on real DDB item payloads from the private audit fixture submodule
 * (tests/audit/fixtures/items). dnd5e 6.0 stores rarity as a set with no "varies" member,
 * so DDB's "Varies" and "Unknown Rarity" labels must become an empty set with the label kept
 * on the dndbeyond flags. Skips when the submodule is not populated.
 */
import fs from "node:fs";
import path from "node:path";

const FIXTURE_DIR = path.resolve(__dirname, "../../audit/fixtures/items");
// Non-literal specifier on purpose: the harness lives in the private submodule, and a literal
// path makes `tsc` resolve it, which fails on CI checkouts where tests/audit is empty.
const HARNESS_MODULE = "../../audit/_classAuditHarness";

function fixturesPresent(): boolean {
  try {
    return fs.readdirSync(FIXTURE_DIR).some((f) => f.startsWith("RAW-") && f.endsWith(".json"));
  } catch {
    return false;
  }
}

const WANTED = [
  "Amulet of the Planes",
  "Figurine of Wondrous Power",
  "Arrows",
  "Spell Scroll (0 - Cantrip)",
  "Spell Scroll (Level 3)",
  "Spell Scroll (5th Level)",
  "Spell Scroll of Fireball",
  "Longsword, Silver",
  "Dart, Wooden",
  "Arrows, Silver",
  "Bullets, Silver (Firearm)",
  "Arrows, Wooden",
  "Basilisk Crystal",
  "Steppe Rations",
  "Dragongleam",
  "Potion of Healing (Normal)",
  "Horn of Valhalla",
  "Rejuvenating Draft",
  "Studded Leather",
  "Studded Leather, +1",
  "Plate",
  "Net, +1",
  "Ruidium Net",
  "Dragon Slayer Longsword",
  "Staff of Power",
  "Dragonkin Longsword +1",
  "Weapon of Unrealized Ambition (Longsword)",
];

/** Concrete variants that sit beside the Varies roots in a real munch batch. */
const SIBLING_PREFIXES = ["Horn of Valhalla (", "Figurine of Wondrous Power ("];

/** Pull the first fixture definition for each wanted item name (and the siblings), reading every file. */
function findDefinitions(): Map<string, any> {
  const found = new Map<string, any>();
  const files = fs.readdirSync(FIXTURE_DIR).filter((f) => f.startsWith("RAW-") && f.endsWith(".json")).sort();
  for (const file of files) {
    const payload = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, file), "utf-8"));
    for (const item of payload.data?.items ?? []) {
      const wanted = WANTED.includes(item.name) || SIBLING_PREFIXES.some((prefix) => item.name.startsWith(prefix));
      if (wanted && !found.has(item.name)) found.set(item.name, item);
    }
  }
  return found;
}

describe.skipIf(!fixturesPresent())("DDBItem rarity, base items and Net damage on real payloads", () => {
  const docs = new Map<string, any>();

  beforeAll(async () => {
    const harness = await import(HARNESS_MODULE);
    harness.installDDBImporterGlobalStub();
    harness.installCompendiumStub();
    await harness.setupClassAuditEnvironment();
    const { default: DDBCharacter } = await import("../../../src/parser/DDBCharacter");
    const { SystemHelpers } = await import("../../../src/parser/lib/_module");

    const definitions = findDefinitions();
    const inventory = [...definitions.values()].map((definition) => ({
      chargesUsed: 0,
      definitionId: 0,
      definitionTypeId: 0,
      displayAsAttack: null,
      entityTypeId: 0,
      equipped: false,
      id: 0,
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
          compendium: true,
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
    for (const doc of await ddbCharacter.getInventory()) {
      docs.set(doc.flags?.ddbimporter?.originalName ?? doc.name, doc);
    }
  }, 120_000);

  const rarityOf = (name: string) => {
    const doc = docs.get(name);
    expect(doc, `fixture item ${name}`).toBeDefined();
    return { rarities: doc.system.rarities, flag: doc.flags.ddbimporter.dndbeyond.rarity, system: doc.system };
  };

  it("writes a single dnd5e key for a labelled magic item", () => {
    const { rarities, flag, system } = rarityOf("Amulet of the Planes");
    expect(rarities).toEqual(["veryRare"]);
    expect(flag).toBe("Very Rare");
    expect("rarity" in system).toBe(false);
  });

  it("keeps Common on magical items and drops it from mundane gear", () => {
    expect(rarityOf("Spell Scroll (0 - Cantrip)").rarities).toEqual(["common"]);
    expect(rarityOf("Arrows").rarities).toEqual([]);
    expect(rarityOf("Arrows").flag).toBe("Common");
  });

  it("flags generic spell scrolls with their level for dnd5e crafting prices", () => {
    expect(docs.get("Spell Scroll (0 - Cantrip)")?.flags.dnd5e?.spellLevel).toEqual({ base: 0, value: 0 });
    expect(docs.get("Spell Scroll (Level 3)")?.flags.dnd5e?.spellLevel).toEqual({ base: 3, value: 3 });
    expect(docs.get("Spell Scroll (5th Level)")?.flags.dnd5e?.spellLevel).toEqual({ base: 5, value: 5 });
    expect(docs.get("Spell Scroll of Fireball")).toBeDefined();
    expect(docs.get("Spell Scroll of Fireball")?.flags.dnd5e?.spellLevel).toBeUndefined();
  });

  it("imports DDB's silvered and wooden weapons as the core weapon, silvered with the property", () => {
    const silver = docs.get("Longsword, Silver");
    expect(silver?.system.type.baseItem).toBe("longsword");
    expect(silver?.system.properties).toContain("sil");
    const wooden = docs.get("Dart, Wooden");
    expect(wooden?.system.type.baseItem).toBe("dart");
    expect(wooden?.system.properties).not.toContain("sil");
    // silver ammunition records of their own carry it too
    expect(docs.get("Arrows, Silver")?.system.properties).toContain("sil");
    expect(docs.get("Bullets, Silver (Firearm)")?.system.properties).toContain("sil");
    expect(docs.get("Arrows, Wooden")?.system.properties).not.toContain("sil");
  });

  it("reads an \"arcane spell focus\" as a focus and spends a ration bar from the stack", () => {
    expect(docs.get("Basilisk Crystal")?.system.properties).toContain("foc");
    expect(docs.get("Steppe Rations")?.system.uses?.autoDestroy).toBe(true);
  });

  it("takes armour base items from dnd5e's armorIds keys", () => {
    // DDB's base armour name squashes to "studdedleather"; dnd5e's key is "studded"
    expect(docs.get("Studded Leather")?.system.type.baseItem).toBe("studded");
    expect(docs.get("Studded Leather, +1")?.system.type.baseItem).toBe("studded");
    expect(docs.get("Plate")?.system.type.baseItem).toBe("plate");
  });

  it("gives a Net no damage part for DDB's fixed 0", () => {
    const net = docs.get("Net, +1");
    expect(net?.type).toBe("weapon");
    // no base part at all: dnd5e fills its empty default on create
    expect(net?.system.damage?.base?.denomination ?? null).toBeNull();
    expect(net?.system.damage?.base?.bonus ?? "").toBe("");
    const attacks = Object.values(net?.system.activities ?? {}).filter((a: any) => a.type === "attack") as any[];
    expect(attacks.length).toBeGreaterThan(0);
    for (const attack of attacks) expect(attack.damage?.parts ?? []).toEqual([]);
  });

  it("keeps the fixed 0 as the base when a Net has extra damage, so the extra part gets no modifier", () => {
    const ruidium = docs.get("Ruidium Net");
    expect(ruidium?.system.damage.base.bonus).toBe("0");
    const extra = (Object.values(ruidium?.system.activities ?? {}) as any[])
      .flatMap((a) => a.damage?.parts ?? [])
      .find((part: any) => part.denomination === 6);
    expect(extra?.number).toBe(2);
    expect(extra?.types).toEqual(["psychic"]);
  });

  it("leaves DDB's 'additional' extra damage untyped, which dnd5e rolls as the weapon's type", () => {
    const sword = docs.get("Dragon Slayer Longsword");
    const extras = (Object.values(sword?.system.activities ?? {}) as any[])
      .flatMap((a) => a.damage?.parts ?? [])
      .filter((part: any) => part.number === 3 && part.denomination === 6);
    expect(extras.length).toBeGreaterThan(0);
    for (const part of extras) expect(part.types).toEqual([]);
  });

  it("offers the types an 'additional' modifier names or ties to a breath weapon", () => {
    const partTypes = (name: string) => (Object.values(docs.get(name)?.system.activities ?? {}) as any[])
      .flatMap((a) => a.damage?.parts ?? [])
      .map((part: any) => [...(part.types ?? [])].sort());
    // "same as breath type": the DragonkinWeapon enricher replaces DDB's every-type extra damage with
    // an Attune to Breath enchantment profile per breath type
    const breaths = (docs.get("Dragonkin Longsword +1")?.effects ?? [])
      .map((effect: any) => effect.name).filter((name: string) => name.endsWith(" Breath")).sort();
    expect(breaths).toEqual(
      ["Acid", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Poison", "Psychic", "Radiant", "Thunder"]
        .map((type) => `${type} Breath`),
    );
    // "Fire, ice, radiant, or electrical damage (DM's choice)"
    expect(partTypes("Weapon of Unrealized Ambition (Longsword)")).toContainEqual(["cold", "fire", "lightning", "radiant"]);
  });

  it("reads a staff's weapon mastery from its weapon behaviour", () => {
    expect(docs.get("Staff of Power")?.system.mastery).toBe("topple");
  });

  it("gives an Unknown Rarity item an empty set with the label on the flag", () => {
    expect(rarityOf("Dragongleam").rarities).toEqual([]);
    expect(rarityOf("Dragongleam").flag).toBe("Unknown Rarity");
  });

  it("fills a Varies root from its description tiers and its batch siblings", () => {
    // prose "(rare)" style plus the (Silver Raven) uncommon and (Obsidian Steed) very rare figurines
    expect(rarityOf("Figurine of Wondrous Power").rarities).toEqual(["uncommon", "rare", "veryRare"]);
    expect(rarityOf("Figurine of Wondrous Power").flag).toBe("Varies");
    // table with a Rarity column
    expect(rarityOf("Potion of Healing (Normal)").rarities).toEqual(["common", "uncommon", "rare", "veryRare"]);
    // parenthesised tiers in prose
    expect(rarityOf("Rejuvenating Draft").rarities).toEqual(["uncommon", "rare", "veryRare", "legendary"]);
    // no text signal at all: the (Silver)/(Brass)/(Bronze)/(Iron) siblings supply the set
    expect(rarityOf("Horn of Valhalla").rarities).toEqual(["rare", "veryRare", "legendary"]);
  });
});
