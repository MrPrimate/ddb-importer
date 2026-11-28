import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";
import { resetMockModules, setMockModules } from "../../../_setup/foundryMocks";

// DDB modifiers with no native dnd5e rule ("critical hits against you become normal hits",
// "Advantage on saves against spells") emit midi-qol and AC5e changes, each only when its module
// is active. Invented item names and restrictions shaped like DDB's.

const ddb: any = {
  character: {
    classes: [],
    modifiers: { class: [], race: [], background: [], feat: [], item: [], condition: [] },
    optionalClassFeatures: [],
    options: { class: [] },
    choices: { class: [] },
  },
};

const buildGenerator = (grantedModifiers: any[], type = "item"): any => new (EffectGenerator as any)({
  ddb,
  character: { flags: {}, system: {} },
  ddbItem: {
    definition: { name: "Test Armour", grantedModifiers, isConsumable: false, canEquip: true, canAttune: false },
  },
  document: { name: "Test Armour", effects: [], flags: {} },
  type,
  isCompendiumItem: true,
});

const modifier = (type: string, subType: string, restriction = ""): any => ({
  type, subType, restriction, bonusTypes: [], fixedValue: null, value: null, dice: null,
});

function withModules({ midi = false, ac5e = false }: { midi?: boolean; ac5e?: boolean }) {
  resetMockModules();
  setMockModules({
    ...(midi ? { "midi-qol": { active: true } } : {}),
    ...(ac5e ? { "automated-conditions-5e": { active: true } } : {}),
  });
  CONFIG.DDBI.EFFECT_CONFIG.MODULES.installedModules = {
    midiQolInstalled: midi, daeInstalled: false, ac5eInstalled: ac5e, auraeffectsInstalled: false,
    hasCore: false, hasMonster: false, tokenMagicInstalled: false, autoAnimationsInstalled: false,
    catInstalled: false, vision5eInstalled: false,
  } as any;
}

const keys = (generator: any) => generator.effect.system.changes.map((c: any) => `${c.key}=${c.value}`);

afterEach(() => {
  resetMockModules();
  CONFIG.DDBI.EFFECT_CONFIG.MODULES.installedModules = undefined as any;
});

describe("EffectGenerator._addCriticalHitImmunities", () => {
  const crit = [modifier("immunity", "critical-hits")];

  it("adds nothing without midi-qol or AC5e", () => {
    withModules({});
    const generator = buildGenerator(crit);
    generator._addCriticalHitImmunities();
    expect(keys(generator)).toEqual([]);
  });

  it("adds AC5e's noCritical grant when AC5e is active", () => {
    withModules({ ac5e: true });
    const generator = buildGenerator(crit);
    generator._addCriticalHitImmunities();
    expect(keys(generator)).toEqual(["flags.automated-conditions-5e.grants.attack.noCritical=1"]);
  });

  it("adds both twins when both modules are active", () => {
    withModules({ midi: true, ac5e: true });
    const generator = buildGenerator(crit);
    generator._addCriticalHitImmunities();
    expect(keys(generator)).toEqual([
      "flags.midi-qol.grants.noCritical.all=1",
      "flags.automated-conditions-5e.grants.attack.noCritical=1",
    ]);
  });
});

describe("EffectGenerator._addMagicalAdvantage", () => {
  it("scopes AC5e to spells, or spells and magical effects, from the restriction", () => {
    withModules({ ac5e: true });
    const spells = buildGenerator([modifier("advantage", "saving-throws", "Against Spells")]);
    spells._addMagicalAdvantage();
    expect(keys(spells)).toEqual(["flags.automated-conditions-5e.save.advantage=isSpell"]);

    const magical = buildGenerator([modifier("advantage", "saving-throws", "against spells and other magical effects")]);
    magical._addMagicalAdvantage();
    expect(keys(magical)).toEqual(["flags.automated-conditions-5e.save.advantage=isSpell || isMagical"]);
  });

  it("keeps midi's magic resistance and gives the Holy Avenger's aura restriction no AC5e twin", () => {
    withModules({ midi: true, ac5e: true });
    const aura = buildGenerator([modifier(
      "advantage",
      "saving-throws",
      "Against spells and magical effects within 10 ft. (or 30 ft. at level 17+) while holding the Holy Avenger",
    )]);
    aura._addMagicalAdvantage();
    expect(keys(aura)).toEqual(["flags.midi-qol.magicResistance.all=1"]);
  });

  it("matches an item restriction ending in a full stop, and gives features no AC5e twin", () => {
    withModules({ midi: true, ac5e: true });
    const item = buildGenerator([modifier("advantage", "saving-throws", "against spells.")]);
    item._addMagicalAdvantage();
    expect(keys(item)).toEqual([
      "flags.midi-qol.magicResistance.all=1",
      "flags.automated-conditions-5e.save.advantage=isSpell",
    ]);
    const feature = buildGenerator([modifier("advantage", "saving-throws", "Against Spells")], "feature");
    feature._addMagicalAdvantage();
    expect(keys(feature)).toEqual(["flags.midi-qol.magicResistance.all=1"]);
    const crit = buildGenerator([modifier("immunity", "critical-hits")], "feature");
    crit._addCriticalHitImmunities();
    expect(keys(crit)).toEqual(["flags.midi-qol.grants.noCritical.all=1"]);
  });

  it("reads the 2024 staff wording for AC5e only and keeps the aura exclusion after trimming a full stop", () => {
    withModules({ midi: true, ac5e: true });
    // midi's magic resistance would also cover non-spell magical effects
    const staff = buildGenerator([modifier("advantage", "saving-throws", "Against spells while holding the staff")]);
    staff._addMagicalAdvantage();
    expect(keys(staff)).toEqual(["flags.automated-conditions-5e.save.advantage=isSpell"]);
    const aura = buildGenerator([modifier(
      "advantage",
      "saving-throws",
      "Against spells and magical effects within 10 ft. (or 30 ft. at level 17+) while holding the Holy Avenger.",
    )]);
    aura._addMagicalAdvantage();
    // midi's (pre-existing) flag stays; the aura gets no AC5e twin
    expect(keys(aura)).toEqual(["flags.midi-qol.magicResistance.all=1"]);
  });

  it("keeps the item-only spellings off features", () => {
    withModules({ midi: true, ac5e: true });
    const feature = buildGenerator([modifier("advantage", "saving-throws", "against spells and other magical effects")], "feature");
    feature._addMagicalAdvantage();
    expect(keys(feature)).toEqual([]);
    const item = buildGenerator([modifier("advantage", "saving-throws", "Against Spells and other magical effects.")]);
    item._addMagicalAdvantage();
    expect(keys(item)).toEqual([
      "flags.midi-qol.magicResistance.all=1",
      "flags.automated-conditions-5e.save.advantage=isSpell || isMagical",
    ]);
  });

  it("ignores save advantage with an unrelated restriction", () => {
    withModules({ midi: true, ac5e: true });
    const other = buildGenerator([modifier("advantage", "saving-throws", "against being Charmed")]);
    other._addMagicalAdvantage();
    expect(keys(other)).toEqual([]);
  });
});
