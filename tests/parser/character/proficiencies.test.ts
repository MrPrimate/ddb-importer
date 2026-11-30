import "../../../src/parser/character/proficiencies";
import DDBCharacter from "../../../src/parser/DDBCharacter";
import ProficiencyFinder from "../../../src/parser/lib/ProficiencyFinder";
import DDBToolProficiencies from "../../../src/lib/DDBToolProficiencies";
import { makeMockCharacter } from "../../_fixtures/mockCharacter";
import { setMockSettings } from "../../_setup/foundryMocks";
import { auditFixturesPresent, loadFixtureCharacter } from "../../_fixtures/ddb/auditCharacterFixtures";

function profMock(ddbCharacter: Record<string, any>): any {
  const mock = makeMockCharacter({ ddbCharacter });
  mock.proficiencyFinder = new ProficiencyFinder({ ddb: mock.source.ddb });
  // _generateProficiencies calls sibling prototype methods, so the mock adopts
  // the real prototype like the fixture loader does
  Object.setPrototypeOf(mock, DDBCharacter.prototype);
  return mock;
}

function mod(overrides: Record<string, any>): any {
  return { isGranted: true, restriction: "", ...overrides };
}

function raceMods(mods: any[]): Record<string, any> {
  return {
    modifiers: {
      race: mods,
      class: [], background: [], item: [], feat: [], condition: [],
    },
  };
}

// =============================================================================
// _getCoreProficiencies
// =============================================================================
describe("DDBCharacter._getCoreProficiencies (synthetic)", () => {
  it("maps proficiency modifiers to name flags", () => {
    const mock = profMock(raceMods([
      mod({ type: "proficiency", subType: "light-armor", friendlySubtypeName: "Light Armor" }),
      mod({ type: "proficiency", subType: "simple-weapons", friendlySubtypeName: "Simple Weapons" }),
      mod({ type: "language", subType: "common", friendlySubtypeName: "Common" }),
    ]));
    expect(mock._getCoreProficiencies(false)).toEqual([
      { name: "Light Armor", custom: false },
      { name: "Simple Weapons", custom: false },
    ]);
  });

  it("includes restricted proficiency modifiers (restriction filtering disabled)", () => {
    const mock = profMock(raceMods([
      mod({ type: "proficiency", subType: "longsword", friendlySubtypeName: "Longsword", restriction: "While Raging" }),
    ]));
    expect(mock._getCoreProficiencies(false)).toEqual([{ name: "Longsword", custom: false }]);
  });
});

// =============================================================================
// _getCoreMasteries
// =============================================================================
describe("DDBCharacter._getCoreMasteries (synthetic)", () => {
  it("parses a single-word weapon mastery", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", subType: "topple-greataxe", friendlySubtypeName: "Topple (Greataxe)" }),
    ]));
    expect(mock._getCoreMasteries(false)).toEqual([
      { weapon: "Greataxe", mastery: "Topple", dnd5eName: "greataxe" },
    ]);
  });

  it("reorders a comma weapon name into the dnd5e key", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", subType: "vex-crossbow-hand", friendlySubtypeName: "Vex (Crossbow, Hand)" }),
    ]));
    expect(mock._getCoreMasteries(false)).toEqual([
      { weapon: "Crossbow, Hand", mastery: "Vex", dnd5eName: "handcrossbow" },
    ]);
  });

  it("drops a mastery it cannot parse", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", subType: "broken", friendlySubtypeName: "NoParens" }),
      mod({ type: "weapon-mastery", subType: "sap-longsword", friendlySubtypeName: "Sap (Longsword)" }),
    ]));
    expect(mock._getCoreMasteries(false)).toEqual([
      { weapon: "Longsword", mastery: "Sap", dnd5eName: "longsword" },
    ]);
  });

  it("resolves nested ammunition labels and deduplicates their canonical weapon", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", friendlySubtypeName: "Vex (Shortbow (Wooden Arrows))" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Vex (Shortbow)" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Push (Heavy Crossbow (Wooden Bolts))" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Vex (Pistol (Wooden Bullets))" }),
    ]));
    expect(mock._getCoreMasteries(false).map((m: IDDBPCDnDBeyondWeaponMasteryFlags) => m.dnd5eName))
      .toEqual(["shortbow", "heavycrossbow", "pistol"]);
  });

  it("preserves registered catalog weapons and parentheses in mastery names", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", friendlySubtypeName: "Scatter (5 ft.) (Dragon Pistol)" }),
    ]));
    expect(mock._getCoreMasteries(false)).toEqual([
      { weapon: "Dragon Pistol", mastery: "Scatter (5 ft.)", dnd5eName: "dragonpistol" },
    ]);
  });

  it("resolves silvered and wooden copies to the core weapon and deduplicates them", () => {
    const mock = profMock(raceMods([
      mod({ type: "weapon-mastery", friendlySubtypeName: "Nick (Dagger)" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Nick (Dagger, Silver)" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Nick (Dagger, Wooden)" }),
      mod({ type: "weapon-mastery", friendlySubtypeName: "Sap (Longsword, Silver)" }),
    ]));
    expect(mock._getCoreMasteries(false).map((m: IDDBPCDnDBeyondWeaponMasteryFlags) => m.dnd5eName))
      .toEqual(["dagger", "longsword"]);
  });
});

// =============================================================================
// _generateLanguages
// =============================================================================
describe("DDBCharacter._generateLanguages (synthetic)", () => {
  it("maps known languages, collects unknown ones as custom, drops unmade choices", () => {
    const mock = profMock(raceMods([
      mod({ type: "language", subType: "common", friendlySubtypeName: "Common" }),
      mod({ type: "language", subType: "undercommon", friendlySubtypeName: "Undercommon" }),
      mod({ type: "language", subType: "grung", friendlySubtypeName: "Grung" }),
      mod({ type: "language", subType: "choose-a-language", friendlySubtypeName: "Choose a Language" }),
    ]));
    mock._generateLanguages();
    const languages = mock.raw.character.system.traits.languages;
    expect(languages.value).toEqual(["common", "undercommon"]);
    expect(languages.custom).toBe("Grung");
  });

  it("includes free-text custom language proficiencies (type 3 only)", () => {
    const mock = profMock({
      customProficiencies: [
        { type: 3, name: "Elvish" },
        { type: 3, name: "Blorp Speech" },
        { type: 2, name: "Chess Set" }, // a tool, not a language
      ],
    });
    mock._generateLanguages();
    const languages = mock.raw.character.system.traits.languages;
    expect(languages.value).toEqual(["elvish"]);
    expect(languages.custom).toBe("Blorp Speech");
  });
});

// =============================================================================
// _generateProficiencies
// =============================================================================
describe("DDBCharacter._generateProficiencies (synthetic)", () => {
  it("populates flags, weapon, armor, tool and language traits", () => {
    const mock = profMock({
      ...raceMods([
        mod({ type: "proficiency", subType: "light-armor", friendlySubtypeName: "Light Armor" }),
        mod({ type: "proficiency", subType: "simple-weapons", friendlySubtypeName: "Simple Weapons" }),
        mod({ type: "proficiency", subType: "thieves-tools", friendlySubtypeName: "Thieves' Tools" }),
        mod({ type: "proficiency", subType: "longsword", friendlySubtypeName: "Longsword" }),
        mod({ type: "weapon-mastery", subType: "topple-greataxe", friendlySubtypeName: "Topple (Greataxe)" }),
        mod({ type: "language", subType: "common", friendlySubtypeName: "Common" }),
      ]),
    });
    mock._generateProficiencies();

    const flags = mock.raw.character.flags.ddbimporter.dndbeyond;
    expect(flags.proficiencies).toEqual([
      { name: "Light Armor", custom: false },
      { name: "Simple Weapons", custom: false },
      { name: "Thieves' Tools", custom: false },
      { name: "Longsword", custom: false },
    ]);
    expect(flags.weaponMasteries).toEqual([{ weapon: "Greataxe", mastery: "Topple", dnd5eName: "greataxe" }]);

    const traits = mock.raw.character.system.traits;
    expect(traits.armorProf.value).toEqual(["lgt"]);
    expect(traits.weaponProf.value).toEqual(["sim"]);
    // the test mocks ship an empty CONFIG.DND5E.weaponIds, so named weapons
    // fall back to the custom string rather than a system key
    expect(traits.weaponProf.custom).toBe("Longsword");
    expect(traits.weaponProf.mastery.value).toEqual(["greataxe"]);
    expect(traits.languages.value).toEqual(["common"]);
    expect(mock.raw.character.system.tools.thief).toEqual({
      value: 1,
      ability: "dex",
      roll: { bonus: "" },
    });
  });

  it("keys a silvered weapon proficiency as the core weapon", () => {
    const mock = profMock({
      ...raceMods([
        mod({ type: "proficiency", subType: "longsword-silver", friendlySubtypeName: "Longsword, Silver" }),
      ]),
    });
    mock._generateProficiencies();
    expect(mock.raw.character.system.traits.weaponProf.value).toEqual(["longsword"]);
    expect(mock.raw.character.system.traits.weaponProf.custom).toBe("");
  });

  it("adds Advanced Weapons for the Advanced Weapon Proficiency feat", () => {
    const mock = profMock({
      feats: [{ definition: { name: "Advanced Weapon Proficiency" } }],
    });
    mock._generateProficiencies();
    expect(mock.proficiencies).toContainEqual({ name: "Advanced Weapons", custom: false });
    expect(mock.proficienciesIncludingEffects).toContainEqual({ name: "Advanced Weapons", custom: false });
    expect(mock.raw.character.system.traits.weaponProf.value).toEqual(["adv"]);
  });

  it("keys and registers a free-text tool proficiency", () => {
    const mock = profMock({
      customProficiencies: [
        { type: 2, name: "Chess Set", statId: 4, proficiencyLevel: 3, miscBonus: null, magicBonus: null },
      ],
    });
    try {
      mock._generateProficiencies();
      // statId 4 = int; proficiencyLevel 3 = proficient
      expect(mock.raw.character.system.tools.chessset).toEqual({
        value: 1,
        ability: "int",
        roll: { bonus: "" },
      });
      const customTools = mock.raw.character.flags.ddbimporter.dndbeyond.customTools;
      expect(customTools).toHaveLength(1);
      expect(customTools[0]).toMatchObject({ key: "chessset", name: "Chess Set", ability: "int" });
      // registered into the (mocked) system config so the sheet can render it
      expect((CONFIG.DND5E.tools as any).chessset).toBeDefined();
    } finally {
      // registration mutates shared config/static state; clean it up
      delete (CONFIG.DND5E.tools as any).chessset;
      delete (CONFIG.DND5E.toolProficiencies as any).chessset;
      DDBToolProficiencies.registered.delete("chessset");
    }
  });
});

// =============================================================================
// audit fixtures
// =============================================================================
describe.skipIf(!auditFixturesPresent())("DDBCharacter proficiencies (audit fixtures)", () => {
  it("parses rogue class proficiencies from a real capture", async () => {
    const mock = await loadFixtureCharacter("classes/rogue", "Arachnoid-Stalker");
    mock._generateProficiencies();

    const flags = mock.raw.character.flags.ddbimporter.dndbeyond;
    expect(flags.proficiencies).toContainEqual({ name: "Thieves' Tools", custom: false });
    expect(flags.proficiencies).toContainEqual({ name: "Light Armor", custom: false });
    expect(flags.proficiencies).toContainEqual({ name: "Simple Weapons", custom: false });

    const traits = mock.raw.character.system.traits;
    expect(traits.armorProf.value).toEqual(["lgt"]);
    expect(traits.weaponProf.value).toEqual(["sim"]);
    // 2014 rogue named weapons; empty mock weaponIds routes them to custom
    expect(traits.weaponProf.custom).toContain("Rapier");
    expect(traits.weaponProf.custom).toContain("Crossbow, Hand");
    expect(mock.raw.character.system.tools.thief.value).toBe(1);
    // Thieves' Cant (curly apostrophe spelling) maps to the "cant" key
    expect(traits.languages.value).toEqual(expect.arrayContaining(["cant", "common"]));
  });

  it("parses Deep Gnome languages from a real capture", async () => {
    const mock = await loadFixtureCharacter("species", "-Deep Gnome-");
    mock._generateLanguages();
    const languages = mock.raw.character.system.traits.languages;
    expect([...languages.value].sort()).toEqual(["common", "gnomish", "undercommon"]);
    expect(languages.custom).toBe("");
  });

  it("keeps a non-5e species language as custom (Grung)", async () => {
    const mock = await loadFixtureCharacter("species", "-Grung-");
    mock._generateLanguages();
    const languages = mock.raw.character.system.traits.languages;
    expect(languages.value).toEqual([]);
    expect(languages.custom).toBe("Grung");
  });

  it("parses a 2024 barbarian weapon mastery from a real capture", async () => {
    const mock = await loadFixtureCharacter("classes/barbarian", "Path-of-Wild-Magic");
    expect(mock._getCoreMasteries(false)).toEqual([
      { weapon: "Greataxe", mastery: "Cleave", dnd5eName: "greataxe" },
    ]);
    mock._generateProficiencies();
    expect(mock.raw.character.system.traits.weaponProf.mastery.value).toEqual(["greataxe"]);
  });
});

// =============================================================================
// add-ddb-tools: tools dnd5e has no key for are only kept when they can be registered
// =============================================================================
describe("DDBCharacter._generateProficiencies custom tools (synthetic)", () => {
  const freeTextTool = { customProficiencies: [{ type: 2, name: "Review Tool", statId: 4, proficiencyLevel: 3 }] };

  afterEach(() => {
    setMockSettings({ "add-ddb-tools": true });
    DDBToolProficiencies.registered.clear();
  });

  it("keeps and registers a free-text tool when the setting is on", () => {
    setMockSettings({ "add-ddb-tools": true });
    const mock = profMock(freeTextTool);
    mock._generateProficiencies();
    expect(mock.raw.character.system.tools).toHaveProperty("reviewtool");
    expect(mock.raw.character.flags.ddbimporter.dndbeyond.customTools).toHaveLength(1);
    expect(DDBToolProficiencies.registered.has("reviewtool")).toBe(true);
  });

  it("drops custom tools when add-ddb-tools is disabled", () => {
    setMockSettings({ "add-ddb-tools": false });
    const mock = profMock(freeTextTool);
    mock._generateProficiencies();
    expect(mock.raw.character.system.tools).not.toHaveProperty("reviewtool");
    expect(mock.raw.character.flags.ddbimporter.dndbeyond.customTools).toBeUndefined();
    expect(DDBToolProficiencies.registered.has("reviewtool")).toBe(false);
  });

  it("keeps tools that map to a dnd5e key when the setting is off", () => {
    setMockSettings({ "add-ddb-tools": false });
    const mock = profMock(raceMods([mod({ type: "proficiency", subType: "thieves-tools", friendlySubtypeName: "Thieves' Tools" })]));
    mock._generateProficiencies();
    expect(mock.raw.character.system.tools).toHaveProperty("thief");
  });
});

describe("ProficiencyFinder.getSkillProficiency twice-proficiency", () => {
  const sleight = { name: "slt", label: "Sleight of Hand", ability: "dex", subType: "sleight-of-hand" } as any;

  it("reads an item's unrestricted twice-proficiency as expertise", () => {
    const finder = new ProficiencyFinder();
    expect(finder.getSkillProficiency(sleight, [mod({ type: "twice-proficiency", subType: "sleight-of-hand", friendlySubtypeName: "Sleight of Hand" })])).toBe(2);
  });

  it("ignores a situational twice-proficiency", () => {
    const finder = new ProficiencyFinder();
    expect(finder.getSkillProficiency(sleight, [mod({ type: "twice-proficiency", subType: "sleight-of-hand", friendlySubtypeName: "Sleight of Hand", restriction: "When examining magic" })])).toBe(0);
  });
});

