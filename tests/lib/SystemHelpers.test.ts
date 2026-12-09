import SystemHelpers from "../../src/lib/SystemHelpers";
import { setMockModules, setMockSettings } from "../_setup/foundryMocks";
import { withSystemVersion, withSystemVersionAsync } from "../_fixtures/systemVersion";

const globals: any = globalThis;

beforeAll(() => {
  // The shared CONFIG.DND5E stub has no dieSteps; parseBasicDamageFormula
  // requires it. Real dnd5e value.
  globals.CONFIG.DND5E.dieSteps = [4, 6, 8, 10, 12, 20, 100];
});

function makePart(): any {
  return { number: null, denomination: 0, bonus: "", types: [] };
}

// =============================================================================
// parseBasicDamageFormula
// =============================================================================

describe("parseBasicDamageFormula", () => {
  it("parses a bare dice formula", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "2d6");
    expect(data.number).toBe(2);
    expect(data.denomination).toBe(6);
    expect(data.bonus).toBe("");
    expect(data.custom).toBeUndefined();
  });

  it("parses dice with a positive bonus", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "2d6 + 4");
    expect(data.number).toBe(2);
    expect(data.denomination).toBe(6);
    expect(data.bonus).toBe("4");
  });

  it("parses dice with a negative bonus", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "2d6 - 1");
    expect(data.bonus).toBe("-1");
  });

  it("keeps an @mod bonus by default", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "1d8 + @mod");
    expect(data.bonus).toBe("@mod");
  });

  it("strips an @mod bonus when stripMod is set", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "1d8 + @mod", { stripMod: true });
    expect(data.bonus).toBe("");
  });

  it("keeps the die when stripMod drops @mod from a dice + @mod + flat formula", () => {
    const plus = makePart();
    SystemHelpers.parseBasicDamageFormula(plus, "1d6 + @mod  + 1", { stripMod: true });
    expect(plus).toMatchObject({ number: 1, denomination: 6, bonus: "1" });
    const minus = makePart();
    SystemHelpers.parseBasicDamageFormula(minus, "2d8 + @mod   -3", { stripMod: true });
    expect(minus).toMatchObject({ number: 2, denomination: 8, bonus: "-3" });
    expect(minus.custom).toBeUndefined();
  });

  it("treats a plain integer formula as a bonus", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "5");
    expect(data.bonus).toBe("5");
    expect(data.number).toBeNull();
  });

  it("accepts a numeric formula argument", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, 7);
    expect(data.bonus).toBe("7");
  });

  it("captures a trailing dice term of a multi-part expression as the bonus", () => {
    // Characterization: the bonus capture group ([\w\d.-]+) happily matches a
    // dice term, so "2d6 + 1d4" parses as 2d6 with bonus "1d4". Benign in
    // dnd5e (bonus accepts formulas) but worth pinning.
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "2d6 + 1d4");
    expect(data.custom).toBeUndefined();
    expect(data.number).toBe(2);
    expect(data.denomination).toBe(6);
    expect(data.bonus).toBe("1d4");
  });

  it("puts non-standard die denominations into bonus, not custom", () => {
    // Same parseInt characterization as above: parseInt("2d7") === 2.
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "2d7");
    expect(data.custom).toBeUndefined();
    expect(data.bonus).toBe("2d7");
  });

  it("falls back to a custom formula for non-numeric-leading expressions", () => {
    const data = makePart();
    SystemHelpers.parseBasicDamageFormula(data, "@scale.monk.martial-arts");
    expect(data.custom).toEqual({ enabled: true, formula: "@scale.monk.martial-arts" });
    expect(data.number).toBeNull();
  });

  it("trims trailing operators from a string bonus", () => {
    const data = makePart();
    data.bonus = "3 +";
    SystemHelpers.parseBasicDamageFormula(data, "not a formula at all!");
    // formula goes to custom; the pre-existing string bonus gets its trailing
    // operator removed
    expect(data.custom.enabled).toBe(true);
    expect(data.bonus).toBe("3");
  });
});

// =============================================================================
// buildDamagePart
// =============================================================================

describe("buildDamagePart", () => {
  it("builds from a DDB dice definition", () => {
    const result = SystemHelpers.buildDamagePart({
      dice: { diceCount: 2, diceValue: 6, fixedValue: null, multiplier: null },
      type: "Fire",
    });
    expect(result.number).toBe(2);
    expect(result.denomination).toBe(6);
    expect(result.bonus).toBe("");
    expect(result.types).toEqual(["fire"]);
    expect(result.custom).toEqual({ enabled: false, formula: "" });
  });

  it("uses fixedValue and value as the bonus", () => {
    // Characterization: with no diceCount/diceValue the number and
    // denomination end up undefined (?? undefined), not null/0.
    const result = SystemHelpers.buildDamagePart({ dice: { fixedValue: 5 } });
    expect(result.bonus).toBe("5");
    expect(result.number).toBeUndefined();
    expect(result.denomination).toBeUndefined();

    const valueWins = SystemHelpers.buildDamagePart({ dice: { fixedValue: 5, value: 9 } });
    expect(valueWins.bonus).toBe("9");
  });

  it("falls back to the damageString when the dice has a multiplier", () => {
    const result = SystemHelpers.buildDamagePart({
      dice: { multiplier: 2, diceCount: 1, diceValue: 6 },
      damageString: "2d8 + 3",
    });
    expect(result.number).toBe(2);
    expect(result.denomination).toBe(8);
    expect(result.bonus).toBe("3");
  });

  it("parses a damageString when no dice given", () => {
    const result = SystemHelpers.buildDamagePart({ damageString: "1d10", type: "cold" });
    expect(result.number).toBe(1);
    expect(result.denomination).toBe(10);
    expect(result.types).toEqual(["cold"]);
  });

  it("prefers an explicit types array over type", () => {
    const result = SystemHelpers.buildDamagePart({ damageString: "1d4", type: "fire", types: ["fire", "cold"] });
    expect(result.types).toEqual(["fire", "cold"]);
  });

  it("defaults to an enabled empty custom formula for an empty damageString", () => {
    // Characterization: "" is neither dice nor an integer, so the custom
    // branch triggers with an empty formula.
    const result = SystemHelpers.buildDamagePart();
    expect(result.custom).toEqual({ enabled: true, formula: "" });
    expect(result.types).toEqual([]);
  });

  it("passes stripMod through to the formula parser", () => {
    const result = SystemHelpers.buildDamagePart({ damageString: "2d6 + @mod", stripMod: true });
    expect(result.bonus).toBe("");
  });
});

// =============================================================================
// getTemplate
// =============================================================================

describe("getTemplate", () => {
  it("returns a system template for item types", () => {
    const template = SystemHelpers.getTemplate("feat");
    expect(template).toBeDefined();
    expect(template.description).toEqual({ value: "", chat: "" });
    expect(template.activities).toEqual({});
  });

  it("is case insensitive", () => {
    expect(SystemHelpers.getTemplate("FEAT")).toBeDefined();
    expect(SystemHelpers.getTemplate("Weapon")).toBeDefined();
  });

  it("handles actor types and aliases", () => {
    expect(SystemHelpers.getTemplate("character")).toBeDefined();
    expect(SystemHelpers.getTemplate("npc")).toBeDefined();
    expect(SystemHelpers.getTemplate("backpack")).toBeDefined();
    expect(SystemHelpers.getTemplate("container")).toBeDefined();
    expect(SystemHelpers.getTemplate("armor")).toBeDefined();
  });

  it("returns undefined for unknown types", () => {
    expect(SystemHelpers.getTemplate("nonsense")).toBeUndefined();
  });

  it("uses CONFIG.Item dataModels for tattoos", () => {
    globals.CONFIG.Item = {
      dataModels: {
        "dnd-tashas-cauldron.tattoo": { schema: { getInitialValue: () => ({ tattoo: true }) } },
      },
    };
    try {
      expect(SystemHelpers.getTemplate("tattoo")).toEqual({ tattoo: true });
      expect(SystemHelpers.getTemplate("dnd-tashas-cauldron.tattoo")).toEqual({ tattoo: true });
    } finally {
      delete globals.CONFIG.Item;
    }
  });
});

// =============================================================================
// effectModules
// =============================================================================

describe("effectModules", () => {
  beforeEach(() => {
    // effectModules caches into CONFIG.DDBI; reset so each test sees a
    // fresh module scan.
    globals.CONFIG.DDBI.EFFECT_CONFIG.MODULES = {};
  });

  afterAll(() => {
    globals.CONFIG.DDBI.EFFECT_CONFIG.MODULES = {};
  });

  it("reports everything uninstalled with no active modules", () => {
    const result = SystemHelpers.effectModules();
    expect(result.hasCore).toBe(false);
    expect(result.midiQolInstalled).toBe(false);
    expect(result.daeInstalled).toBe(false);
    expect(result.catInstalled).toBe(false);
    expect(result.vision5eInstalled).toBe(false);
  });

  it("sets hasCore when midi-qol and dae are both active", () => {
    setMockModules({ "midi-qol": { active: true }, dae: { active: true } });
    const result = SystemHelpers.effectModules();
    expect(result.hasCore).toBe(true);
    expect(result.hasMonster).toBe(true);
    expect(result.midiQolInstalled).toBe(true);
    expect(result.daeInstalled).toBe(true);
  });

  it("does not set hasCore with only one of the core modules", () => {
    setMockModules({ "midi-qol": { active: true } });
    const result = SystemHelpers.effectModules();
    expect(result.hasCore).toBe(false);
    expect(result.midiQolInstalled).toBe(true);
  });

  it("detects the other effect modules", () => {
    setMockModules({
      tokenmagic: { active: true },
      auraeffects: { active: true },
      autoanimations: { active: true },
      "vision-5e": { active: true },
    });
    const result = SystemHelpers.effectModules();
    expect(result.tokenMagicInstalled).toBe(true);
    expect(result.auraeffectsInstalled).toBe(true);
    expect(result.autoAnimationsInstalled).toBe(true);
    expect(result.vision5eInstalled).toBe(true);
  });

  it("treats inactive modules as uninstalled", () => {
    setMockModules({ "midi-qol": { active: false }, dae: { active: false } });
    const result = SystemHelpers.effectModules();
    expect(result.midiQolInstalled).toBe(false);
    expect(result.daeInstalled).toBe(false);
  });

  it("detects Coven's Automation Toolkit", () => {
    setMockModules({ cat: { active: true } });
    expect(SystemHelpers.effectModules().catInstalled).toBe(true);
  });

  it("reads the Coven's Automation Toolkit integration switch from CAT's own setting", () => {
    setMockSettings({ "cat.ddbiIntegration": true });
    // the module is inactive: its setting is not consulted
    expect(SystemHelpers.catIntegrationEnabled()).toBe(false);
    setMockModules({ cat: { active: true } });
    expect(SystemHelpers.catIntegrationEnabled()).toBe(true);
    setMockSettings({ "cat.ddbiIntegration": false });
    expect(SystemHelpers.catIntegrationEnabled()).toBe(false);
  });

  it("treats an unregistered CAT setting as off", () => {
    setMockModules({ cat: { active: true } });
    const get = globals.game.settings.get;
    globals.game.settings.get = () => {
      throw new Error("not registered");
    };
    try {
      expect(SystemHelpers.catIntegrationEnabled()).toBe(false);
    } finally {
      globals.game.settings.get = get;
    }
  });

  it("only offers the Coven's Automation Toolkit integration once CAT has registered its setting", async () => {
    const settings = globals.game.settings;
    const originalRegistry = settings.settings;
    const originalSet = settings.set;
    const set = vi.fn(async () => true);
    settings.set = set;
    try {
      setMockModules({ cat: { active: true } });
      settings.settings = new Map();
      expect(SystemHelpers.catIntegrationAvailable()).toBe(false);
      await SystemHelpers.setCatIntegration(true);
      expect(set).not.toHaveBeenCalled();

      settings.settings = new Map([["cat.ddbiIntegration", {}]]);
      expect(SystemHelpers.catIntegrationAvailable()).toBe(true);
      await SystemHelpers.setCatIntegration(true);
      expect(set).toHaveBeenCalledWith("cat", "ddbiIntegration", true);

      setMockModules({ cat: { active: false } });
      expect(SystemHelpers.catIntegrationAvailable()).toBe(false);
    } finally {
      settings.settings = originalRegistry;
      settings.set = originalSet;
    }
  });

  it("caches the first result until the cache is cleared", () => {
    const first = SystemHelpers.effectModules();
    expect(first.midiQolInstalled).toBe(false);

    setMockModules({ "midi-qol": { active: true }, dae: { active: true } });
    const cached = SystemHelpers.effectModules();
    expect(cached).toBe(first);
    expect(cached.midiQolInstalled).toBe(false);

    globals.CONFIG.DDBI.EFFECT_CONFIG.MODULES = {};
    const fresh = SystemHelpers.effectModules();
    expect(fresh.midiQolInstalled).toBe(true);
    expect(fresh.hasCore).toBe(true);
  });
});

// =============================================================================
// dnd5e 6.1 detection and the language tree
// =============================================================================

describe("dnd5eSupports srdSubclassIdentifiers", () => {
  let originalTransformation: unknown;
  let originalFeatureTypes: unknown;

  beforeEach(() => {
    originalTransformation = globals.CONFIG.DND5E.transformation;
    originalFeatureTypes = globals.CONFIG.DND5E.featureTypes;
  });

  afterEach(() => {
    globals.CONFIG.DND5E.transformation = originalTransformation;
    globals.CONFIG.DND5E.featureTypes = originalFeatureTypes;
  });

  const setConfig = (spellLists: Set<string> | undefined, lineage: boolean) => {
    globals.CONFIG.DND5E.transformation = { presets: { wildshape: { settings: spellLists ? { spellLists } : {} } } };
    globals.CONFIG.DND5E.featureTypes = { race: { subtypes: lineage ? { lineage: "Lineage" } : {} } };
  };

  it("follows the Wild Shape preset's spell list when it has one", () => {
    setConfig(new Set(["subclass:circle-moon"]), false);
    expect(SystemHelpers.dnd5eSupports("srdSubclassIdentifiers")).toBe(true);
    setConfig(new Set(["subclass:moon"]), true);
    expect(SystemHelpers.dnd5eSupports("srdSubclassIdentifiers")).toBe(false);
  });

  it("falls back to the lineage subtype when legacy rules removed the spell list", () => {
    setConfig(undefined, true);
    expect(SystemHelpers.dnd5eSupports("srdSubclassIdentifiers")).toBe(true);
    setConfig(undefined, false);
    expect(SystemHelpers.dnd5eSupports("srdSubclassIdentifiers")).toBe(false);
  });
});

describe("dnd5eAtLeast", () => {
  it("answers from the running system version, and false before the system loads", () => {
    expect(SystemHelpers.dnd5eAtLeast("6.1.0")).toBe(false);
    withSystemVersion("6.0.6", () => expect(SystemHelpers.dnd5eAtLeast("6.1.0")).toBe(false));
    withSystemVersion("6.1.2", () => expect(SystemHelpers.dnd5eAtLeast("6.1.0")).toBe(true));
  });

  it("keeps the version across an awaited body and restores it afterwards", async () => {
    const seen = await withSystemVersionAsync("6.1.2", async () => {
      await Promise.resolve();
      return SystemHelpers.dnd5eAtLeast("6.1.0");
    });
    expect(seen).toBe(true);
    expect(SystemHelpers.dnd5eAtLeast("6.1.0")).toBe(false);
  });
});

describe("language tree", () => {
  let originalLanguages: unknown;

  beforeEach(() => {
    originalLanguages = globals.CONFIG.DND5E.languages;
  });

  afterEach(() => {
    globals.CONFIG.DND5E.languages = originalLanguages;
  });

  const modern = {
    standard: { label: "Standard", selectable: false, children: { common: "Common", draconic: "Draconic" } },
    exotic: {
      label: "Rare",
      selectable: false,
      children: {
        cant: "Thieves' Cant",
        druidic: "Druidic",
        primordial: { label: "Primordial", children: { ignan: "Ignan" } },
      },
    },
  };

  // the moves dnd5e's applyLegacyRules makes
  const legacy = {
    standard: { label: "Standard", selectable: false, children: { common: "Common" } },
    exotic: {
      label: "Exotic",
      selectable: false,
      children: { draconic: "Draconic", primordial: { label: "Primordial", children: { ignan: "Ignan" } } },
    },
    cant: "Thieves' Cant",
    druidic: "Druidic",
  };

  it("maps every key to its parent path and whether it can be picked", () => {
    globals.CONFIG.DND5E.languages = modern;
    const tree = SystemHelpers.languageTree();
    expect(tree.get("ignan")).toEqual({ parents: "exotic:primordial", selectable: true });
    expect(tree.get("exotic")).toEqual({ parents: "", selectable: false });
    expect(tree.get("primordial")).toEqual({ parents: "exotic", selectable: true });
    expect(tree.get("orcish")).toBeUndefined();
  });

  it("builds trait keys from the live tree, so legacy rules move Druidic, Thieves' Cant and Draconic", () => {
    const druidic = { value: "druidic", advancement: "exotic" };
    const cant = { value: "cant", advancement: "exotic" };
    const draconic = { value: "draconic", advancement: "standard" };

    globals.CONFIG.DND5E.languages = modern;
    expect(SystemHelpers.languageTraitKey(druidic)).toBe("exotic:druidic");
    expect(SystemHelpers.languageTraitKey(cant)).toBe("exotic:cant");
    expect(SystemHelpers.languageTraitKey(draconic)).toBe("standard:draconic");

    globals.CONFIG.DND5E.languages = legacy;
    expect(SystemHelpers.languageTraitKey(druidic)).toBe("druidic");
    expect(SystemHelpers.languageTraitKey(cant)).toBe("cant");
    expect(SystemHelpers.languageTraitKey(draconic)).toBe("exotic:draconic");
  });

  it("falls back to the dictionary group for a language dnd5e does not list", () => {
    globals.CONFIG.DND5E.languages = modern;
    expect(SystemHelpers.languageTraitKey({ value: "whalesong", advancement: "ddb" })).toBe("ddb:whalesong");
    expect(SystemHelpers.languageTraitKey({ value: "whalesong", advancement: "" })).toBe("whalesong");
    globals.CONFIG.DND5E.languages = undefined;
    expect(SystemHelpers.languageTraitKey({ value: "druidic", advancement: "exotic" })).toBe("exotic:druidic");
  });
});
