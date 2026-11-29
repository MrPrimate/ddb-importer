import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";

// An "unarmored" AC bonus needs no armor worn (dnd5e 6.1 gathers the armor before effects), and a
// sense DDB limits to so many uses is an activity, not a constant. Invented modifiers.

const ddb: any = {
  character: {
    classes: [],
    modifiers: { class: [], race: [], background: [], feat: [], item: [], condition: [] },
    optionalClassFeatures: [],
    options: { class: [] },
    choices: { class: [] },
  },
};

const buildGenerator = (grantedModifiers: any[]): any => new (EffectGenerator as any)({
  ddb,
  character: { flags: {}, system: {} },
  ddbItem: { definition: { name: "Test Mask", grantedModifiers, isConsumable: false, canEquip: true, canAttune: true } },
  document: { name: "Test Mask", effects: [], flags: {} },
  type: "item",
  isCompendiumItem: true,
});

const modifier = (type: string, subType: string, extra: Record<string, any> = {}): any => ({
  type, subType, restriction: "", bonusTypes: [], fixedValue: null, value: null, dice: null, ...extra,
});

describe("EffectGenerator armor and limited senses", () => {
  const original = (globalThis as any).game.system;

  beforeEach(() => {
    vi.spyOn(foundry.utils, "isNewerVersion").mockImplementation((next, current) =>
      String(next).localeCompare(String(current), undefined, { numeric: true }) > 0);
  });

  afterEach(() => {
    (globalThis as any).game.system = original;
    vi.restoreAllMocks();
  });

  it("gates an unarmored AC bonus on wearing no armor from dnd5e 6.1", () => {
    (globalThis as any).game.system = { ...(original ?? {}), version: "6.1.0" };
    const generator = buildGenerator([modifier("bonus", "unarmored-armor-class", { value: 2, fixedValue: 2 })]);
    generator._addACBonusChanges("unarmored-armor-class");
    const [change] = generator.effect.system.changes;
    expect(change.key).toBe("system.attributes.ac.bonus");
    const conditions = typeof change.conditions === "string" ? JSON.parse(change.conditions) : change.conditions;
    expect(JSON.stringify(conditions)).toContain("\"o\":\"NOT\"");
    expect(JSON.stringify(conditions)).toContain("attributes.ac.equippedArmor.system.type.value");
  });

  it("leaves the unarmored bonus ungated before dnd5e 6.1, where the armor is not known yet", () => {
    (globalThis as any).game.system = { ...(original ?? {}), version: "6.0.6" };
    const generator = buildGenerator([modifier("bonus", "unarmored-armor-class", { value: 2, fixedValue: 2 })]);
    generator._addACBonusChanges("unarmored-armor-class");
    expect(generator.effect.system.changes[0].conditions).toBeUndefined();
  });

  it("makes no constant sense of a once-per-day one", () => {
    const generator = buildGenerator([
      modifier("set-base", "blindsight", { value: 30, restriction: "1/day" }),
      modifier("set-base", "truesight", { value: 15 }),
    ]);
    generator._addSenseBonus();
    expect(generator.effect.system.changes.map((c: any) => c.key)).toEqual(["system.attributes.senses.ranges.truesight"]);
  });

  it("reads a limited-use restriction", () => {
    expect(EffectGenerator.isLimitedUseRestriction("1/day")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("2 / Long Rest")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("once per day")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("While wearing the helm")).toBe(false);
    expect(EffectGenerator.isLimitedUseRestriction("")).toBe(false);
  });
});
