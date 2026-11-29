import EffectGenerator from "../../../../src/parser/enrichers/effects/EffectGenerator";

// An "unarmored" AC bonus needs no armor worn (dnd5e 6.1 gathers the armor before effects), a
// sense DDB limits to so many uses is an activity, not a constant, and an initiative bonus "while
// not incapacitated" is gated on that status. Invented modifiers.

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
  ddbItem: { definition: { name: "Test Mask", grantedModifiers, isConsumable: false, canEquip: true, canAttune: true } },
  document: { name: "Test Mask", effects: [], flags: {} },
  type,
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

  it("gates an initiative bonus restricted to not being incapacitated, and keeps the others ungated", () => {
    const generator = buildGenerator([
      modifier("bonus", "initiative", { value: 5, fixedValue: 5, restriction: "while not incapacitated" }),
      modifier("bonus", "initiative", { value: 2, fixedValue: 2, restriction: "if the bearer isn\u2019t incapacitated" }),
      modifier("bonus", "initiative", { value: 1, fixedValue: 1 }),
    ]);
    generator._addInitiativeBonuses();
    const changes = generator.effect.system.changes.map((c: any) => [c.key, c.value, c.conditions ? JSON.parse(c.conditions) : undefined]);
    expect(changes).toEqual([
      ["system.attributes.init.roll.bonus", "1", undefined],
      ["system.attributes.init.roll.bonus", "5 + 2", { o: "NOT", v: { k: "statuses.incapacitated", o: "gte", v: 1 } }],
    ]);
  });

  it("gates only on the bearer's own status, not an ally's", () => {
    const generator = buildGenerator([
      modifier("bonus", "initiative", { value: 3, fixedValue: 3, restriction: "if an ally isn't incapacitated" }),
      modifier("bonus", "initiative", { value: 1, fixedValue: 1, restriction: "as long as you aren't incapacitated" }),
    ]);
    generator._addInitiativeBonuses();
    expect(generator.effect.system.changes.map((c: any) => [c.value, Boolean(c.conditions)])).toEqual([["3", false], ["1", true]]);
  });

  it("leaves a feature's restricted initiative bonus to its enricher", () => {
    const generator = buildGenerator([
      modifier("bonus", "initiative", { value: 5, fixedValue: 5, restriction: "while not incapacitated" }),
    ], "feat");
    generator._addInitiativeBonuses();
    expect(generator.effect.system.changes.map((c: any) => [c.value, c.conditions])).toEqual([["5", undefined]]);
  });

  it("reads a limited-use restriction", () => {
    expect(EffectGenerator.isLimitedUseRestriction("1/day")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("2 / Long Rest")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("once per day")).toBe(true);
    expect(EffectGenerator.isLimitedUseRestriction("While wearing the helm")).toBe(false);
    expect(EffectGenerator.isLimitedUseRestriction("")).toBe(false);
  });
});
