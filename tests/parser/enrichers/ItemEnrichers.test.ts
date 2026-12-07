/**
 * A cross-section of the branchier equipment enrichers.
 *
 * Item enrichers are the least covered corner of the audit: the items suite
 * replays RAW muncher payloads, so `is2014` is fixed by whichever payload was
 * captured, and `documentStub` (which retypes an item entirely before parsing)
 * never shows up in the worksheet at all. As with the other audit suites, none
 * of it runs in CI.
 *
 * See ClassEnrichers.test.ts for why the barrel mocks below are needed and why
 * DDBDataUtils is filled in beforeAll rather than in the mock factory.
 */
const loggerMock = vi.hoisted(() => ({
  warn: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  verbose: vi.fn(),
}));

const parserLib = vi.hoisted(() => ({ DDBDataUtils: {} as any, DDBTemplateStrings: {} as any }));
const modules = vi.hoisted(() => ({ midiQolInstalled: true }));

vi.mock("../../../src/lib/_module", async () => ({
  logger: loggerMock,
  utils: (await vi.importActual<any>("../../../src/lib/Utils")).default,
  // Cannon resolves publisher book ids through it; its own imports are light
  // enough (config, Logger, Utils) not to re-enter the enricher tree.
  DDBSources: (await vi.importActual<any>("../../../src/lib/DDBSources")).default,
}));
vi.mock("../../../src/parser/spells/CharacterSpellFactory", () => ({ default: class {} }));
vi.mock("../../../src/parser/spells/DDBSpell", () => ({ default: class {} }));
vi.mock("../../../src/parser/lib/_module", () => parserLib);
vi.mock("../../../src/parser/enrichers/effects/_module", async () => ({
  AutoEffects: { effectModules: () => modules },
  EnchantmentEffects: {},
  ChangeHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/ChangeHelper")).default,
  BehaviorHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/BehaviorHelper")).default,
  EffectGenerator: {},
}));

import * as ItemEnrichers from "../../../src/parser/enrichers/item/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs, setDnd5e61Features } from "../../_fixtures/ddb/stubs";
import { findSRDItemSummon } from "../../../src/parser/companions/types/SRDItemSummonTable";
import { withSystemVersion } from "../../_fixtures/systemVersion";
import { artifactStage, dropAutoChanges, freeActivityWhenCast, itemActivityId, itemCastId, retributiveStrike, weaponDamageBonus, weaponRange } from "../../../src/parser/enrichers/item/_ItemActivities";

type TEnricher = new (options: any) => any;

beforeAll(async () => {
  // ChangeHelper's advantage/disadvantage getters read CONFIG.Dice.D20Roll.ADV_MODE
  installActivityConfigStubs();
  const { default: DDBDataUtils } = await import("../../../src/parser/lib/DDBDataUtils");
  for (const key of Object.getOwnPropertyNames(DDBDataUtils)) {
    if (typeof (DDBDataUtils as any)[key] === "function") {
      parserLib.DDBDataUtils[key] = (DDBDataUtils as any)[key].bind(DDBDataUtils);
    }
  }
  Object.assign(parserLib.DDBTemplateStrings, await import("../../../src/parser/lib/DDBTemplateStrings"));
});

function build(Enricher: TEnricher, options: Record<string, any> = {}): any {
  return makeEnricherData(Enricher, { name: "Test Item", ...options } as any);
}

/**
 * Runs an enricher's cleanup over casts shaped like the item parser's ("Spell (Test Item)", linked to
 * a compendium spell) and returns each cast activity by spell name, for checking the charges, DCs and
 * details settled there.
 */
async function parsedCasts(Enricher: TEnricher, spells: string[], options: Record<string, any> = {}): Promise<Record<string, any>> {
  const activities: Record<string, any> = Object.fromEntries(spells.map((spell, index) => [
    `cast${index}`,
    {
      type: "cast",
      name: `${spell} (Test Item)`,
      consumption: { targets: [] },
      spell: { uuid: `Compendium.test.spells.Item.cast${index}`, challenge: {} },
    },
  ]));
  // enrichers read the item from either the options or the parser, so both get it
  const data = { name: options.name ?? "Test Item", system: { activities } };
  await build(Enricher, { ...options, data, ddbParser: { ...options.ddbParser, data } }).cleanup();
  return Object.fromEntries(spells.map((spell, index) => [spell, activities[`cast${index}`]]));
}

describe("AlchemistsFire", () => {
  const Enricher = ItemEnrichers.AlchemistsFire;

  it("is a dex attack in 2014 and a dex save in 2024", () => {
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.type).toBe("attack");
    expect(legacy.activity.data.attack).toMatchObject({ ability: "dex", type: { value: "ranged" } });
    expect(legacy.activity.data.save).toBeUndefined();

    const modern = build(Enricher);
    expect(modern.type).toBe("save");
    expect(modern.activity.data.save).toMatchObject({ ability: ["dex"], dc: { calculation: "dex" } });
    expect(modern.activity.data.attack).toBeUndefined();
  });

  it("spends the stack's quantity in both rulesets and keeps the emptied flask", () => {
    expect(build(Enricher, { is2014: true }).activity.addItemConsume).toBe(true);
    expect(build(Enricher).activity.addItemConsume).toBe(true);
    // only the throw spends a flask, not the parser's turn-start Damage activity
    expect(build(Enricher, { is2014: true }).activity.primaryOnly).toBe(true);
    expect(build(Enricher).activity.primaryOnly).toBe(true);
    // the last flask stays at quantity 0 so its follow-up activities are still on the item
    expect(build(Enricher, { is2014: true }).override).toEqual({ spendOwnQuantity: true });
    expect(build(Enricher).override).toEqual({ spendOwnQuantity: true });
  });

  it("adds the extinguish check only in 2014, where Burning does not exist", () => {
    const check = build(Enricher, { is2014: true }).additionalActivities[0];
    expect(check.init.name).toBe("Extinguish Flames Check");
    // putting the flames out is the burning creature's action and spends no flask
    expect(check.overrides.noConsumeTargets).toBe(true);
    expect(build(Enricher).additionalActivities).toBeNull();

    expect(build(Enricher, { is2014: true }).effects[0].statuses).toBeUndefined();
    expect(build(Enricher).effects[0].statuses).toEqual(["Burning"]);
    expect(build(Enricher, { is2014: true }).effects[0].name).toBe("Alchemist's Fire: Burning");
    expect(build(Enricher).effects[0].name).toBe("Alchemist's Fire: Burning");
  });
});

describe("PotionOfHealing", () => {
  const Enricher = ItemEnrichers.PotionOfHealing;

  it("is an action in 2014 and a bonus action in 2024", () => {
    expect(build(Enricher, { is2014: true }).activity.activationType).toBe("action");
    expect(build(Enricher).activity.activationType).toBe("bonus");
    expect(build(Enricher).type).toBe("heal");
  });

  it("forces the 2014 ruleset for a Player's Handbook (2014) printing", () => {
    // sourceId 1 is the 2014 PHB; DDB ships both printings under one name
    const phb2014 = build(Enricher, { ddbParser: { ddbDefinition: { sources: [{ sourceId: 1 }] } } });
    expect(phb2014.override.data["flags.ddbimporter"]).toEqual({ is2014: true, is2024: false });
    expect(phb2014.override.data.system.source.rules).toBe("2014");

    const other = build(Enricher, { ddbParser: { ddbDefinition: { sources: [{ sourceId: 145 }] } } });
    expect(other.override).toEqual({});
    // and no sources at all must not throw
    expect(build(Enricher, { ddbParser: { ddbDefinition: {} } }).override).toEqual({});
  });
});

describe("Cannon", () => {
  const Enricher = ItemEnrichers.Cannon;
  const withSources = (...sourceIds: number[]) =>
    build(Enricher, { ddbParser: { ddbDefinition: { sources: sourceIds.map((sourceId) => ({ sourceId })) } } });

  // "Cannon" is a name other publishers use too, so the enricher gates on the
  // DDB source. 164/197/281 are the Mage Hand Press books in category 32.
  it.each([164, 197, 281])("sets cannonballs for a Mage Hand Press cannon (source %i)", (sourceId) => {
    expect(withSources(sourceId).isMageHandPress).toBe(true);
    expect(withSources(sourceId).override).toEqual({ data: { "system.ammunition.type": "cannonballs" } });
  });

  it.each([2, 249])("leaves another publisher's cannon alone (source %i)", (sourceId) => {
    expect(withSources(sourceId).isMageHandPress).toBe(false);
    expect(withSources(sourceId).override).toEqual({});
  });

  it("matches when the publisher is one of several sources", () => {
    expect(withSources(2, 197).isMageHandPress).toBe(true);
  });

  it("does not throw when the item lists no sources", () => {
    expect(withSources().isMageHandPress).toBe(false);
    expect(build(Enricher, { ddbParser: { ddbDefinition: {} } }).override).toEqual({});
  });

  // foundry's mergeObject only expands dotted keys at depth 0, so nesting this
  // under a `system` object would write a literal "ammunition.type" key
  it("keeps the dotted path at the top level of data", () => {
    expect(Object.keys(withSources(197).override.data)).toEqual(["system.ammunition.type"]);
  });
});

describe("AirRender", () => {
  const Enricher = ItemEnrichers.AirRender;

  // Air Render is a shortbow that fires no ammunition, so the override clears
  // the type the weapon parser assigns.
  it("clears the ammunition type and the magical bonus", () => {
    expect(build(Enricher).override.data).toEqual({
      "system.magicalBonus": null,
      "system.ammunition.type": "",
    });
  });

  // Regression: both were nested under a `system` object, where mergeObject
  // does not expand them. The item kept its parser assigned ammunition type
  // (arrow) and gained a literal "ammunition.type" property instead.
  it("keeps dotted paths at the top level of data", () => {
    const data = build(Enricher).override.data;
    expect(data.system).toBeUndefined();
    for (const key of Object.keys(data)) expect(key.startsWith("system.")).toBe(true);
  });
});

describe("JavelinOfLightning", () => {
  const Enricher = ItemEnrichers.JavelinOfLightning;

  it("clears the DDB uses and keeps the item from self-destructing", () => {
    for (const is2014 of [true, false]) {
      const override = build(Enricher, { is2014 }).override;
      expect(override.retainUseSpent).toBe(true);
      expect(override.data.system.uses).toMatchObject({ max: "", recovery: [], autoDestroy: false });
    }
  });

  it("only 2024 restates the base damage as piercing plus lightning", () => {
    expect(build(Enricher, { is2014: true }).override.data.system.damage).toBeUndefined();
    expect(build(Enricher).override.data.system.damage.base).toMatchObject({
      number: 1,
      denomination: 6,
      types: ["piercing", "lightning"],
    });
  });

  it("adds the lightning bolt without the auto-generated activities", () => {
    const e = build(Enricher);
    expect(e.additionalActivities.map((a: any) => a.init?.name ?? a.action?.name)).toContain("Lightning Bolt");
    expect(e.addAutoAdditionalActivities).toBe(false);
    expect(e.activity.noConsumeTargets).toBe(true);
  });

  it("only 2014 strikes the bolt's target with a thrown attack adding 4d6 lightning", () => {
    expect(build(Enricher).additionalActivities.map((a: any) => a.init.name)).toEqual(["Lightning Bolt"]);
    const strike = build(Enricher, { is2014: true }).additionalActivities.find((a: any) => a.init.name === "Lightning Bolt Strike");
    expect(strike.init.type).toBe("attack");
    expect(strike.overrides.data.damage.includeBase).toBe(true);
    expect(strike.overrides.data.damage.parts[0]).toMatchObject({ number: 4, denomination: 6, types: ["lightning"] });
    expect(strike.overrides.noConsumeTargets).toBe(true);
    expect(strike.build.activationOverride).toMatchObject({ type: "special" });
    expect(strike.build.generateRange).toBe(false);
  });

  it("starts the 2014 strike in the thrown mode", async () => {
    const data: any = { name: "Test Item", system: { activities: {} } };
    const e = build(Enricher, { is2014: true, data, ddbParser: { data } });
    const strike = e.additionalActivities.find((a: any) => a.init.name === "Lightning Bolt Strike");
    await e.cleanup();
    expect(data.flags.dnd5e.last).toEqual({ [strike.init.id]: { attackMode: "thrown" } });
  });
});

describe("WandOfOrcus", () => {
  const Enricher = ItemEnrichers.WandOfOrcus;

  it("retypes the wand into a mace before parsing", () => {
    // documentStub runs ahead of the normal item pipeline and never appears in
    // the audit worksheet, so nothing else asserts this retype
    const stub = build(Enricher).documentStub;
    expect(stub).toMatchObject({
      documentType: "weapon",
      parsingType: "weapon",
      replaceDefaultActivity: true,
      systemType: { value: "simpleM", baseItem: "mace" },
    });
    expect(stub.copySRD.uuid).toBe("Compendium.dnd5e.items.Item.Ajyq6nGwF7FtLhDQ");
  });

  it("adds the attunement save and suppresses the auto activities", () => {
    const e = build(Enricher);
    expect(e.additionalActivities.map((a: any) => a.init.name)).toContain("Save vs Attunement");
    expect(e.addAutoAdditionalActivities).toBe(false);
  });
});

describe("MistypedCrossbow", () => {
  const Enricher = ItemEnrichers.MistypedCrossbow;

  // DDB source 225 ships these with type "Ammunition" and no damage, range,
  // properties or category, so they import as consumable ammo without the stub
  it.each([
    ["Silent Hand Crossbow", "martialR", "handcrossbow", "Compendium.dnd5e.equipment24.Item.phbwepHandCrossb"],
    ["Silent Heavy Crossbow", "martialR", "heavycrossbow", "Compendium.dnd5e.equipment24.Item.phbwepHeavyCross"],
    ["Silent Light Crossbow", "simpleR", "lightcrossbow", "Compendium.dnd5e.equipment24.Item.phbwepLightCross"],
    ["Ghaal'Shaarat Hand Crossbow +3", "martialR", "handcrossbow", "Compendium.dnd5e.equipment24.Item.phbwepHandCrossb"],
    ["Ghaal'Shaarat Light Crossbow +1", "simpleR", "lightcrossbow", "Compendium.dnd5e.equipment24.Item.phbwepLightCross"],
  ])("retypes %s into a weapon with the right base", (name, systemType, baseItem, uuid) => {
    const stub = build(Enricher, { name, ddbParser: { originalName: name } }).documentStub;
    expect(stub).toMatchObject({
      documentType: "weapon",
      parsingType: "weapon",
      systemType: { value: systemType, baseItem },
    });
    expect(stub.copySRD.uuid).toBe(uuid);
  });

  it("copies the 2014 crossbow for legacy content", () => {
    const name = "Ghaal'Shaarat Heavy Crossbow +2";
    const stub = build(Enricher, { name, is2014: true, ddbParser: { originalName: name } }).documentStub;
    expect(stub.copySRD.uuid).toBe("Compendium.dnd5e.items.Item.RmP0mYRn2J7K26rX");
  });

  it("leaves a weapon that is not a crossbow alone", () => {
    const name = "Ghaal'Shaarat Longsword +1";
    expect(build(Enricher, { name, ddbParser: { originalName: name } }).documentStub).toBeNull();
  });
});

describe("GhaalShaaratWeapon", () => {
  const Enricher = ItemEnrichers.GhaalShaaratWeapon;

  function applyOverride(name: string, doc: any): any {
    const e = build(Enricher, { name, ddbParser: { originalName: name } });
    e.override.func({ enricher: { data: doc } });
    return doc;
  }

  function weaponDoc(value: string, properties: string[], range: any): any {
    return { type: "weapon", system: { type: { value, baseItem: "" }, properties, range } };
  }

  // every ghaal'shaarat has the Returning Weapon trait, none of the DDB
  // definitions carry the Thrown property
  it("adds thrown and returning to a melee weapon, with the 30/120 thrown range", () => {
    const doc = applyOverride(
      "Ghaal'Shaarat Longsword +1",
      weaponDoc("martialM", ["ver", "mgc"], { value: 5, long: null, units: "ft", reach: null }),
    );
    expect(doc.system.properties).toEqual(["ver", "mgc", "thr", "ret"]);
    expect(doc.system.range).toEqual({ value: 30, long: 120, units: "ft", reach: null });
  });

  it("keeps the longer range of a ranged weapon", () => {
    const doc = applyOverride(
      "Ghaal'Shaarat Longbow +2",
      weaponDoc("martialR", ["amm", "hvy", "two"], { value: 150, long: 600, units: "ft", reach: null }),
    );
    expect(doc.system.properties).toEqual(["amm", "hvy", "two", "thr", "ret"]);
    expect(doc.system.range).toEqual({ value: 150, long: 600, units: "ft", reach: null });
  });

  it("still retypes the crossbow variants DDB entered as ammunition", () => {
    const name = "Ghaal'Shaarat Hand Crossbow +1";
    const stub = build(Enricher, { name, ddbParser: { originalName: name } }).documentStub;
    expect(stub).toMatchObject({ documentType: "weapon", systemType: { baseItem: "handcrossbow" } });
  });
});

describe("EldritchClawTattoo", () => {
  it("pairs the Eldritch Maul activity with an effect of the same name", () => {
    // the effect is matched to the activity by name, so a rename in one place
    // orphans the other
    const e = build(ItemEnrichers.EldritchClawTattoo);
    const activityNames = e.additionalActivities.map((a: any) => a.init?.name ?? a.action?.name);
    expect(activityNames).toContain("Eldritch Maul");
    expect(e.effects.map((effect: any) => effect.name)).toContain("Eldritch Maul");
  });
});

describe("ArrowCatchingShield", () => {
  it("keeps the ranged AC bonus as a standing transfer effect the reaction does not apply", () => {
    const hints = build(ItemEnrichers.ArrowCatchingShield).effects;
    for (const hint of hints) {
      expect(hint.activityMatch).toBeUndefined();
      expect(hint.options).toMatchObject({ transfer: true, durationSeconds: null, expiry: null });
    }
    const [ac5e, manual] = hints;
    expect(ac5e.ac5eOnly).toBe(true);
    expect(ac5e.changes).toBeUndefined();
    expect(ac5e.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.modifyAC",
      value: "bonus=2; actionType.rwak || actionType.rsak",
    });
    // a live flat bonus would also count against melee attacks
    expect(manual.ac5eNever).toBe(true);
    expect(manual.options.disabled).toBe(true);
    expect(manual.changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "2" });
  });
});

describe("granted fly speeds go to whoever uses the item, not whoever carries it", () => {
  it("Broom of Flying applies Riding Broom from Mount Broom and leaves it open-ended", () => {
    const e = build(ItemEnrichers.BroomOfFlying);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Mount Broom", targetType: "self", activationType: "action" });
    // an applied effect with no expiry would otherwise inherit a counted activity duration
    expect(e.activity.data.duration.units).toBe("spec");
    expect(build(ItemEnrichers.BroomOfFlying, { is2014: true }).activity.activationType).toBe("special");
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Send Alone or Recall"]);
    // DDB's unconditional "set flying speed" modifier must not survive as a passive effect
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({
      activityMatch: "Mount Broom",
      statuses: ["Flying"],
      options: { transfer: false, durationSeconds: null, expiry: null },
    });
    expect(e.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.movement.speeds.fly", "50"],
      ["system.attributes.movement.hover", "true"],
    ]);
  });

  it("Pixie Dust spends the packet to give one creature fly 30 and hover for a minute", () => {
    const e = build(ItemEnrichers.PixieDust);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Sprinkle Dust", targetType: "creature", addItemConsume: true });
    expect(e.activity.data.range).toMatchObject({ value: "5", units: "ft" });
    expect(e.activity.data.duration).toMatchObject({ value: "1", units: "minute" });
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects[0].options).toMatchObject({ transfer: false, durationSeconds: 60 });
    expect(e.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.movement.speeds.fly", "30"],
      ["system.attributes.movement.hover", "true"],
    ]);
  });
});

describe("FlameTongue", () => {
  const Enricher = ItemEnrichers.FlameTongue;
  const fireMod = (restriction: string, diceString = "2d6") => ({
    ddbParser: {
      ddbDefinition: { grantedModifiers: [{ type: "damage", subType: "fire", dice: { diceString }, restriction }] },
    },
  });

  it("sets the blade ablaze with a self enchantment in place of the parser's restricted attack", () => {
    const e = build(Enricher, fireMod("While Flaming"));
    expect(e.addAutoAdditionalActivities).toBe(false);
    expect(e.additionalActivities).toHaveLength(1);
    const engulf = e.additionalActivities[0];
    expect(engulf.init).toMatchObject({ name: "Engulf in Flames", type: "enchant" });
    expect(engulf.overrides).toMatchObject({ noeffect: false, activationType: "bonus" });
    expect(engulf.overrides.data.enchant).toEqual({ self: true });
    // a counted duration would be stamped onto the open-ended enchantment
    expect(engulf.overrides.data.duration.units).toBe("spec");
  });

  it("adds DDB's fire dice through the enchantment and carries the light as a transferring rider", () => {
    const [ablaze, light] = build(Enricher, fireMod("While the sword is ablaze", "3d6")).effects;
    expect(ablaze).toMatchObject({ type: "enchant", activityMatch: "Engulf in Flames" });
    expect(ablaze.changes.map((c: any) => [c.key, c.value])).toEqual([
      ["name", "{} (Ablaze)"],
      ["system.damage.parts", "[[\"3d6\", \"fire\"]]"],
      // the toggle's next use removes the enchantment, so it reads as the way to put the flames out
      ["activities[enchant].name", "Extinguish Flames"],
    ]);
    expect(ablaze.data.flags.ddbimporter.effectRiders).toEqual([light.data._id]);
    expect(ablaze.options.showIcon).toBe(2);
    expect(light.options.showIcon).toBeUndefined();

    expect(light.options.transfer).toBe(true);
    expect(light.activityMatch).toBeUndefined();
    expect(light.tokenChanges.slice(0, 2).map((c: any) => [c.key, c.type, c.value])).toEqual([
      ["token.light.bright", "upgrade", "40"],
      ["token.light.dim", "upgrade", "80"],
    ]);
  });

  it("strips the fire dice the parser bakes into the attack only when DDB leaves them unrestricted", () => {
    const parts = () => [
      { number: 1, denomination: 8, types: ["radiant"] },
      { number: 2, denomination: 6, types: ["fire"] },
    ];

    const baked = { damage: { parts: parts() } };
    build(Enricher, fireMod("")).activity.func({ activity: baked });
    expect(baked.damage.parts).toEqual([{ number: 1, denomination: 8, types: ["radiant"] }]);

    const restricted = { damage: { parts: parts() } };
    build(Enricher, fireMod("While Flaming")).activity.func({ activity: restricted });
    expect(restricted.damage.parts).toHaveLength(2);
  });

  it("falls back to 2d6 when the payload has no fire modifier", () => {
    expect(build(Enricher).flameDice).toBe("2d6");
  });
});

describe("hazard gear regions", () => {
  it("Caltrops place a region that fires a save carrying the speed rider", () => {
    const e = build(ItemEnrichers.Caltrops);
    expect(e.type).toBe("utility");
    expect(e.activity.data.behaviors[0].config.events).toEqual(["tokenEnter"]);
    expect(e.activity.data.behaviors[0].config.args.activityName).toBe("Caltrops Save");
    const save = e.additionalActivities[0];
    expect(save.init).toEqual({ name: "Caltrops Save", type: "save" });
    expect(save.build.saveOverride.dc.formula).toBe("15");
    expect(save.build.generateConsumption).toBe(false);
    expect(save.overrides.data.damage.onSave).toBe("none");
    // applied by the save the region fires, never passively to whoever carries the bag
    expect(e.effects[0]).toMatchObject({ activityMatch: "Caltrops Save", options: { transfer: false } });
    expect(e.effects[0].changes[0].key).toBe("system.attributes.movement.multiplier");
    expect(build(ItemEnrichers.Caltrops, { is2014: true }).effects[0].changes[0].key).toBe("system.attributes.movement.bonus");
  });

  it("Ball Bearings place a region that fires a prone save", () => {
    const e = build(ItemEnrichers.BallBearings);
    expect(e.type).toBe("utility");
    expect(e.activity.data.behaviors[0].config.events).toEqual(["tokenEnter"]);
    expect(e.activity.data.behaviors[0].config.args.activityName).toBe("Ball Bearings Save");
    expect(e.additionalActivities[0].init).toEqual({ name: "Ball Bearings Save", type: "save" });
    expect(e.additionalActivities[0].build.saveOverride.dc.formula).toBe("10");
    expect(e.effects[0]).toMatchObject({ activityMatch: "Ball Bearings Save", statuses: ["Prone"], options: { transfer: false } });
  });

  it("Oil pours without burning; lighting it places the 2-round fire that burns on entry or turn end", () => {
    const e = build(ItemEnrichers.Oil);
    expect(e.activity).toMatchObject({ name: "Douse a Space", addItemConsume: true, noTemplate: true });
    expect(e.activity.data.behaviors).toBeUndefined();
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Light the Oil", "Burning Oil Damage", "Douse a Creature"]);
    const [light] = e.additionalActivities;
    expect(light.init.type).toBe("utility");
    expect(light.build.targetOverride.template).toMatchObject({ type: "square", size: "5" });
    expect(light.build.durationOverride).toMatchObject({ value: "2", units: "round" });
    const macro = light.overrides.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config).toMatchObject({ events: ["tokenEnter", "tokenTurnEnd"], enterOn: "movement", args: { activityName: "Burning Oil Damage" } });
  });
});

describe("MoonSickle", () => {
  it("limits the healing die to spells, cantrips included", () => {
    const effects = build(ItemEnrichers.MoonSickle).effects;
    expect(effects[0].changes).toEqual([
      expect.objectContaining({ key: "healing", value: "1d4", type: "dnd5e.bonus" }),
    ]);
    // "when you cast a spell that restores hit points": Lay on Hands and potions are not spells,
    // and only a spell carries item.level, so the filter is a positive test on that
    expect(JSON.parse(effects[0].changes[0].conditions)).toEqual({ k: "item.level", o: "gte", v: 0 });
  });
});

/**
 * Unarmed magic items split two ways. A plain numeric bonus is a rule change gated on the attack
 * classification, which needs no enchantment and no user action. Anything that changes the strike
 * itself - its die, its damage type, or making it magical - can only be an enchantment, because a
 * rule change cannot mutate another item.
 */
describe("unarmed magic items", () => {
  const unarmed = { k: "roll.attack.classification", o: "in", v: ["unarmed", "natural"] };

  it("gives Wraps of Dyamak a bonus per vestige state", () => {
    for (const [name, bonus] of [["Wraps of Dyamak (Dormant)", "1"], ["Wraps of Dyamak (Awakened)", "2"],
      ["Wraps of Dyamak (Exalted)", "3"], ["Wraps of Dyamak", "3"]] as const) {
      const changes = build(ItemEnrichers.WrapsOfDyamak, { name }).effects[0].changes ?? [];
      expect(changes.map((c: any) => `${c.key}:${c.value}`)).toEqual([`attack:${bonus}`, `damage:${bonus}`]);
      for (const change of changes) expect(JSON.parse(String(change.conditions))).toEqual(unarmed);
    }
  });

  it("scales the Broodslinger spikes by rarity and types the damage", () => {
    for (const [name, damage] of [["Broodslinger (Uncommon)", "1"], ["Broodslinger (Rare)", "1d4"],
      ["Broodslinger (Very Rare)", "2d4"], ["Broodslinger", "1"]] as const) {
      const changes = build(ItemEnrichers.Broodslinger, { name }).effects[0].changes ?? [];
      expect(changes).toEqual([
        expect.objectContaining({ key: "damage", value: `${damage}[piercing]`, type: "dnd5e.bonus" }),
      ]);
      expect(JSON.parse(String(changes[0].conditions))).toEqual(unarmed);
    }
  });

  it("splits Demon Padded Armor between a rule and an enchantment", () => {
    const enricher = build(ItemEnrichers.DemonArmor, { name: "Demon Padded Armor" });
    const [bonusEffect, enchantEffect] = enricher.effects;

    // the +1 needs no user action
    expect((bonusEffect.changes ?? []).map((c: any) => `${c.key}:${c.value}`)).toEqual(["attack:1", "damage:1"]);
    expect(JSON.parse(String(bonusEffect.changes[0].conditions))).toEqual(unarmed);

    // the 1d8 slashing rewrites the strike, which only an enchantment can do
    expect(enchantEffect.type).toBe("enchant");
    expect((enchantEffect.changes ?? []).map((c: any) => `${c.key}=${c.value}`)).toEqual([
      "system.damage.base.number=1",
      "system.damage.base.denomination=8",
      "system.damage.base.custom.enabled=false",
      "system.damage.base.types=slashing",
      "system.damage.base.types=-bludgeoning",
    ]);
    // the Unarmed Strike item's weapon type is "natural", which is what the restriction matches
    expect(enricher.activity.data.restrictions).toMatchObject({ type: "weapon", categories: ["natural"] });
  });

  it("makes the Hypnovulfen bite an enchantment, not a bonus", () => {
    const effects = build(ItemEnrichers.HypnovulfenFigure, { name: "Hypnovulfen Figure" }).effects;
    expect(effects).toHaveLength(1);
    expect(effects[0].type).toBe("enchant");
    expect((effects[0].changes ?? []).map((c: any) => c.value)).toContain("piercing");
  });

  it("adds a damage type option to the elemental potions without losing the drink", () => {
    for (const [name, type] of [["Salamander Sauce", "fire"], ["Last Rites Rum", "necrotic"]] as const) {
      const enricher = build(ItemEnrichers.UnarmedElementalPotion, { name });
      // the enchantment is an additional activity, so the parsed self-damage activity survives
      const [additional] = enricher.additionalActivities;
      expect(additional.init).toMatchObject({ name: expect.stringContaining("Empower Unarmed Strikes"), type: "enchant" });
      expect(additional.overrides.data.restrictions).toMatchObject({ categories: ["natural"] });

      const [effect] = enricher.effects;
      expect(effect.type).toBe("enchant");
      expect(effect.options.durationSeconds).toBe(3600);
      // an added type is an extra option at roll time, the Sacred Weapon idiom
      expect(effect.changes).toEqual([
        expect.objectContaining({ key: "system.damage.base.types", value: type, type: "add" }),
      ]);
    }
  });

  it("gives Shepherd's Bane a timed claw enchantment", () => {
    const enricher = build(ItemEnrichers.ShepherdsBane, { name: "Shepherd’s Bane" });
    expect(enricher.effects[0].type).toBe("enchant");
    expect(enricher.effects[0].options.durationSeconds).toBe(3600);
    expect((enricher.effects[0].changes ?? []).map((c: any) => c.value)).toContain("slashing");
  });
});

// The item parser carries at most one save and parses no checks at all, so an
// item describing a second roll needs an enricher to build it. See
// docs/multi-roll-items.md for the rest of the candidates.
describe("items with more than one roll", () => {
  it("gives Muscle Graft both of its Constitution saves", () => {
    const enricher = build(ItemEnrichers.MuscleGraft, { name: "Muscle Graft" });

    // DDB writes this one as a "save" rather than a "saving throw"
    expect(enricher.activity.name).toBe("Attunement Save");
    expect(enricher.activity.data.save).toMatchObject({ ability: ["con"], dc: { formula: "15" } });

    expect(enricher.additionalActivities).toHaveLength(1);
    const curse = enricher.additionalActivities[0];
    expect(curse.init.name).toBe("Curse: Weekly Save");
    expect(curse.build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "10" } });

    // the failed attunement save costs 2 Constitution; the minimum of 1 is manual
    expect(enricher.effects[0]).toMatchObject({ activityMatch: "Attunement Save" });
    expect(enricher.effects[0].changes).toEqual([
      expect.objectContaining({ key: "system.abilities.con.value", value: "-2" }),
    ]);
  });

  it("puts the Sugarbomb's bite check in front of its nausea save", () => {
    const enricher = build(ItemEnrichers.EverlastingSugarbomb, { name: "Everlasting Sugarbomb" });

    expect(enricher.type).toBe("check");
    // check.ability is a single StringField, so the "or Constitution" half of the
    // choice lives in the activation condition
    expect(enricher.activity.data.check).toMatchObject({ ability: "str", dc: { formula: "25" } });
    expect(enricher.activity.activationCondition).toContain("Constitution");

    expect(enricher.additionalActivities[0].init.name).toBe("Nausea Save");
    expect(enricher.additionalActivities[0].build.saveOverride).toMatchObject({
      ability: ["con"],
      dc: { formula: "16" },
    });
    expect(enricher.effects[0]).toMatchObject({
      statuses: ["Poisoned"],
      activityMatch: "Nausea Save",
      options: { durationSeconds: 60 },
    });
  });

  it("builds the Sphere of Annihilation's SRD activity set", () => {
    const enricher = build(ItemEnrichers.SphereOfAnnihilation, { name: "Sphere of Annihilation" });

    // the Dexterity save and its damage differ between printings and both parse
    // correctly, so the enricher only names it - and strips the template the parser
    // reads out of the planar-portal table's "180 feet of the sphere"
    expect(enricher.activity).toMatchObject({
      name: "Touched by the Sphere",
      activationCondition: "A creature's space the sphere enters",
      noTemplate: true,
    });

    expect(enricher.additionalActivities.map((a: any) => a.init.name))
      .toEqual(["Engulfed", "Control the Sphere"]);

    const [engulfed, control] = enricher.additionalActivities;
    expect(engulfed.init.type).toBe("damage");
    expect(control.init.type).toBe("check");
    expect(control.build.checkOverride).toMatchObject({
      ability: "int",
      associated: ["arc"],
      dc: { formula: "25" },
    });
  });

  it("doubles the sphere's touch damage for the 2024 reprint", () => {
    const legacy = build(ItemEnrichers.SphereOfAnnihilation, { name: "Sphere of Annihilation", is2014: true });
    const modern = build(ItemEnrichers.SphereOfAnnihilation, { name: "Sphere of Annihilation", is2014: false });

    expect(legacy.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 4, denomination: 10 });
    expect(modern.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 8, denomination: 10 });
  });

  it("builds the Bag of Beans' SRD activity set", () => {
    const enricher = build(ItemEnrichers.BagOfBeans, { name: "Bag of Beans" });

    // the parser reads the DC 15 save but scoops the d100 table's dice in with it
    expect(enricher.activity.name).toBe("Dump Beans");
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(enricher.activity.damageParts).toHaveLength(1);
    expect(enricher.activity.data.damage.onSave).toBe("half");
    expect(enricher.activity.data.target.template).toMatchObject({ type: "sphere", size: "10" });

    expect(enricher.additionalActivities.map((a: any) => a.init.name)).toEqual(["Count Beans", "Plant Bean"]);
    // a negative consumption ADDS uses: rolling Count Beans sets the bean count
    expect(enricher.additionalActivities[0].overrides.data.consumption.targets[0])
      .toMatchObject({ type: "itemUses", value: "-3d4" });
    // the bag starts empty so Count Beans' negative consumption can set the count
    expect(enricher.override.uses).toMatchObject({ spent: 12, max: "12" });

    // the table-derived "Damage" activity the parser would otherwise add
    expect(enricher.addAutoAdditionalActivities).toBe(false);
  });

  it("burns for fire in 2014 and force in the 2024 reprint", () => {
    const legacy = build(ItemEnrichers.BagOfBeans, { name: "Bag of Beans", is2014: true });
    const modern = build(ItemEnrichers.BagOfBeans, { name: "Bag of Beans", is2014: false });

    expect(legacy.activity.damageParts[0].types).toEqual(["fire"]);
    expect(modern.activity.damageParts[0].types).toEqual(["force"]);
  });

  it("explodes for 5d4 however many beans are dumped", () => {
    const legacy = build(ItemEnrichers.BagOfBeans, { name: "Bag of Beans", is2014: true });
    const modern = build(ItemEnrichers.BagOfBeans, { name: "Bag of Beans", is2014: false });

    for (const enricher of [legacy, modern]) {
      expect(enricher.activity.damageParts[0]).toMatchObject({ number: 5, denomination: 4, scaling: { mode: "none" } });
    }
    // 2014 dumps the whole bag; the 2024 reprint picks how many beans to dump
    expect(legacy.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "@item.uses.value" });
    expect(legacy.activity.addScalingMode).toBeUndefined();
    expect(modern.activity).toMatchObject({
      addItemConsume: true,
      itemConsumeValue: 1,
      addScalingMode: "amount",
      addConsumptionScalingMax: "@item.uses.value",
    });
  });

  it("makes the Rod of Lordly Might a +3 mace with separately recovering properties", () => {
    const legacy = build(ItemEnrichers.RodOfLordlyMight, { name: "Rod of Lordly Might", is2014: true });
    const modern = build(ItemEnrichers.RodOfLordlyMight, { name: "Rod of Lordly Might", is2014: false });

    for (const enricher of [legacy, modern]) {
      expect(enricher.documentStub).toMatchObject({
        documentType: "weapon",
        parsingType: "weapon",
        replaceDefaultActivity: true,
        systemType: { value: "simpleM", baseItem: "mace" },
      });
      // the 2014 item has no magic bonus modifier, only the text
      expect(enricher.override.data["system.magicalBonus"]).toBe(3);
      // the shared item use the parser reads from the text is cleared
      expect(enricher.override.uses).toMatchObject({ max: "", recovery: [] });
    }
    expect(modern.type).toBe("attack");
    expect(modern.activity).toMatchObject({ name: "Mace", noConsumeTargets: true });

    const byName = (enricher: any) => Object.fromEntries(
      enricher.additionalActivities.map((a: any) => [a.init.name, a]),
    );
    const legacyActivities = byName(legacy);
    const modernActivities = byName(modern);

    expect(modernActivities["Drain Life"].build).toMatchObject({
      includeBaseDamage: false,
      onSave: "none",
      saveOverride: { ability: ["con"], dc: { formula: "17" } },
      usesOverride: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
      activationOverride: { type: "special" },
    });
    expect(modernActivities["Drain Life"].build.damageParts[0]).toMatchObject({ number: 4, denomination: 6, types: ["necrotic"] });
    expect(modernActivities["Drain Life"].overrides.addActivityConsume).toBe(true);

    // the button forms are attacks, not limited properties
    for (const name of ["Button 1: Flame Tongue", "Button 2: Battleaxe", "Button 3: Spear"]) {
      expect(modernActivities[name].init.type, name).toBe("attack");
      expect(modernActivities[name].overrides.noConsumeTargets, name).toBe(true);
      expect(modernActivities[name].overrides.addActivityConsume, name).toBeUndefined();
    }
    // dnd5e adds the rod's +3 to every attack roll; the flame tongue blade is not a +3 weapon,
    // so it rolls flat with the rod's proficiency written back in
    const flameTongue = modernActivities["Button 1: Flame Tongue"].overrides.data;
    expect(flameTongue.attack).toMatchObject({ flat: true, bonus: "@mod + @item.prof" });
    expect(flameTongue.damage.parts.map((p: any) => p.types[0])).toEqual(["slashing", "fire"]);
    expect(flameTongue.damage.parts[0].bonus).toBe("@mod");
    const battleaxe = modernActivities["Button 2: Battleaxe"].overrides.data;
    expect(battleaxe.attack.flat).toBeUndefined();
    expect(battleaxe.attack.bonus).toBeUndefined();
    expect(modernActivities["Button 3: Spear"].overrides.data.damage.parts[0])
      .toMatchObject({ number: 1, denomination: 6, bonus: "@mod + @item.magicalBonus", types: ["piercing"] });

    // Paralyze is a Strength save in 2014 and a Constitution save in 2024
    expect(legacyActivities.Paralyze.build.saveOverride.ability).toEqual(["str"]);
    expect(modernActivities.Paralyze.build.saveOverride.ability).toEqual(["con"]);
    for (const name of ["Paralyze", "Terrify"]) {
      expect(modernActivities[name].build.usesOverride, name).toMatchObject({ max: "1" });
      expect(modernActivities[name].overrides.addActivityConsume, name).toBe(true);
    }
    expect(modernActivities.Paralyze.build.activationOverride.type).toBe("special");
  });

  it("splits the Staff of Thunder and Lightning into separately recovering properties", () => {
    const legacy = build(ItemEnrichers.StaffOfThunderAndLightning, { name: "Staff of Thunder and Lightning", is2014: true });
    const modern = build(ItemEnrichers.StaffOfThunderAndLightning, { name: "Staff of Thunder and Lightning", is2014: false });

    expect(modern.clearAutoEffects).toBe(true);
    expect(modern.override.uses).toMatchObject({ max: "", recovery: [] });

    expect(legacy.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Thunder",
      "Lightning",
      "Thunder and Lightning (Lightning Strike)",
      "Thunder and Lightning (Thunderclap)",
      "Lightning Strike",
      "Thunderclap",
    ]);
    expect(modern.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Thunder",
      "Lightning",
      "Thunder and Lightning",
      "Lightning Strike",
      "Thunderclap",
    ]);

    // Thunder rides on a hit and needs no action of its own
    expect(modern.additionalActivities[0].build.activationOverride.type).toBe("special");
    // 2024 Thunder and Lightning is a Bonus Action after a hit
    expect(modern.additionalActivities[2].build.activationOverride.type).toBe("bonus");

    // one activity cannot spend another's use, so the 2014 Thunderclap half has its own daily use
    const legacyThunderclap = legacy.additionalActivities[3];
    expect(legacyThunderclap.init.name).toBe("Thunder and Lightning (Thunderclap)");
    expect(legacyThunderclap.build.generateUses).toBe(true);
    expect(legacyThunderclap.build.usesOverride).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(legacyThunderclap.overrides.addActivityConsume).toBe(true);

    const stunned = modern.effects.find((e: any) => e.name === "Stunned");
    expect(stunned.options.expiry).toBe("sourceEnd");
    expect(stunned.activitiesMatch).toEqual(["Thunder", "Thunder and Lightning"]);
    expect(legacy.effects.find((e: any) => e.name === "Deafened").activitiesMatch)
      .toEqual(["Thunderclap", "Thunder and Lightning (Thunderclap)"]);
  });

  it("names every mode of the Quiver of Elemental Chaos", () => {
    const enricher = build(ItemEnrichers.QuiverOfElementalChaos, { name: "Quiver of Elemental Chaos" });

    // the section splitter cannot read this item - DDB nests its labels both ways
    // round - so the generator would fall back to "Dex Save"/"Con Save"
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.activity.name).toBe("Air Ammunition");
    expect(enricher.activity.removeDamageParts).toBe(true);

    const names = enricher.additionalActivities.map((a: any) => a.init.name);
    expect(names).toEqual([
      "Earth Ammunition", "Earth Ammunition: Push",
      "Fire Ammunition", "Fire Ammunition: Explosion",
      "Water Ammunition",
      "Ice Ammunition", "Ice Ammunition: Paralysis",
      "Magma Ammunition", "Magma Ammunition: Searing Heat",
      "Ooze Ammunition: Grease",
    ]);

    // the on-hit extra damage and the rider are separate rolls, so they stay separate
    // activities: folding them together would gate the extra damage on the save
    const byName = Object.fromEntries(enricher.additionalActivities.map((a: any) => [a.init.name, a]));
    expect(byName["Ice Ammunition"].init.type).toBe("damage");
    expect(byName["Ice Ammunition"].build.damageParts[0]).toMatchObject({ number: 3, denomination: 6, types: ["cold"] });
    expect(byName["Ice Ammunition: Paralysis"].init.type).toBe("save");
    expect(byName["Ice Ammunition: Paralysis"].build.saveOverride).toMatchObject({
      ability: ["con"], dc: { formula: "15" },
    });
    expect(byName["Ice Ammunition: Paralysis"].build.damageParts).toEqual([]);

    // only the riders that cover an area carry one
    expect(byName["Magma Ammunition: Searing Heat"].overrides.data.target.template)
      .toMatchObject({ type: "sphere", size: "10" });
    expect(byName["Earth Ammunition: Push"].overrides.noTemplate).toBe(true);
  });

  it("gives the quiver's ice rider both of its outcomes", () => {
    const enricher = build(ItemEnrichers.QuiverOfElementalChaos, { name: "Quiver of Elemental Chaos" });

    const [paralysed, slowed] = enricher.effects;
    expect(paralysed).toMatchObject({
      activityMatch: "Ice Ammunition: Paralysis",
      statuses: ["Paralyzed"],
      options: { durationSeconds: 60 },
    });
    // the halved speed is what a SUCCESSFUL save leaves behind
    expect(slowed.onSave).toBe(true);
    expect(slowed.options.expiry).toBe("targetEnd");
    expect(slowed.changes[0]).toEqual(
      expect.objectContaining({ key: "system.attributes.movement.multiplier", value: "0.5" }),
    );
  });
});

// Formula-DC items: the second save's DC is derived from the item's rarity bonus or from a
// count the user picks at roll time. See docs/build/multi-roll-items.md.
function spellSaveDcModifiers(...values: number[]): any[] {
  return values.map((value) => ({ type: "bonus", subType: "spell-save-dc", value }));
}

describe("BanjoOfOlJerichoSticks", () => {
  const Enricher = ItemEnrichers.BanjoOfOlJerichoSticks;
  const banjo = (name: string, ...bonuses: number[]) =>
    build(Enricher, { name, ddbParser: { ddbDefinition: { grantedModifiers: spellSaveDcModifiers(...bonuses) } } });

  it("derives the Fiendish Lure DC from the record's spell save DC bonus", () => {
    expect(banjo("Banjo of Ol' Jericho Sticks, +1", 1).activity.data.save.dc.formula).toBe("17");
    expect(banjo("Banjo of Ol' Jericho Sticks, +3", 3).activity.data.save.dc.formula).toBe("19");
  });

  it("builds the Varies record at the lowest tier and says so", () => {
    const varies = banjo("Banjo of Ol' Jericho Sticks", 1, 2, 3);
    expect(varies.activity.data.save.dc.formula).toBe("17");
    expect(varies.override.descriptionSuffix).toContain("Rare tier");
    expect(banjo("Banjo of Ol' Jericho Sticks, +3", 3).override).toEqual({});
  });

  it("gives Birdcage only to the Legendary tier", () => {
    expect(banjo("Banjo of Ol' Jericho Sticks, +1", 1).additionalActivities.map((a: any) => a.init.name)).toEqual(["Scarecrow's Dance"]);
    expect(banjo("Banjo of Ol' Jericho Sticks, +3", 3).additionalActivities.map((a: any) => a.init.name)).toEqual(["Scarecrow's Dance", "Birdcage"]);
    expect(banjo("Banjo of Ol' Jericho Sticks", 1, 2, 3).additionalActivities.map((a: any) => a.init.name)).toContain("Birdcage");
  });

  it("gives Fiendish Lure its own once-per-dusk clock and a non-transferring Charmed effect", () => {
    const lure = banjo("Banjo of Ol' Jericho Sticks, +3", 3);
    expect(lure.activity.addActivityConsume).toBe(true);
    expect(lure.activity.data.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "dusk", type: "recoverAll" }] });
    expect(lure.effects[0]).toMatchObject({ activityMatch: "Fiendish Lure", statuses: ["Charmed"], options: { transfer: false, durationSeconds: 60 } });
  });
});

describe("AxeOfTheGallopingHeadsman", () => {
  const Enricher = ItemEnrichers.AxeOfTheGallopingHeadsman;
  const axe = (name: string, ...bonuses: number[]) => build(Enricher, {
    name,
    ddbParser: {
      originalName: name,
      ddbDefinition: { grantedModifiers: bonuses.map((value) => ({ type: "bonus", subType: "magic", value })) },
    },
  });
  const names = (e: any) => e.additionalActivities.map((a: any) => a.init.name);

  it("unlocks the properties by tier", () => {
    expect(names(axe("Axe of the Galloping Headsman, +1", 1))).toEqual(["Fiery Smite (1d10)"]);
    expect(names(axe("Axe of the Galloping Headsman, +2", 2))).toEqual(["Fiery Smite (1d10)", "Mark of Guilt", "Sense Guilt"]);
    expect(names(axe("Axe of the Galloping Headsman, +3", 3))).toEqual([
      "Fiery Smite (1d10)", "Mark of Guilt", "Sense Guilt", "Dark Binding", "Executioner's Blade Damage", "Executioner's Blade Save",
    ]);
  });

  it("adds the Fiery Smite die to the weapon attack and bakes the Sense Guilt DC", () => {
    const plusTwo = axe("Axe of the Galloping Headsman, +2", 2);
    expect(plusTwo.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, types: ["fire"] });
    const sense = plusTwo.additionalActivities.find((a: any) => a.init.name === "Sense Guilt");
    expect(sense.build.saveOverride.dc.formula).toBe("18");
  });

  it("builds the Varies record at the Rare tier and says so", () => {
    const varies = axe("Axe of the Galloping Headsman", 1, 2, 3);
    expect(names(varies)).toEqual(["Fiery Smite (1d10)"]);
    expect(varies.override.descriptionSuffix).toContain("Rare tier");
    expect(axe("Axe of the Galloping Headsman, +3", 3).override).toEqual({});
  });

  it("scopes the prone critical range to this axe for AC5e", () => {
    const executioner = axe("Axe of the Galloping Headsman, +3", 3).effects.find((e: any) => e.name === "Executioner's Blade");
    expect(executioner.ac5eOnly).toBe(true);
    expect(executioner.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.attack.criticalThreshold",
      value: "set=19; opponentActor.statuses.prone && item.identifier === 'axe-of-the-galloping-headsman-3'",
    });
  });
});

describe("levelled and variant weapon properties", () => {
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { originalName: name } });
  const names = (e: any) => e.additionalActivities.map((a: any) => a.init.name);

  it("builds every Tordalfr's Rebuttal record as one weapon gated by character level", () => {
    for (const name of ["Tordalfr's Rebuttal (Lv. 9)", "Tordalfr's Rebuttal (Lv. 13)", "Tordalfr's Rebuttal"]) {
      const javelin = named(ItemEnrichers.TordalfrsRebuttal, name);
      expect(names(javelin)).toEqual(["Charged Strike", "Lightning Bolt"]);
      // the same attack id on every record, and no item uses: each activity spends its own
      expect(javelin.activity.id).toBe(named(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal").activity.id);
      expect(javelin.override.uses.max).toBe("");
    }
    const javelin = named(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal (Lv. 13)");
    const [charged, bolt] = javelin.additionalActivities;
    expect(charged.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "sr" }] }, visibility: { level: { min: 13 } } } });
    expect(bolt.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] }, visibility: { level: { min: 17 } } } });
    expect(bolt.overrides.addItemConsume).toBeFalsy();
    // the attack and damage bonus replace each other by level band rather than stacking
    const bonuses = javelin.effects[0].changes.filter((c: any) => c.key === "attack");
    expect(bonuses.map((c: any) => [c.value, JSON.parse(c.conditions).filter((f: any) => f.k === "details.level")])).toEqual([
      ["1", [{ k: "details.level", o: "gte", v: 9 }, { k: "details.level", o: "lt", v: 13 }]],
      ["2", [{ k: "details.level", o: "gte", v: 13 }, { k: "details.level", o: "lt", v: 17 }]],
      ["3", [{ k: "details.level", o: "gte", v: 17 }]],
    ]);
  });

  it("builds the Pneuma misfire from the text's save, not DDB's modifier label", () => {
    const veryRare = named(ItemEnrichers.PneumaBlade, "Pneuma Greatsword (Very Rare)");
    expect(names(veryRare)).toEqual(["Pneumatic Strike", "Burnout"]);
    expect(veryRare.additionalActivities[1].build.saveOverride).toMatchObject({ ability: ["dex"], dc: { formula: "16" } });
    expect(veryRare.additionalActivities[0].overrides.data.attack.bonus).toBe("5");
    const rare = named(ItemEnrichers.PneumaBlade, "Pneuma Longsword (Rare)");
    expect(rare.additionalActivities[1].build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "15" } });
    expect(rare.stopDefaultActivity).toBe(false);
    expect(named(ItemEnrichers.PneumaBlade, "Pneuma Blade").stopDefaultActivity).toBe(true);
  });

  it("gives every Unstable Crumbler copy the Transform and both forms' properties", () => {
    // a trick weapon (item/_TrickWeapon.ts): every DDB copy imports as the one Cannon/Maul weapon
    for (const name of ["Unstable Crumbler (Cannon)", "Unstable Crumbler (Maul)", "Unstable Crumbler"]) {
      expect(names(named(ItemEnrichers.UnstableCrumbler, name))).toEqual(["Transform", "Overheated Cannonball", "Detonation"]);
    }
    const fire = named(ItemEnrichers.UnstableCrumbler, "Unstable Crumbler").effects
      .find((effect: any) => effect.name === "Unstable Crumbler: Fire Reduction");
    expect(fire.changes[0]).toMatchObject({ key: "system.traits.dm.amount.fire", value: "-max(@abilities.con.mod, 1)" });
  });

  it("spends Scorching Cleaver charges by consumption scaling", () => {
    const [slash] = named(ItemEnrichers.ScorchingCleaver, "Scorching Cleaver").additionalActivities;
    expect(slash.build.saveOverride.dc.formula).toBe("10 + @prof + @scaling");
    expect(slash.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "3", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value - 2" });
  });
});

describe("GrassWhistleBlade", () => {
  const e = build(ItemEnrichers.GrassWhistleBlade, { name: "Grass Whistle Blade" });

  it("rolls the psychic damage apart from the saves, since it lands on a success", () => {
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Lullaby", "Lullaby: Second Save", "Lullaby: Psychic Damage"]);
    expect(e.additionalActivities[0].overrides.addItemConsume).toBe(true);
    expect(e.additionalActivities[1].build.generateDamage).toBe(false);
    expect(e.effects.map((effect: any) => [effect.activityMatch, effect.statuses])).toEqual([
      ["Lullaby", ["Incapacitated"]],
      ["Lullaby: Second Save", ["Unconscious"]],
    ]);
  });
});

describe("BellOfTheDuskMother", () => {
  const Enricher = ItemEnrichers.BellOfTheDuskMother;
  const bell = (name: string, ...bonuses: number[]) =>
    build(Enricher, { name, ddbParser: { ddbDefinition: { grantedModifiers: spellSaveDcModifiers(...bonuses) } } });

  it("derives the Dolorous Tolling DC from the bonus and replaces the parsed damage", () => {
    const plusTwo = bell("Bell of the Dusk Mother, +2", 2);
    expect(plusTwo.activity.data.save.dc.formula).toBe("18");
    expect(plusTwo.activity.removeDamageParts).toBe(true);
    expect(plusTwo.activity.damageParts).toHaveLength(1);
    expect(plusTwo.activity.damageParts[0]).toMatchObject({ number: 3, denomination: 10, types: ["psychic"] });
    expect(plusTwo.activity.data.target.template).toMatchObject({ type: "radius", size: "30" });
  });

  it("unlocks Call of the Bell at Very Rare and Death Knell at Legendary", () => {
    expect(bell("Bell of the Dusk Mother, +1", 1).additionalActivities.map((a: any) => a.init.name)).toEqual([]);
    expect(bell("Bell of the Dusk Mother, +2", 2).additionalActivities.map((a: any) => a.init.name)).toEqual(["Call of the Bell"]);
    expect(bell("Bell of the Dusk Mother, +3", 3).additionalActivities.map((a: any) => a.init.name)).toEqual(["Call of the Bell", "Death Knell"]);
  });

  it("builds Death Knell as a half-damage Constitution save at the printed DC", () => {
    const knell = bell("Bell of the Dusk Mother, +3", 3).additionalActivities[1];
    expect(knell.build.saveOverride).toEqual({ ability: ["con"], dc: { calculation: "", formula: "19" } });
    expect(knell.build.onSave).toBe("half");
    expect(knell.build.damageParts[0]).toMatchObject({ number: 5, denomination: 10, types: ["necrotic"] });
    expect(knell.build.usesOverride.recovery[0].period).toBe("dusk");
  });

  it("applies the Bane-style penalty for a minute on a failed Dolorous Tolling save", () => {
    const [penalty] = bell("Bell of the Dusk Mother, +1", 1).effects;
    expect(penalty.activityMatch).toBe("Dolorous Tolling");
    expect(penalty.options).toMatchObject({ transfer: false, durationSeconds: 60 });
    expect(penalty.changes.map((change: any) => change.key)).toContain("system.rolls.ability.save.bonus");
    expect(penalty.changes.every((change: any) => change.value === "-1d4")).toBe(true);
  });
});

describe("PhoenixRocketSword", () => {
  const Enricher = ItemEnrichers.PhoenixRocketSword;

  it("turns the auto riders off so the restriction-gated damage is not doubled", () => {
    expect(build(Enricher).addAutoAdditionalActivities).toBe(false);
  });

  it("scales the flame jet and the push DC with the charges expended", () => {
    const [jet, rocket] = build(Enricher).additionalActivities;
    expect(jet.init.name).toBe("Flame Jet");
    expect(jet.build.saveOverride.dc.formula).toBe("16");
    expect(jet.build.damageParts[0]).toMatchObject({ number: 3, denomination: 6, types: ["fire"], scaling: { mode: "whole", number: 1 } });
    // the scaling max is the number of charges spent, capped by what the sword still holds
    expect(jet.overrides).toEqual({ addScalingMode: "amount", addConsumptionScalingMax: "min(5, @item.uses.value)" });

    expect(rocket.init.name).toBe("Rocket");
    expect(rocket.build.saveOverride).toEqual({ ability: ["str"], dc: { calculation: "", formula: "10 + @scaling" } });
    expect(rocket.build.targetOverride.affects.type).toBe("self");
    expect(rocket.overrides).toEqual({ addScalingMode: "amount", addConsumptionScalingMax: "min(5, @item.uses.value)" });
  });
});

describe("random-table items", () => {
  const roll = (formula: string, name: string) => ({ formula, prompt: false, visible: true, name });

  it.each([
    ["CataclysmBolts", "1d6", "Cataclysm"],
    ["FoolsLamp", "1d10", "Wish Outcome"],
    ["SlingBulletsOfAlthemone", "1d4", "Bullet Property"],
    ["SovereignseedSatchel", "1d6", "Seed"],
    ["TeethOfDahlverNar", "1d20", "Draw Tooth"],
    ["TheInfernalMachineOfLumTheMad", "1d100", "Machine Effect"],
  ] as const)("%s rolls the table die instead of a save scraped from one row", (key, formula, name) => {
    const enricher = build(ItemEnrichers[key]);
    expect(enricher.type).toBe("utility");
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.clearAutoEffects).toBe(true);
    expect(enricher.activity).toMatchObject({ name, noeffect: true, noTemplate: true, data: { roll: roll(formula, name) } });
  });

  it("never spends a use on the table roll itself", () => {
    expect(build(ItemEnrichers.FoolsLamp).activity).toMatchObject({ noConsumeTargets: true });
    expect(build(ItemEnrichers.FoolsLamp).override).toBeNull();
  });

  it("spends a Tossable Kernel on the throw, not on the once-per-bag type roll", () => {
    const kernels = build(ItemEnrichers.TossableKernels);
    expect(kernels.activity).toMatchObject({ name: "Throw Kernel", activationType: "action", addItemConsume: true });
    expect(kernels.activity.data.range).toMatchObject({ value: "20", units: "ft" });
    const [type] = kernels.additionalActivities;
    expect(type.overrides).toMatchObject({ noConsumeTargets: true, data: { roll: roll("1d8", "Kernel Type") } });
  });

  it("drops the pool read from a single tooth's row", () => {
    const teeth = build(ItemEnrichers.TeethOfDahlverNar);
    expect(teeth.activity.activationType).toBe("action");
    expect(teeth.override.data.system.uses).toEqual({ spent: null, max: "", recovery: [] });
  });

  it("keeps the Marotte's Charisma club attack and rolls the d100 gate apart from the table", () => {
    const marotte = build(ItemEnrichers.MarotteOfChance);
    expect(marotte.type).toBe("attack");
    expect(marotte.activity.data.attack).toEqual({ ability: "cha", type: { value: "melee", classification: "weapon" } });
    expect(marotte.activity.damageParts[0]).toMatchObject({ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"] });
    expect(marotte.additionalActivities.map((a: any) => [a.init.name, a.overrides.data.roll.formula]))
      .toEqual([["Something Odd", "1d100"], ["Chance Table", "1d10"]]);
  });

  it("throws a Deck of Wild Cards card as a Dexterity ranged spell attack", () => {
    const deck = build(ItemEnrichers.DeckOfWildCards);
    expect(deck.type).toBe("attack");
    expect(deck.activity.data).toMatchObject({
      attack: { ability: "dex", type: { value: "ranged", classification: "spell" } },
      range: { value: "30", units: "ft" },
    });
    expect(deck.additionalActivities.map((a: any) => a.overrides.data.roll)).toEqual([roll("1d4", "Suit")]);
  });

  it.each([
    ["the d20 printing", "<table><thead><tr><th>1d20</th><th>Arcane Anomalies</th></tr></thead></table>", "1d20"],
    ["the d100 printing", "<table><thead><tr><th>1d100</th><th>Arcane Anomalies</th></tr></thead></table>", "1d100"],
  ])("Delerium keeps the contamination save and rolls %s", (_label, description, formula) => {
    const delerium = build(ItemEnrichers.Delerium, { name: "Delerium Geode", ddbParser: { ddbDefinition: { description } } });
    // no type: the parser's own DC 10 Constitution save stays the primary
    expect(delerium.type).toBeNull();
    expect(delerium.addAutoAdditionalActivities).toBe(false);
    expect(delerium.activity).toMatchObject({ name: "Contamination", data: { damage: { onSave: "none" } } });
    expect(delerium.activity.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["necrotic"] });
    expect(delerium.additionalActivities.map((a: any) => a.overrides.data.roll)).toEqual([roll(formula, "Arcane Anomaly")]);
  });
});

describe("Requiem", () => {
  const Enricher = ItemEnrichers.Requiem;

  it("keys the addiction DC and the question pool on the drug", () => {
    const bliss = build(Enricher, { name: "Requiem Bliss" });
    // @scaling is the question count (increase + 1), so it carries the "+ 1 per question" itself
    expect(bliss.activity.data.save.dc.formula).toBe("12 + @scaling");
    expect(bliss.activity.data.uses.max).toBe("10");
    // dnd5e's scaling max is the highest scaling value offered, which is questions asked
    expect(bliss.activity.addConsumptionScalingMax).toBe("10");
    expect(bliss.additionalActivities[0].build.saveOverride.dc.formula).toBe("15");

    const clay = build(Enricher, { name: "Requiem Clay" });
    expect(clay.activity.data.save.dc.formula).toBe("10 + @scaling");
    expect(clay.activity.data.uses.max).toBe("5");
    expect(clay.activity.addConsumptionScalingMax).toBe("5");
    expect(clay.additionalActivities[0].build.saveOverride.dc.formula).toBe("13");
  });

  it("rolls the poison per question regardless of the save", () => {
    const smoke = build(Enricher, { name: "Requiem Bliss" }).activity;
    expect(smoke.removeDamageParts).toBe(true);
    expect(smoke.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["poison"], scaling: { mode: "whole", number: 1 } });
    expect(smoke.data.damage.onSave).toBe("full");
    expect(smoke.addActivityScalingMode).toBe("amount");
  });
});

describe("seconds-canonical effect durations (dnd5e #7434)", () => {
  it("Boots of Speed carries ten minutes as 600 seconds and nothing in rounds", () => {
    const [effect] = build(ItemEnrichers.BootsOfSpeed).effects;
    expect(effect.options).toEqual({ transfer: false, durationSeconds: 600 });
  });

  it("Armor of Invulnerability and Bead of Force carry their minutes as seconds", () => {
    expect(build(ItemEnrichers.ArmorOfInvulnerability).effects[0].options.durationSeconds).toBe(600);
    expect(build(ItemEnrichers.BeadOfForce).effects[0].options.durationSeconds).toBe(60);
  });
});

/** The applied +3 lasts an hour under 2014 rules and is permanent under 2024 (dnd5e 6.0 stamps it). */
describe("OilOfSharpness", () => {
  it("states the coating's duration, not the application time", () => {
    expect(build(ItemEnrichers.OilOfSharpness, { is2014: true }).activity.data.duration).toEqual({ value: "1", units: "hour" });
    expect(build(ItemEnrichers.OilOfSharpness, { is2014: false }).activity.data.duration).toEqual({ value: "", units: "perm" });
  });
});

/**
 * Items the dnd5e SRD packs ship with a summon. One table-driven enricher serves them; building
 * the actors needs a live munch, so the declarative shape is what is pinned.
 */
describe("SRDSummonItem", () => {
  const item = (name: string, options: Record<string, any> = {}) => build(ItemEnrichers.SRDSummonItem, { name, ddbParser: { originalName: name }, ...options });

  it("replaces the primary activity of a pure summoning item", () => {
    const e = item("Figurine of Wondrous Power (Onyx Dog)");
    expect(e.type).toBe("summon");
    expect(e.generateSummons).toBe(true);
    expect(e.activity).toMatchObject({ name: "Become Mastiff", profileKeys: [{ count: "1", name: "SRDCreatureMastiff2024" }] });
    expect(e.activity.summons.match.disposition).toBe(true);
    expect(e.additionalActivities).toBeNull();
  });

  it("keys creatures by ruleset so a legacy item calls the legacy stat block", () => {
    expect(item("Figurine of Wondrous Power (Onyx Dog)", { is2014: true }).activity.profileKeys[0].name).toBe("SRDCreatureMastiff2014");
  });

  it("gives a creature DDB publishes once a single key for both rulesets", () => {
    const modern = item("Figurine of Wondrous Power (Ebony Fly)").activity.profileKeys[0].name;
    const legacyKey = item("Figurine of Wondrous Power (Ebony Fly)", { is2014: true }).activity.profileKeys[0].name;
    expect(modern).toBe("SRDCreatureGiantFly");
    expect(legacyKey).toBe(modern);
  });

  it("offers the whole Bag of Tricks table", () => {
    const keys = item("Gray Bag of Tricks").activity.profileKeys.map((k: any) => k.name);
    expect(keys).toHaveLength(8);
    expect(keys).toContain("SRDCreatureDireWolf2024");
  });

  it("calls the Horn of Valhalla's warriors by ruleset and holds it for 7 days", () => {
    // 2024 summons a fixed number of spirits; 2014 rolls its berserkers
    expect(item("Horn of Valhalla (Bronze)").activity.profileKeys).toEqual([{ count: "4", name: "SRDCreatureBerserker2024" }]);
    const legacy = item("Horn of Valhalla (Bronze)", { is2014: true });
    expect(legacy.activity.profileKeys).toEqual([{ count: "4d4 + 4", name: "SRDCreatureBerserker2014" }]);
    expect(legacy.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "@item.uses.max" });
    expect(legacy.override).toEqual({
      retainUseSpent: true,
      uses: { spent: 0, max: "7", recovery: [{ period: "day", type: "formula", formula: "1" }], autoDestroy: false },
    });
  });

  it("grows the Pot of Awakening's shrub over 30 days", () => {
    const e = item("Pot of Awakening");
    expect(e.type).toBe("summon");
    expect(e.activity).toMatchObject({
      name: "Summon",
      activationType: "day",
      activationValue: 30,
      overrideActivation: true,
      profileKeys: [{ count: "1", name: "SRDCreatureAwakenedShrub2024" }],
      // the official summon spends nothing, so a stack of pots is not exhausted by one shrub
      noConsumeTargets: true,
      rangeSelf: true,
      data: { duration: { units: "inst" } },
    });
  });

  it("calls the Infernal Tack's nightmare for a day and the diatryma for 6 hours, reusable after 7 days", () => {
    const tack = item("Infernal Tack", { is2014: true });
    expect(tack.activity).toMatchObject({
      name: "Call Nightmare",
      // "use an action to call a nightmare"; the condition keeps the delayed arrival
      activationType: "action",
      profileKeys: [{ count: "1", name: "SRDCreatureNightmare2014" }],
      data: { duration: { value: "1", units: "day" }, range: { value: "20", units: "ft", override: true } },
    });
    const feather = item("Feather of Diatryma Summoning", { is2014: true });
    expect(feather.activity).toMatchObject({ name: "Summon Diatryma", profileKeys: [{ name: "SRDCreatureAxeBeak2014" }], data: { duration: { value: "6", units: "hour" } } });
    expect(feather.override.uses).toMatchObject({ max: "7", recovery: [{ period: "day", type: "formula", formula: "1" }] });
  });

  it("blows the Horn of the Endless Maze for 3d4 + 3 berserkers, reusable after 7 days", () => {
    const horn = item("Horn of the Endless Maze", { is2014: true });
    expect(horn.activity).toMatchObject({
      name: "Blow the Horn",
      profileKeys: [{ count: "3d4 + 3", name: "SRDCreatureBerserker2014" }],
      data: { duration: { value: "1", units: "hour" }, range: { value: "60" } },
    });
    expect(horn.override.uses).toMatchObject({ max: "7" });
  });

  it("lets the Hat of Vermin's creature keep its own disposition", () => {
    const e = item("Hat of Vermin");
    expect(e.activity.profileKeys.map((k: any) => k.name)).toEqual(["SRDCreatureBat2024", "SRDCreatureFrog2024", "SRDCreatureRat2024"]);
    expect(e.activity.summons.match.disposition).toBe(false);
  });

  it("matches a specific gem before the generic one", () => {
    expect(item("Elemental Gem (Emerald)").activity.profileKeys.map((k: any) => k.name)).toEqual(["SRDCreatureWaterElemental2024"]);
    expect(item("Elemental Gem").activity.profileKeys).toHaveLength(4);
  });

  it("places the Goat of Terror's aura from the figurine, for the rider to put on the goat", () => {
    const e = item("Figurine of Wondrous Power (Ivory Goats)");
    expect(e.type).toBe("summon");
    const [aura, save] = e.additionalActivities;
    expect(aura.init).toEqual({ name: "Goat of Terror: Aura", type: "utility" });
    expect(aura.build.targetOverride).toMatchObject({ affects: { type: "enemy" }, template: { type: "radius", size: "30" } });
    expect(aura.overrides.data.behaviors[0].config).toMatchObject({
      events: ["tokenTurnStart"],
      args: { activityName: "Goat of Terror: Save" },
    });
    expect(save.init).toEqual({ name: "Goat of Terror: Save", type: "save" });
    expect(save.build.saveOverride).toEqual({ ability: ["wis"], dc: { calculation: "", formula: "15" } });
    expect(e.effects[0]).toMatchObject({
      name: "Goat of Terror",
      statuses: ["Frightened"],
      activityMatch: "Goat of Terror: Save",
      options: { transfer: false },
    });
    expect(e.clearAutoEffects).toBe(true);
    expect(item("Figurine of Wondrous Power (Onyx Dog)").effects).toEqual([]);
  });

  it("sits beside the primary activity when the item does something else too", () => {
    const e = item("Staff of the Python");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toHaveLength(1);
    expect(e.additionalActivities[0]).toMatchObject({
      init: { name: "Transform into Snake", type: "summon" },
      build: { generateSummon: true },
      overrides: { profileKeys: [{ count: "1", name: "SRDCreatureGiantConstrictorSnake2024" }] },
    });
    expect(item("Pipes of the Sewers").additionalActivities[0].build.activationOverride.type).toBe("bonus");
  });

  it("places bare object tokens for carpets, boats and the dancing sword", () => {
    expect(item("Carpet of Flying").activity.profileKeys.map((k: any) => k.name)).toEqual([
      "SRDObjectCarpetOfFlying3x5", "SRDObjectCarpetOfFlying4x6", "SRDObjectCarpetOfFlying5x7", "SRDObjectCarpetOfFlying6x9",
    ]);
    expect(item("Dancing Sword, Longsword").additionalActivities[0].overrides.profileKeys).toEqual([{ count: "1", name: "SRDObjectDancingSword" }]);
  });

  it("sets a keyrune down within 5 feet as its SRD creature, or a blank profile, once until restored by hand", () => {
    const azorius = item("Azorius Keyrune", { is2014: true });
    expect(azorius.activity).toMatchObject({
      name: "Transform Keyrune",
      activationType: "action",
      profileKeys: [{ name: "SRDCreatureGiantEagle2014" }],
      itemConsumeValue: "1",
      data: { duration: { value: "1", units: "hour" }, range: { value: "5", units: "ft" } },
    });
    // 36 hours after the creature reverts: no recovery dnd5e can time
    expect(azorius.override.uses).toMatchObject({ max: "1", recovery: [] });
    expect(item("Gruul Keyrune", { is2014: true }).activity.profileKeys).toEqual([{ count: "1", name: "SRDCreatureRhinoceros2014" }]);
    const izzet = item("Izzet Keyrune", { is2014: true });
    expect(izzet.generateSummons).toBe(false);
    expect(izzet.activity.profileKeys).toBeUndefined();
    expect(izzet.activity.data).toMatchObject({ profiles: [{ name: "", count: "1" }], duration: { value: "3" } });
    // the creature dropped into the blank profile still takes the user's disposition
    expect(izzet.activity.data.match.disposition).toBe(true);
  });

  it("spends three of Galder's Bubble Pipe's charges on a steam mephit for a minute", () => {
    const pipe = item("Galder's Bubble Pipe", { is2014: true });
    expect(pipe.activity).toMatchObject({
      name: "Summon Steam Mephit",
      profileKeys: [{ name: "SRDCreatureSteamMephit2014" }],
      addItemConsume: true,
      itemConsumeValue: "3",
      data: { duration: { value: "1", units: "minute" } },
    });
    expect(pipe.override).toBeNull();
  });

  it("leaves the Iron Flask one blank profile and builds no actors", () => {
    const e = item("Iron Flask");
    expect(e.generateSummons).toBe(false);
    expect(e.summonsFunction).toBeNull();
    expect(e.additionalActivities[0].overrides.data.profiles).toEqual([{ name: "", count: "1" }]);
  });

  it("stands down for an item with no table entry", () => {
    const e = item("Figurine of Wondrous Power (Paper Crane)");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toBeNull();
    expect(e.generateSummons).toBe(false);
  });
});

/**
 * Item effect hints build through `AutoEffects.ItemEffect`, which defaults to `transfer: true`, and
 * the activity linker skips transfer effects. A hint that names the activity applying it, or that
 * carries a condition, describes something done TO a creature by using the item, so left at the
 * default it would instead sit passively on whoever carries the item and never reach the activity.
 */
describe("item effects applied by an activity do not transfer", () => {
  /** Conditions the wearer genuinely holds while the item is equipped: `<barrel key>|<hint name>: reason`. */
  const PASSIVE_STATUS_HINTS: Record<string, string> = {};

  const offenders: string[] = [];
  let evaluated = 0;
  for (const [key, Enricher] of Object.entries(ItemEnrichers)) {
    if (key.startsWith("_") || typeof Enricher !== "function") continue;
    for (const is2014 of [false, true]) {
      let hints: any[];
      try {
        hints = build(Enricher as TEnricher, { name: key, is2014 }).effects ?? [];
      } catch {
        // abstract bases and getters reading parser state the stub lacks; the audit suite covers those
        continue;
      }
      evaluated++;
      for (const hint of hints) {
        if (!hint || hint.noCreate || hint.standalone || hint.ignoreTransfer || hint.type === "enchant") continue;
        const applied = Boolean(hint.activityMatch) || (hint.activitiesMatch?.length ?? 0) > 0 || (hint.statuses?.length ?? 0) > 0;
        if (!applied || hint.options?.transfer === false) continue;
        const id = `${key}|${hint.name ?? ""}`;
        if (!(id in PASSIVE_STATUS_HINTS) && !offenders.includes(id)) offenders.push(id);
      }
    }
  }

  it("evaluates most of the item barrel", () => {
    expect(evaluated).toBeGreaterThan(300);
  });

  it("has no activity-matched or condition hint left at the transfer default", () => {
    expect(offenders, `set options.transfer false on: ${offenders.join(", ")}`).toEqual([]);
  });
});

// =============================================================================
// Weapon property enrichers built from the 2026-09-28 rider review. Text here is synthetic.
// =============================================================================
describe("weapon property enrichers", () => {
  const record = (Enricher: TEnricher, name: string, description = "", extra: Record<string, any> = {}) => build(Enricher, {
    name,
    ddbParser: { originalName: name, parsingType: "weapon", ddbDefinition: { description, properties: [] }, data: { system: { uses: {} } }, ...extra },
  });
  const names = (e: any) => e.additionalActivities.map((a: any) => a.init.name);

  it("reads Retributive Strike's DC and multipliers from either printing", () => {
    const banded: any = retributiveStrike("Retributive Strike. Break it. You take force damage equal to 16 x the number of charges. Every other creature must make a DC 17 Dexterity saving throw. On a failed save, 8 x the number of charges within 10 ft, 6 x the number of charges farther, 4 x the number of charges at the edge.");
    expect(banded.build.saveOverride.dc.formula).toBe("17");
    expect(banded.build.damageParts[0].custom.formula).toBe("8 * @item.uses.value");
    expect(banded.build.activationOverride.condition).toContain("6x at 11-20 ft");
    const flat: any = retributiveStrike("Retributive Strike. You take Force damage equal to 16 times the number of charges. Each other creature makes a DC 18 Dexterity saving throw. On a failed save, a creature takes Force damage equal to 4 times the number of charges.");
    expect(flat.build.saveOverride.dc.formula).toBe("18");
    expect(flat.build.damageParts[0].custom.formula).toBe("4 * @item.uses.value");
  });

  it("scales Will of the Talon and Lash of Shadows by stage", () => {
    const dormant = record(ItemEnrichers.WillOfTheTalon, "Will of the Talon (Dormant)");
    const exalted = record(ItemEnrichers.WillOfTheTalon, "Will of the Talon");
    expect(dormant.additionalActivities[1].build.saveOverride.dc.formula).toBe("13");
    expect(dormant.additionalActivities[1].build.damageParts[0].number).toBe(3);
    expect(exalted.additionalActivities[1].build.damageParts[0].number).toBe(5);
    expect(dormant.effects.map((e: any) => e.name)).toEqual(["Frightful Presence"]);
    expect(exalted.effects.map((e: any) => e.name)).toContain("Will of the Talon: Resistances");
    expect(names(record(ItemEnrichers.LashOfShadows, "Lash of Shadows (Dormant)"))).toEqual(["Serpent Venom", "Dead Eyes"]);
    expect(names(record(ItemEnrichers.LashOfShadows, "Lash of Shadows (Exalted)"))).toContain("Cockatrice Tears: Second Save");
  });

  it("builds Dragon's Wrath Weapon by tier with a choice of breath types", () => {
    expect(names(record(ItemEnrichers.DragonsWrathWeapon, "Dragon's Wrath Weapon (Stirring)"))).toEqual(["Wrathful Burst"]);
    const ascendant = record(ItemEnrichers.DragonsWrathWeapon, "Dragon's Wrath Weapon (Ascendant)");
    const cone = ascendant.additionalActivities[1];
    expect(cone.build.saveOverride.dc.formula).toBe("18");
    expect(cone.build.damageParts[0].number).toBe(12);
    expect(cone.build.damageParts[0].types).toContain("radiant");
    expect(ascendant.activity.data.damage.parts[0].number).toBe(3);
    // the unsuffixed record carries the Ascendant text and modifiers
    const unsuffixed = record(ItemEnrichers.DragonsWrathWeapon, "Dragon's Wrath Weapon");
    expect(unsuffixed.tier).toBe(3);
    expect(names(unsuffixed)).toEqual(["Wrathful Burst", "Cone of Destructive Energy"]);
    expect(unsuffixed.additionalActivities[1].overrides.data.uses.max).toBe("1");
    expect(unsuffixed.override.uses.max).toBe("");
  });

  describe("Fizban's hoard items and the Stormgirdle by stage", () => {
    const wondrous = (Enricher: TEnricher, name: string) => record(Enricher, name, "", {
      parsingType: "wonderous",
      raw: { itemSpells: [] },
    });
    const uses = (activity: any) => activity.overrides.data?.uses?.max;

    it("reads the unsuffixed record as the top stage", () => {
      expect(wondrous(ItemEnrichers.DragonVessel, "Dragon Vessel (Slumbering)").stage).toBe(0);
      expect(wondrous(ItemEnrichers.DragonVessel, "Dragon Vessel (Wakened)").stage).toBe(2);
      expect(wondrous(ItemEnrichers.DragonVessel, "Dragon Vessel").stage).toBe(3);
      expect(wondrous(ItemEnrichers.Stormgirdle, "Stormgirdle").stage).toBe(2);
    });

    it("fills a Dragon Vessel once per dawn from the stage's growing list", () => {
      const slumbering = wondrous(ItemEnrichers.DragonVessel, "Dragon Vessel (Slumbering)").additionalActivities[0];
      expect(slumbering.build.activationOverride.type).toBe("bonus");
      expect(slumbering.build.activationOverride.condition).toContain("a potion of climbing");
      expect(slumbering.build.activationOverride.condition).not.toContain("mead");
      expect(uses(slumbering)).toBe("1");
      const ascendant = wondrous(ItemEnrichers.DragonVessel, "Dragon Vessel (Ascendant)").additionalActivities[0];
      expect(ascendant.build.activationOverride.condition).toContain("a potion of dragon's majesty");
    });

    it("adds the Dragon-Touched Focus family options, casts and Ascendant casting by stage", () => {
      expect(names(wondrous(ItemEnrichers.DragonTouchedFocus, "Dragon-Touched Focus (Slumbering)"))).toEqual([]);
      expect(names(wondrous(ItemEnrichers.DragonTouchedFocus, "Dragon-Touched Focus (Stirring)")))
        .toEqual(["Chromatic: Draconic Damage", "Gem: Teleport", "Metallic: Advantage on a Save"]);
      const wakened = names(wondrous(ItemEnrichers.DragonTouchedFocus, "Dragon-Touched Focus (Wakened)"));
      expect(wakened).toContain("Hold Monster (Chromatic)");
      expect(wakened).toContain("Legend Lore (Metallic)");
      expect(wakened).not.toContain("Ascendant Casting");
      expect(names(wondrous(ItemEnrichers.DragonTouchedFocus, "Dragon-Touched Focus"))).toContain("Ascendant Casting");
    });

    it("gives the Scaled Ornament its breath reaction from Wakened and hover from Ascendant", () => {
      expect(names(wondrous(ItemEnrichers.ScaledOrnament, "Scaled Ornament (Stirring)"))).toEqual([]);
      expect(wondrous(ItemEnrichers.ScaledOrnament, "Scaled Ornament (Stirring)").effects).toEqual([]);
      const wakened = wondrous(ItemEnrichers.ScaledOrnament, "Scaled Ornament (Wakened)");
      expect(names(wakened)).toEqual(["Absorb Breath"]);
      expect(uses(wakened.additionalActivities[0])).toBe("1");
      // the parser's stage effect (AC, immunities, fly speed) stays; the enricher only adds the hover
      const ascendant = wondrous(ItemEnrichers.ScaledOrnament, "Scaled Ornament (Ascendant)");
      expect(ascendant.clearAutoEffects).toBe(false);
      expect(ascendant.effects[0].changes.map((c: any) => c.key)).toEqual(["system.attributes.movement.hover"]);
    });

    it("gives the Stormgirdle resistance worn and immunity only as a Storm Avatar", () => {
      const dormant = wondrous(ItemEnrichers.Stormgirdle, "Stormgirdle (Dormant)");
      const [worn, avatar, profile] = dormant.effects;
      expect(worn.changes.map((c: any) => c.key)).toEqual(["system.traits.dr.value", "system.traits.dr.value", "system.abilities.str.value"]);
      expect(worn.changes[2].value).toBe("21");
      // the avatar is a self-enchantment: its effect and Lightning Strike only exist while it lasts
      expect(avatar.options.transfer).toBe(true);
      expect(avatar.changes.map((c: any) => c.key)).toEqual(["system.traits.di.value", "system.traits.di.value"]);
      expect(profile).toMatchObject({ type: "enchant", activityMatch: "Storm Avatar" });
      expect(profile.data.flags.ddbimporter).toEqual({
        activityRiders: [dormant.additionalActivities[1].init.id],
        effectRiders: [avatar.data._id],
      });
      expect(dormant.additionalActivities[0].init.type).toBe("enchant");
      expect(names(dormant)).toEqual(["Storm Avatar", "Lightning Strike"]);
      expect(dormant.additionalActivities[1].build.damageParts[0].number).toBe(3);
      const exalted = wondrous(ItemEnrichers.Stormgirdle, "Stormgirdle (Exalted)");
      expect(exalted.effects[0].changes[2].value).toBe("25");
      expect(exalted.effects[1].changes.map((c: any) => c.key)).toContain("system.attributes.movement.hover");
      expect(exalted.additionalActivities[1].build.damageParts[0].number).toBe(5);
      expect(names(exalted)).toContain("Control Weather");
    });
  });

  describe("fabled items by level", () => {
    const fabled = (Enricher: TEnricher, name: string, parsingType = "weapon") => record(Enricher, name, "", {
      parsingType,
      raw: { itemSpells: [] },
      ddbItem: { chargesUsed: 0 },
    });

    it("reads Lv., ordinal and Base suffixes, the unsuffixed record as level 20", async () => {
      const { fabledLevel } = await import("../../../src/parser/enrichers/item/_FabledItem");
      expect(fabledLevel("Storrbani (Lv. 13)")).toBe(13);
      expect(fabledLevel("Shadow Grimoire (9th Level)")).toBe(9);
      expect(fabledLevel("Shadow Grimoire (Base)")).toBe(1);
      expect(fabledLevel("The Grave Blade")).toBe(20);
    });

    it("builds The Grave Blade's properties by level and +3 on the unsuffixed record", () => {
      expect(names(fabled(ItemEnrichers.TheGraveBlade, "The Grave Blade (Lv. 1)"))).toEqual([]);
      expect(fabled(ItemEnrichers.TheGraveBlade, "The Grave Blade (Lv. 5)").activity.data.damage.parts).toEqual([]);
      const nine = fabled(ItemEnrichers.TheGraveBlade, "The Grave Blade (Lv. 9)");
      expect(nine.activity.data.damage.parts[0].types).toEqual(["necrotic"]);
      expect(nine.effects).toEqual([]);
      expect(nine.override).toEqual({});
      const top = fabled(ItemEnrichers.TheGraveBlade, "The Grave Blade");
      expect(names(top)).toEqual(["Refuse to Fall", "Grave Song", "Compel Death"]);
      expect(top.effects[0].activityMatch).toBe("Grave Song");
      expect(top.override.data.system.magicalBonus).toBe(3);
    });

    it("gives Storrbani one fire die and the runes by level, immunity only from Ansuz", () => {
      const five = fabled(ItemEnrichers.Storrbani, "Storrbani (Lv. 5)");
      expect(five.activity.data.damage.parts.map((p: any) => `${p.number}d${p.denomination}`)).toEqual(["1d4"]);
      expect(names(five)).toEqual(["Shield of Faith"]);
      expect(five.additionalActivities[0].build.spellOverride.properties).toContain("concentration");
      const top = fabled(ItemEnrichers.Storrbani, "Storrbani");
      expect(top.activity.data.damage.parts.map((p: any) => `${p.number}d${p.denomination}`)).toEqual(["2d6"]);
      expect(names(top)).toEqual(["Shield of Faith", "Tiwaz Rune", "Thurisaz Rune", "Extra Crit Damage vs Giants", "Ansuz Rune"]);
      expect(top.effects[0].changes[0]).toMatchObject({ key: "system.traits.di.value", type: "add", value: "ALL" });
      expect(fabled(ItemEnrichers.Storrbani, "Storrbani (Lv. 13)").effects).toEqual([]);
    });

    it("gives the Skinchanger Arm Ring its wings, endurance and charges by level", () => {
      const one = fabled(ItemEnrichers.SkinchangerArmRing, "Skinchanger Arm Ring (Lv. 1)", "wonderous");
      expect(names(one)).toEqual([]);
      expect(one.effects).toEqual([]);
      expect(one.override.uses.max).toBe("");
      const thirteen = fabled(ItemEnrichers.SkinchangerArmRing, "Skinchanger Arm Ring (Lv. 13)", "wonderous");
      expect(names(thirteen)).toEqual(["Raven Wings", "Bear's Endurance"]);
      expect(thirteen.effects.map((e: any) => e.activityMatch)).toEqual(["Raven Wings", "Bear's Endurance"]);
      const top = fabled(ItemEnrichers.SkinchangerArmRing, "Skinchanger Arm Ring (Lv. 17)", "wonderous");
      expect(names(top)).toContain("Polymorph");
      expect(top.override.uses.max).toBe("3");
    });

    it("scales the Shadow Grimoire's glyph and adds its owner's properties by level", () => {
      const base = fabled(ItemEnrichers.ShadowGrimoire, "Shadow Grimoire (Base)", "wonderous");
      expect(names(base)).toEqual(["Glyph of Warding"]);
      expect(base.additionalActivities[0].build.saveOverride.dc.formula).toBe("13");
      const nine = fabled(ItemEnrichers.ShadowGrimoire, "Shadow Grimoire (9th Level)", "wonderous");
      expect(nine.additionalActivities[0].build.damageParts[0].number).toBe(6);
      const top = fabled(ItemEnrichers.ShadowGrimoire, "Shadow Grimoire", "wonderous");
      expect(names(top)).toEqual(["Glyph of Warding", "Scroll Page", "Shadow Step", "Journey to the Shadow Realm"]);
      expect(top.additionalActivities[0].build.saveOverride.dc.formula).toBe("15");
      expect(top.additionalActivities.every((a: any) => a.build.durationOverride.units === "inst")).toBe(true);
      expect(top.ignoredDescriptionSpells).toEqual(["Plane Shift"]);
    });
  });

  it("builds only the songs a Headbanger Lute record describes", () => {
    const both = "Panic! at the Tavern. Each creature must make a DC 14 Wisdom saving throw, taking 4d6 psychic damage. Mithrallica. Each creature in a 20-foot cone must make a DC 14 Strength saving throw, taking 4d6 thunder damage.";
    const lute = record(ItemEnrichers.HeadbangerLute, "Headbanger Lute (Rare Club)", both);
    expect(names(lute)).toEqual(["Corrosive Strike", "Panic! at the Tavern", "Mithrallica"]);
    expect(lute.additionalActivities[2].build.targetOverride.template.size).toBe("20");
    expect(names(record(ItemEnrichers.HeadbangerLute, "Headbanger Lute (Uncommon Club)", "A lute that deals an additional 1d8 acid damage."))).toEqual(["Corrosive Strike"]);
  });

  it("gives Gunnspier Backfire or Chomp by rarity and keeps Sword of Kas's save on its wielder", () => {
    expect(names(record(ItemEnrichers.Gunnspier, "Gunnspier (Rare Pike)"))).toEqual(["Point Blank Shot", "Backfire"]);
    expect(names(record(ItemEnrichers.Gunnspier, "Gunnspier (Very Rare Pike)"))).toEqual(["Point Blank Shot", "Chomp"]);
    const kas = record(ItemEnrichers.SwordOfKas, "Sword of Kas");
    expect(kas.additionalActivities[1].build.targetOverride.affects.type).toBe("self");
  });

  it("puts charges the text states onto items DDB leaves without uses", () => {
    const teeth = record(ItemEnrichers.TrappersTeeth, "Trapper's Teeth", "The teeth have 4 charges and regain all expended charges at dawn.", { ddbItem: { chargesUsed: 0 } });
    expect(teeth.override.uses).toMatchObject({ max: "4", recovery: [{ period: "dawn", type: "recoverAll" }] });
  });

  it("drops only the auto status effect, keeping the effects DDB's modifiers grant the wielder", () => {
    const staff = record(ItemEnrichers.StaffOfPower, "Staff of Power");
    expect(staff.clearAutoEffects).toBe(false);
    expect(staff.clearAutoStatusEffect).toBe(true);
    expect(staff.addAutoAdditionalActivities).toBe(false);
    // the beams' fixed +7 spell attack bonus would import as a bonus to all ranged spell attacks
    const bident = record(ItemEnrichers.EldritchBident, "Eldritch Bident");
    expect(bident.clearAutoEffects).toBe(true);
    // and DDB's 1d8 force is the beams' damage, which must not land on the bident's own hits
    expect(bident.activity.data.damage.parts).toEqual([]);
    const beams = bident.additionalActivities.find((a: any) => a.init.name === "Eldritch Beams");
    expect(beams.overrides).toMatchObject({ flatAttack: "7", data: { attack: { type: { value: "ranged", classification: "spell" } } } });
    expect(beams.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, types: ["force"] });
    expect(beams.build.targetOverride.affects.count).toBe("2");
    const warlockBeams = bident.additionalActivities.find((a: any) => a.init.name === "Eldritch Beams (Warlock)");
    expect(warlockBeams.overrides.flatAttack).toBeUndefined();
    expect(warlockBeams.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 12, bonus: "@abilities.cha.mod" });
    // DDB grants these immunities permanently; the enrichers rebuild them as resistance or a rune
    expect(record(ItemEnrichers.Stormgirdle, "Stormgirdle (Dormant)").clearAutoEffects).toBe(true);
    expect(record(ItemEnrichers.Storrbani, "Storrbani (Lv. 17)").clearAutoEffects).toBe(true);
  });

  it("leaves Will of the Talon's resistances to DDB's modifiers where the record carries them", () => {
    const resistances = ["fire", "acid", "cold", "lightning", "poison"].map((subType) => ({ type: "resistance", subType }));
    const awakened = record(ItemEnrichers.WillOfTheTalon, "Will of the Talon (Awakened)", "", {
      ddbDefinition: { description: "", properties: [], grantedModifiers: resistances },
    });
    expect(awakened.effects.map((e: any) => e.name)).toEqual(["Frightful Presence"]);
  });

  it("rebuilds the on-hit damage DDB carries only as Restriction attacks", () => {
    const fife = record(ItemEnrichers.FifeOfDragonsong, "Fife of Dragonsong");
    expect(fife.activity.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 6, types: ["thunder"] }] });
    // the one cone pushes enemies and bolsters allies
    const [song, allies] = fife.additionalActivities;
    expect(song.overrides.data.target.affects.type).toBe("enemy");
    expect(song.overrides.additionalConsumptionTargets).toEqual([
      { type: "itemUses", target: "feat:bardic-inspiration", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    expect(allies.overrides.data.target.affects.type).toBe("ally");
    expect(fife.effects[0]).toMatchObject({ activityMatch: "Dragonsong: Allies", options: { expiry: "turnEnd" } });
    // Hazirawn's attuned die is its own activity, so the unattuned 1d6 is set on the attack
    const hazirawn = record(ItemEnrichers.Hazirawn, "Hazirawn");
    expect(hazirawn.activity.data.damage.parts).toMatchObject([{ number: 1, denomination: 6, types: ["necrotic"] }]);
    const abbot = record(ItemEnrichers.SwordOfTheCrimsonAbbot, "Sword of the Crimson Abbot, +1");
    expect(abbot.activity.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 6, types: ["necrotic"] }] });

    const flooze = (name: string, description: string, dice: number, restriction: string) => record(ItemEnrichers.Flooze, name, description, {
      ddbDefinition: {
        description,
        properties: [],
        grantedModifiers: [{ type: "damage", subType: "acid", restriction, dice: { diceCount: 1, diceValue: dice } }],
      },
    });
    const uncommon = flooze("Flooze (Uncommon)", "This magic flail deals an extra 1d6 acid damage to the first target it hits on each of your turns.", 6, "1st target hit on your turn");
    expect(uncommon.activity.data).toBeUndefined();
    expect(names(uncommon)).toEqual(["Acid Damage", "Reachier"]);
    expect(uncommon.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["acid"] });
    const veryRare = flooze("Flooze (Very Rare)", "This magic flail deals an extra 1d8 acid damage to any target it hits.", 8, "");
    expect(names(veryRare)).toEqual(["Reachier"]);
    expect(veryRare.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, types: ["acid"] });

    const sword = record(ItemEnrichers.Spellsword, "Spellsword", "", { data: { system: { uses: {}, magicalBonus: 1 } } });
    const [low, high] = sword.additionalActivities;
    expect([low.init.name, high.init.name]).toEqual(["Activated: 3rd-4th Level Slot", "Activated: 5th+ Level Slot"]);
    expect(low.overrides.data.attack.bonus).toBe("");
    expect(low.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, bonus: "@mod + 1", types: ["force"] });
    expect(high.overrides.data.attack.bonus).toBe("1");
    expect(high.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 10, bonus: "@mod + 2", types: ["force"] });
  });

  describe("conditional extra weapon damage", () => {
    // a record whose DDB damage modifiers are these (type, dice, restriction) triples
    const armed = (Enricher: TEnricher, name: string, mods: [string, number, number, string][], description = "", canAttune = false) => record(Enricher, name, description, {
      ddbDefinition: {
        description,
        properties: [],
        canAttune,
        grantedModifiers: mods.map(([subType, diceCount, diceValue, restriction]) => ({ type: "damage", subType, restriction, dice: { diceCount, diceValue } })),
      },
    });
    const conditions = (effect: any) => JSON.parse(effect.changes[0].conditions);
    const extra = (e: any, name: string) => e.additionalActivities.find((a: any) => a.init.name === name);

    it("gates a damage rule on a weapon attack, and on attunement when the weapon needs it", () => {
      const thrown = { k: "roll.attack.mode", o: "exact", v: "thrown" };
      const plain = weaponDamageBonus(armed(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal (Lv. 9)", []), "1d6[lightning]", [thrown]);
      expect(plain).toMatchObject({ key: "damage", type: "dnd5e.bonus", value: "1d6[lightning]" });
      expect(JSON.parse(plain.conditions as string)).toEqual([{ k: "roll.attack.classification", o: "exact", v: "weapon" }, thrown]);
      const attuned = weaponDamageBonus(armed(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal (Lv. 9)", [], "", true), "1d6[lightning]");
      expect(JSON.parse(attuned.conditions as string)).toContainEqual({ k: "item.attuned", o: "exact", v: true });
    });

    it("moves each condition-bound die off the attack onto a passive enchantment of the weapon", () => {
      const flail = armed(ItemEnrichers.FuriousFlail, "Furious Flail", [["fire", 1, 8, ""]]);
      expect(flail.activity).toMatchObject({ primaryOnly: true, data: { damage: { includeBase: true, parts: [] } } });
      const [fire] = flail.effects;
      // a transfer enchantment applies to its own weapon, whose rules dnd5e collects only for that weapon
      expect(fire).toMatchObject({ type: "enchant", options: { transfer: true, durationSeconds: null, expiry: null } });
      expect(fire.changes[0].value).toBe("1d8[fire]");
      expect(conditions(fire)).toContainEqual({ k: "statuses.raging", o: "gte", v: 1 });
      // the lash requires attunement by a mind flayer
      const lash = armed(ItemEnrichers.MindLash, "Mind Lash", [["psychic", 2, 4, ""]], "", true);
      expect(conditions(lash.effects[0])).toContainEqual({ k: "details.type.value", o: "exact", v: "aberration" });
      expect(conditions(lash.effects[0])).toContainEqual({ k: "item.attuned", o: "exact", v: true });
      expect(extra(lash, "Strip Will").build.rangeOverride.value).toBe("5");
      expect(lash.effects[1]).toMatchObject({ name: "Mind Lash: Will Stripped", activityMatch: "Strip Will", options: { durationSeconds: 60 } });
      expect(lash.effects[1].changes.map((c: any) => c.key)).toEqual(["int", "wis", "cha"].map((a) => `system.abilities.${a}.save.roll.mode`));
    });

    it("gives Giant Slayer an Against Giants attack rather than a toggle, and leaves restricted variants alone", () => {
      const slayer = armed(ItemEnrichers.GiantSlayer, "Giant Slayer", [["additional", 2, 6, ""]]);
      expect(slayer.effects).toEqual([]);
      const giants = extra(slayer, "Against Giants");
      expect(giants.init.type).toBe("attack");
      // DDB's untyped "additional" die rolls as the weapon's own type
      expect(giants.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 2, denomination: 6, types: [] }] });
      const variant = armed(ItemEnrichers.GiantSlayer, "Giant Slayer Longsword", [["additional", 2, 6, "Against Giants"]]);
      expect(variant.activity).toBeNull();
      expect(variant.additionalActivities).toEqual([]);
    });

    it("makes Whelm thrown and gates its extra die on a ranged attack, reading the 2014 dice from the text", () => {
      const text2024 = "Whelm has the Thrown property with a normal range of 60 feet and a long range of 180 feet. When you hit with a ranged attack roll using Whelm, the target takes an extra 1d8 Force damage, or an extra 4d8 Force damage if the target is a Construct, an Elemental, or a Giant.";
      const whelm = armed(ItemEnrichers.Whelm, "Whelm", [["force", 1, 8, ""], ["force", 4, 8, "if the target is a Construct"]], text2024);
      expect(whelm.thrownRange).toEqual({ value: 60, long: 180 });
      expect(whelm.additionalActivities).toEqual([]);
      expect(whelm.effects[1].changes[0].value).toBe("1d8[force]");
      expect(conditions(whelm.effects[1])).toContainEqual({ k: "roll.attack.type", o: "exact", v: "ranged" });
      const text2014 = "Whelm has the thrown property, with a normal range of 20 feet and a long range of 60 feet. When you hit with a ranged weapon attack using it, the target takes an extra 1d8 bludgeoning damage, or an extra 2d8 bludgeoning damage if the target is a giant.";
      const legacy = armed(ItemEnrichers.Whelm, "Whelm", [], text2014);
      expect(legacy.thrownRange).toEqual({ value: 20, long: 60 });
      expect(legacy.effects[1].changes[0].value).toBe("1d8[bludgeoning]");
      expect(extra(legacy, "Against Giants").overrides.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 8, types: ["bludgeoning"] });
    });

    it("applies Hazirawn's Wounding from the attack and gates its second die on attunement", () => {
      const hazirawn = record(ItemEnrichers.Hazirawn, "Hazirawn");
      expect(names(hazirawn)).toEqual(["End Wounding"]);
      expect(hazirawn.activity.noeffect).toBeUndefined();
      const wounding = hazirawn.effects.find((e: any) => e.name === "Hazirawn: Wounding");
      expect(wounding.activityTypesMatch).toEqual(["attack"]);
      const attuned = hazirawn.effects.find((e: any) => e.name === "Hazirawn: Attuned");
      expect(attuned.type).toBe("enchant");
      const javelin = armed(ItemEnrichers.TordalfrsRebuttal, "Tordalfr's Rebuttal (Lv. 9)", [["lightning", 1, 6, ""]]);
      expect(javelin.activity.data.damage.parts).toEqual([]);
      const lightning = javelin.effects[0].changes.find((c: any) => c.value === "1d6[lightning]");
      expect(JSON.parse(lightning.conditions)).toContainEqual({ k: "roll.attack.mode", o: "startswith", v: "thrown" });
      expect(JSON.parse(lightning.conditions)).toContainEqual({ k: "details.level", o: "gte", v: 9 });
    });

    it("smolders the Warhammer by a self enchantment and keeps Scorpion Lasher's venom as an activity", () => {
      const hammer = record(ItemEnrichers.WarhammerOfEruptions, "Warhammer of Eruptions");
      const smolderActivity = extra(hammer, "Smoldering");
      expect(smolderActivity.init.type).toBe("enchant");
      expect(smolderActivity.overrides.data.enchant).toEqual({ self: true });
      const [smolder] = hammer.effects;
      expect(smolder).toMatchObject({ type: "enchant", activityMatch: "Smoldering", options: { transfer: false, durationSeconds: 18 } });
      expect(smolder.changes[0].value).toBe("1d6[fire]");
      expect(smolder.changes[1]).toMatchObject({ key: "activities[enchant].name", value: "Cool Warhammer" });
      const lasher = record(ItemEnrichers.ScorpionLasher, "Scorpion Lasher");
      expect(lasher.activity.data.damage.parts).toEqual([]);
      expect(names(lasher)).toEqual(["Venom", "Venom: Pull"]);
      expect(lasher.addAutoAdditionalActivities).toBe(false);
      expect(extra(lasher, "Venom: Pull").build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "13" } });
      // an on-hit rider reaches as far as the weapon: the whip's 10 feet, a bow's long range
      const whip = record(ItemEnrichers.ScorpionLasher, "Scorpion Lasher", "", { ddbDefinition: { description: "", properties: [], range: 10, longRange: null } });
      expect(extra(whip, "Venom").build.rangeOverride).toMatchObject({ value: "10", units: "ft" });
      const bow = record(ItemEnrichers.Fenthras, "Fenthras (Awakened)", "", { ddbDefinition: { description: "", properties: [], range: 150, longRange: 600 } });
      expect(extra(bow, "Bramble Shot").build.rangeOverride.value).toBe("600");
    });

    it("gives the Storm Boomerang one self-consumed thunder strike that also stuns", () => {
      const boomerang = record(ItemEnrichers.StormBoomerang, "Storm Boomerang");
      expect(boomerang.activity.data.damage.parts).toEqual([]);
      expect(boomerang.addAutoAdditionalActivities).toBe(false);
      const [strike] = boomerang.additionalActivities;
      expect(strike.init.name).toBe("Thunderous Strike");
      expect(strike.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] }, damage: { onSave: "full" } } });
      expect(boomerang.effects[0]).toMatchObject({ activityMatch: "Thunderous Strike", statuses: ["Stunned"] });
    });

    it("gives exalted Ruin's Wake a once-a-dawn battle cry granting chosen allies advantage", () => {
      const awakened = record(ItemEnrichers.RuinsWake, "Ruin's Wake (Awakened)");
      expect(awakened.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Retaliate"]);
      // the reaction attack recovers on a rest, apart from the dawn properties
      expect(awakened.additionalActivities[0].overrides.data.uses.recovery[0].period).toBe("sr");
      const exalted = record(ItemEnrichers.RuinsWake, "Ruin's Wake");
      expect(exalted.keepParsedActivities).toBe(true);
      expect(exalted.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Retaliate", "Battle Cry", "Bloodthirst"]);
      expect(exalted.override.uses.max).toBe("");
      const activities: Record<string, any> = { save: { type: "save", consumption: { targets: [{ type: "itemUses", value: "1" }] } } };
      exalted.override.func({ enricher: { data: { system: { activities } } } });
      expect(activities.save.consumption.targets[0].type).toBe("activityUses");
      expect(activities.save.uses.recovery[0].period).toBe("dawn");
      const cry = exalted.additionalActivities[1];
      expect(cry.init.name).toBe("Battle Cry");
      expect(cry.build.activationOverride.type).toBe("bonus");
      expect(cry.build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
      // Jack's 2026-10-06 ruling: chosen allies
      expect(cry.overrides.data.target.affects).toMatchObject({ type: "ally", choice: true });
      // the ordinary attack owns DDB's extra dice, which Retaliate also rolls
      expect(exalted.activity).toMatchObject({ primaryOnly: true, data: { damage: { includeBase: true } } });
      // Retaliate's AC5e Advantage first, then the battle cry's native rule
      expect(exalted.effects[0]).toMatchObject({ ac5eOnly: true, name: "Ruin's Wake: Retaliate" });
      expect(exalted.effects[1].changes[0]).toMatchObject({ key: "attack", type: "dnd5e.advantage", value: "1" });
    });

    it("builds both Nightbringer records as one weapon with an alignment-gated evil effect", () => {
      for (const name of ["Nightbringer", "Nightbringer (Evil Alignment)"]) {
        const mace = record(ItemEnrichers.Nightbringer, name, "", { ddbItem: { chargesUsed: 0 } });
        expect(mace.clearAutoEffects).toBe(true);
        expect(mace.override.uses).toMatchObject({ max: "6", recovery: [{ period: "dawn", type: "formula", formula: "1d6" }] });
        expect(names(mace)).toEqual(["Midnight Shroud (Evil Only)"]);
        const evil = mace.effects.find((e: any) => e.name === "Nightbringer: Evil Alignment");
        expect(JSON.parse(evil.data.system.conditions)).toEqual({ k: "details.alignment", o: "icontains", v: "evil" });
        expect(mace.effects.find((e: any) => e.activityMatch === "Midnight Shroud (Evil Only)").statuses).toEqual(["Blinded"]);
      }
    });

    it("gives the 2024 Weapons of Wounding a hit save carrying Wounded, keeping the 2014 wounds", () => {
      const save2024 = "When you hit a creature with an attack using this magic weapon, the target takes an extra 2d6 Necrotic damage and must succeed on a DC 15 Constitution saving throw or be unable to regain Hit Points for 1 hour.";
      const wounding = record(ItemEnrichers.WeaponOfWounding, "Glaive of Wounding", save2024);
      expect(names(wounding)).toEqual(["Wounding"]);
      expect(wounding.effects[0]).toMatchObject({ name: "Wounded", activityMatch: "Wounding", options: { durationSeconds: 3600 } });
      expect(names(record(ItemEnrichers.WeaponOfWounding, "Longsword of Wounding", "Once per turn, when you hit a creature with an attack using this magic weapon, you can wound the target.")))
        .toEqual(["Wound", "Wound Damage", "End Wounds", "Treat Wounds"]);
    });

    it("reads each Terrorasque record's charges, DC and dice multiplier from its text", () => {
      const veryRare = "This weapon has 7 charges and regains 1d6 + 1 charges daily at dawn. roll five times as many damage dice for the weapon. must succeed on a DC 16 Wisdom saving throw or be frightened. Tar Strike. As an action, you can mentally command this weapon. DC 16 Strength check.";
      const glaive = record(ItemEnrichers.Terrorasque, "Terrorasque (Very Rare Glaive)", veryRare, {
        ddbDefinition: { description: veryRare, properties: [], damage: { diceCount: 1, diceValue: 10 }, damageType: "Slashing" },
        data: { system: { uses: {}, magicalBonus: 2 } },
        ddbItem: { chargesUsed: 0 },
      });
      expect(glaive.override.uses).toMatchObject({ max: "7", recovery: [{ formula: "1d6 + 1" }] });
      expect(names(glaive)).toEqual(["Ferocious Blow", "Terrorise", "Tar Strike", "Escape the Tar"]);
      expect(extra(glaive, "Ferocious Blow").overrides.data.damage.parts[0]).toMatchObject({ number: 5, denomination: 10, bonus: "@mod + 2", types: ["slashing"] });
      expect(extra(glaive, "Terrorise").build.saveOverride.dc.formula).toBe("16");
      expect(glaive.effects.map((e: any) => e.activityMatch)).toEqual(["Terrorise", "Tar Strike"]);
    });

    it("drips Edge of Dissolution's acid from a self enchantment rather than every hit", () => {
      const edge = armed(ItemEnrichers.EdgeOfDissolution, "Edge of Dissolution, Longsword", [["acid", 2, 6, ""]]);
      expect(edge.activity.data.damage.parts).toEqual([]);
      expect(edge.clearAutoStatusEffect).toBe(true);
      expect(extra(edge, "Acid Blade").overrides.data.enchant).toEqual({ self: true });
      expect(edge.effects[0]).toMatchObject({ type: "enchant", activityMatch: "Acid Blade", options: { durationSeconds: null, expiry: null } });
      expect(edge.effects[0].changes[0].value).toBe("2d6[acid]");
      expect(edge.effects[0].changes[1]).toMatchObject({ key: "activities[enchant].name", value: "Remove Acid" });
    });

    it("stores Godsteel Worldcarver with a renaming self enchantment and banishes on a 20", () => {
      const sword = record(ItemEnrichers.GodsteelWorldcarver, "Godsteel Worldcarver (Longsword)", "", {
        ddbDefinition: { description: "", properties: [], range: 5 },
      });
      expect(sword.addAutoAdditionalActivities).toBe(false);
      expect(names(sword)).toEqual(["Banishing Strike", "Radiant Restoration (Cleric or Paladin)", "Send to Extradimensional Space"]);
      // a cleric or paladin's healing is half the radiant damage, entered as the situational bonus
      const restore = extra(sword, "Radiant Restoration (Cleric or Paladin)");
      expect(restore.init.type).toBe("heal");
      expect(restore.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" }, types: ["healing"] });
      expect(restore.build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
      const store = extra(sword, "Send to Extradimensional Space");
      expect(store.init.type).toBe("enchant");
      expect(store.build.activationOverride.type).toBe("bonus");
      expect(store.overrides.data.enchant).toEqual({ self: true });
      expect(sword.effects[0]).toMatchObject({ type: "enchant", activityMatch: "Send to Extradimensional Space", options: { expiry: null } });
      expect(sword.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
        ["name", "{} (In Extradimensional Space)"],
        ["activities[enchant].name", "Retrieve from space"],
      ]);
      const banish = extra(sword, "Banishing Strike");
      expect(banish.build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "17" } });
      expect(banish.build.activationOverride).toMatchObject({ type: "special", condition: expect.stringContaining("roll a 20") });
      expect(banish.overrides.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 3, denomination: 8, types: ["radiant"] }] });
      expect(sword.effects[1]).toMatchObject({ activityMatch: "Banishing Strike", statuses: ["Incapacitated"], options: { expiry: "sourceStart" } });
    });

    it("gives the Hellfire Pitchfork its 15/45 throw, a bonus-action recall and the recall's pillar of flame", () => {
      const fork = armed(ItemEnrichers.HellfirePitchfork, "Hellfire Pitchfork", [["radiant", 1, 8, ""], ["fire", 1, 8, "Bonus Action to retrieve after ranged attack: Dex. Save: DC 16 to 5-ft. pillar"]]);
      expect(fork.addAutoAdditionalActivities).toBe(false);
      expect(names(fork)).toEqual(["Recall Pitchfork", "Pillar of Flame"]);
      const recall = extra(fork, "Recall Pitchfork");
      expect(recall.init.type).toBe("utility");
      expect(recall.build.activationOverride).toMatchObject({ type: "bonus", value: 1 });
      const pillar = extra(fork, "Pillar of Flame");
      expect(pillar.build.saveOverride).toMatchObject({ ability: ["dex"], dc: { formula: "16" } });
      expect(pillar.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, types: ["fire"] });
      const document: any = { type: "weapon", system: { range: { value: 20, long: 60, units: "ft", reach: null } } };
      fork.override.func({ enricher: { data: document } });
      expect(document.system.range).toEqual({ value: 15, long: 45, units: "ft", reach: null });
    });

    it("frightens a Moonsteel target out of its true form without a save, and retimes the true form save", () => {
      const rapier = record(ItemEnrichers.Moonsteel, "Moonsteel Rapier", "", { ddbDefinition: { description: "", properties: [], range: 5 } });
      expect(rapier.addAutoAdditionalActivities).toBe(false);
      expect(names(rapier)).toEqual(["Frighten Untrue Form Creature", "Return to True Form"]);
      const frighten = extra(rapier, "Frighten Untrue Form Creature");
      expect(frighten.init.type).toBe("utility");
      expect(frighten.build.activationOverride.type).toBe("special");
      expect(rapier.effects[0]).toMatchObject({ activityMatch: "Frighten Untrue Form Creature", statuses: ["Frightened"], options: { expiry: "sourceStart" } });
      expect(extra(rapier, "Return to True Form").build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "13" } });
    });

    it("gives exalted Whisper a shadow teleport as far as the dagger throws", () => {
      const dagger = (name: string) => record(ItemEnrichers.Whisper, name, "", { ddbDefinition: { description: "", properties: [], range: 20, longRange: 60 } });
      expect(names(dagger("Whisper (Awakened)"))).toEqual([]);
      const exalted = dagger("Whisper (Exalted)");
      expect(exalted.keepParsedActivities).toBe(true);
      const shadow = extra(exalted, "Shadow Merge");
      expect(shadow.init.type).toBe("teleport");
      expect(shadow.build.activationOverride.type).toBe("special");
      expect(shadow.build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
      expect(names(dagger("Whisper"))).toEqual(["Shadow Merge"]);
    });

    it("lets a thrown Martialist's Quarterstaff end its Throw early without spending a charge", () => {
      const staff = record(ItemEnrichers.MartialistsQuarterstaff, "Martialist's Quarterstaff");
      const thrown = staff.effects.find((e: any) => e.name === "Thrown Quarterstaff");
      expect(thrown.changes).toContainEqual(expect.objectContaining({ key: "activities[enchant].name", value: "End Throw" }));
      expect(thrown.changes).toContainEqual(expect.objectContaining({ key: "activities[enchant].consumption.targets", value: "[]" }));
      expect(staff.additionalActivities[0].overrides.data.enchant).toEqual({ self: true });
    });

    it("gives the fused Starmetal Solar Axe a light activity, and the Battleaxes none", () => {
      const fused = "Fused State (Greataxe). These flames shed Bright Light in a 20-foot radius and Dim Light for an additional 20 feet. The light is sunlight.";
      const greataxe = record(ItemEnrichers.StarmetalSolarAxe, "Starmetal Solar Axe (Greataxe)", fused);
      expect(greataxe.keepParsedActivities).toBe(true);
      expect(names(greataxe)).toEqual(["Stellar Flames"]);
      expect(extra(greataxe, "Stellar Flames").init.type).toBe("utility");
      expect(greataxe.effects[0]).toMatchObject({ activityMatch: "Stellar Flames", options: { durationSeconds: null, expiry: null } });
      expect(greataxe.effects[0].tokenChanges.slice(0, 2).map((c: any) => [c.key, c.value])).toEqual([["token.light.bright", "20"], ["token.light.dim", "40"]]);
      const battleaxe = record(ItemEnrichers.StarmetalSolarAxe, "Starmetal Solar Axe (Battleaxe)", "Fissioned State (Battleaxes). The axes orbit you slowly.");
      expect(names(battleaxe)).toEqual([]);
      expect(battleaxe.effects).toEqual([]);

      // each state change is a bonus action burst, named by its damage, once per long rest
      const shared = { type: "action", value: 1, condition: "" };
      const activities: Record<string, any> = {
        attack: { type: "attack", activation: shared },
        fission: { type: "save", name: "Save", activation: shared, damage: { parts: [{ number: 3, denomination: 6, types: ["lightning"] }] } },
        fusion: { type: "save", name: "Fusion", activation: shared, damage: { parts: [{ number: 3, denomination: 6, types: ["fire"] }] } },
      };
      greataxe.override.func({ enricher: { data: { system: { activities } } } });
      expect(activities.attack.activation.type).toBe("action");
      expect(activities.fission).toMatchObject({
        name: "Fission",
        activation: { type: "bonus" },
        range: { override: true, units: "self" },
        target: { template: { type: "radius", size: "30" } },
        uses: { max: "1", recovery: [{ period: "lr" }] },
        consumption: { targets: [{ type: "activityUses", value: "1" }] },
      });
      expect(activities.fusion.name).toBe("Fusion");
    });

    it("gives the Diamond Staff a one-minute Dazzling Light for a charge", () => {
      const staff = record(ItemEnrichers.DiamondStaff, "Diamond Staff");
      expect(staff.keepParsedActivities).toBe(true);
      const light = extra(staff, "Dazzling Light");
      expect(light.init.type).toBe("utility");
      expect(light.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { duration: { value: "1", units: "minute" } } });
      const lightEffect = staff.effects.find((e: any) => e.activityMatch === "Dazzling Light");
      expect(lightEffect).toMatchObject({ options: { durationSeconds: 60, expiry: null } });
      expect(lightEffect.tokenChanges.map((c: any) => [c.key, c.value])).toEqual([["token.light.bright", "40"], ["token.light.dim", "80"]]);
      expect(staff.effects.find((e: any) => e.name === "Diamond Staff: Adept").changes[0].key).toBe("system.skills.arc.roll.mode");
      // the +3 is the staff's own bonus, and DDB's melee-wide modifier is dropped from the effects
      const data: any = {
        type: "weapon",
        system: { activities: { save: { type: "save", name: "Save", save: { ability: ["con"] } } } },
        effects: [{ name: "Diamond Staff", system: { changes: [{ key: "system.rolls.attack.mwak.bonus", value: "3" }] }, statuses: [] }],
      };
      staff.override.func({ enricher: { data } });
      expect(data.system.magicalBonus).toBe(3);
      expect(data.effects).toEqual([]);
      expect(data.system.activities.save).toMatchObject({ name: "Stunning Hit", activation: { type: "special" } });
    });

    it("gives every Pyremaul stage a light, and moves the exalted crit fire into the attack's critical bonus", () => {
      const dormant = record(ItemEnrichers.Pyremaul, "Pyremaul (Dormant)");
      expect(names(dormant)).toEqual(["Shed Light"]);
      expect(dormant.effects[0]).toMatchObject({ activityMatch: "Shed Light", options: { durationSeconds: null, expiry: null } });
      expect(dormant.effects[0].tokenChanges.map((c: any) => [c.key, c.value])).toEqual([["token.light.bright", "30"], ["token.light.dim", "60"]]);
      // the stage bonus is to attack rolls only
      expect(dormant.activity.data.attack.bonus).toBe("1");
      expect(dormant.activity.data.damage.critical).toBeUndefined();
      const awakened = record(ItemEnrichers.Pyremaul, "Pyremaul (Awakened)");
      expect(names(awakened)).toEqual(["Shed Light", "Burning Hands", "Critical Hit: Knocked Prone"]);
      expect(extra(awakened, "Burning Hands").build.spellOverride.level).toBe(2);
      expect(extra(awakened, "Critical Hit: Knocked Prone").build.saveOverride.dc.formula).toBe("15");
      const exalted = record(ItemEnrichers.Pyremaul, "Pyremaul (Exalted)");
      expect(exalted.addAutoAdditionalActivities).toBe(false);
      expect(exalted.activity.data.damage).toMatchObject({ parts: [{ number: 3, denomination: 6, types: ["fire"] }], critical: { bonus: "3d6[fire]" } });
      expect(extra(exalted, "Burning Hands").build.spellOverride.level).toBe(3);
      const immolate = extra(exalted, "Immolate Dead");
      expect(immolate.init.type).toBe("damage");
      expect(immolate.build.damageParts[0]).toMatchObject({ number: 10, denomination: 10, types: ["fire"] });
      expect(immolate.build.targetOverride.affects.type).toBe("self");
      expect(immolate.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
      // the unsuffixed record carries the exalted text
      expect(names(record(ItemEnrichers.Pyremaul, "Pyremaul"))).toContain("Immolate Dead");
    });

    it("gives the Infernal Chain a grappled burn, a pull and its curse save instead of a Restriction attack", () => {
      const chain = record(ItemEnrichers.InfernalChain, "Infernal Chain", "", { ddbDefinition: { description: "", properties: [], range: 10 } });
      expect(chain.addAutoAdditionalActivities).toBe(false);
      expect(names(chain)).toEqual(["Grappled: Burning Chain", "Grappled: Pull", "Curse"]);
      const burn = extra(chain, "Grappled: Burning Chain");
      expect(burn.init.type).toBe("damage");
      expect(burn.build.damageParts[0]).toMatchObject({ number: 2, denomination: 8, types: ["fire"] });
      expect(burn.build.rangeOverride.value).toBe("10");
      expect(extra(chain, "Grappled: Pull").build.activationOverride.type).toBe("bonus");
      const curse = extra(chain, "Curse");
      expect(curse.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "16" } });
      expect(curse.build.targetOverride.affects.type).toBe("self");
    });

    it("gives Fenthras its own Oracle Shot and a self-consumed Bramble Shot by stage", () => {
      const dormant = record(ItemEnrichers.Fenthras, "Fenthras (Dormant)");
      expect(names(dormant)).toEqual(["Oracle Shot"]);
      expect(dormant.override).toMatchObject({ uses: { max: "" } });
      const awakened = record(ItemEnrichers.Fenthras, "Fenthras (Awakened)");
      const bramble = extra(awakened, "Bramble Shot");
      expect(bramble.build.saveOverride.dc.formula).toBe("15");
      expect(bramble.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1" }, damage: { onSave: "full" } } });
      const exalted = extra(record(ItemEnrichers.Fenthras, "Fenthras (Exalted)"), "Bramble Shot");
      expect(exalted.build.saveOverride.dc.formula).toBe("17");
      expect(exalted.overrides.data.uses.max).toBe("2");
      expect(awakened.effects[0]).toMatchObject({ activityMatch: "Bramble Shot", statuses: ["Restrained"] });
    });

    it("retargets Thornpiercer's dagger burst to up to four chosen enemies within 10 feet of the target", () => {
      const activities: Record<string, any> = {
        dagger: { type: "save", save: { ability: ["dex"] }, target: { affects: { count: "1", type: "creature" }, template: {} } },
        whip: { type: "save", save: { ability: ["str"] }, target: { affects: { count: "1", type: "creature" }, template: {} } },
      };
      record(ItemEnrichers.Thornpiercer, "Thornpiercer (Dagger)").override.func({ enricher: { data: { system: { activities } } } });
      expect(activities.dagger.target).toMatchObject({
        template: { type: "radius", size: "10", units: "ft" },
        affects: { count: "4", type: "enemy", choice: true },
      });
      expect(activities.dagger.range).toMatchObject({ value: "60", units: "ft" });
      expect(activities.whip.target.affects).toMatchObject({ count: "1", type: "creature" });
      expect(activities.whip.target.template.type).toBe("");
    });

    it("retimes Thornpiercer's shortsword, rapier and whip saves to the hits that trigger them", () => {
      const shared = { type: "action", value: 1, condition: "" };
      const activities: Record<string, any> = {
        attack: { type: "attack", name: "", activation: shared, damage: { parts: [] } },
        rapier: { type: "save", name: "Rapier", activation: shared, save: { ability: ["con"] }, damage: { parts: [] } },
        shortsword: { type: "save", name: "Save", activation: shared, save: { ability: ["con"] }, damage: { onSave: "none", parts: [{ number: 1, denomination: 6, types: ["poison"] }] } },
        whip: { type: "save", name: "Whip", activation: shared, save: { ability: ["str"] }, damage: { parts: [] } },
      };
      record(ItemEnrichers.Thornpiercer, "Thornpiercer").override.func({ enricher: { data: { system: { activities } } } });
      expect(activities.attack.activation.type).toBe("action");
      expect(activities.shortsword.activation).toMatchObject({ type: "special", condition: expect.stringContaining("first creature") });
      expect(activities.shortsword.damage.parts[0]).toMatchObject({ number: 1, denomination: 6 });
      // the rapier's natural-20 save lowers the Hit Point maximum, half on a success
      expect(activities.rapier.activation.condition).toContain("roll a 20");
      expect(activities.rapier.damage).toMatchObject({ onSave: "half", parts: [{ custom: { enabled: true, formula: "0" }, types: ["maximum"] }] });
      expect(activities.whip.activation.condition).toContain("grapple");
      expect(activities.whip.range).toMatchObject({ value: "10", units: "ft" });
    });

    it("retimes Giant Slayer's prone save to the hit on a Giant, and makes Whelm's save a Shock Wave", () => {
      const shared = { type: "action", value: 1, condition: "" };
      const slayerActs: Record<string, any> = {
        attack: { type: "attack", activation: shared },
        save: { type: "save", activation: shared, save: { ability: ["str"] } },
      };
      armed(ItemEnrichers.GiantSlayer, "Giant Slayer Mace", [["additional", 2, 6, "Against Giants"]]).override.func({ enricher: { data: { system: { activities: slayerActs } } } });
      expect(slayerActs.save.activation).toMatchObject({ type: "special", condition: "When you hit a Giant with this weapon" });
      expect(slayerActs.attack.activation.type).toBe("action");

      const text = "Shock Wave. You can take a Magic action to strike the ground with Whelm and send a shock wave out from the point of impact. Each creature of your choice on the ground within 60 feet of that point must succeed on a DC 20 Constitution saving throw or have the Stunned condition for 1 minute.";
      const whelm = armed(ItemEnrichers.Whelm, "Whelm", [], text);
      expect(whelm.clearAutoStatusEffect).toBe(true);
      expect(whelm.effects[0]).toMatchObject({ activityTypesMatch: ["save"], statuses: ["Stunned"], options: { durationSeconds: 60, expiry: null } });
      expect(whelm.effects[0].midiChanges[0].value).toContain("saveDC=20");
      const whelmActs: Record<string, any> = { attack: { type: "attack", activation: shared }, save: { type: "save", name: "Save", activation: shared } };
      whelm.override.func({ enricher: { data: { type: "weapon", system: { properties: [], range: {}, activities: whelmActs } } } });
      expect(whelmActs.save.name).toBe("Shock Wave");
      expect(whelmActs.save.range.units).toBe("self");
      expect(whelmActs.save.target.template).toMatchObject({ type: "radius", size: "60" });
      expect(whelmActs.save.target.affects.choice).toBe(true);
    });

    it("gives Thornpiercer's whip a Thorns damage activity instead of the grapple Restriction attack", () => {
      const whipText = "Whip. When you hit a Medium or smaller creature with this weapon, you can attempt to grapple it with the Whip. The Grappled target takes 1d4 Piercing damage from the Whip's thorns at the start of each of its turns until it's freed.";
      const whip = record(ItemEnrichers.Thornpiercer, "Thornpiercer (Whip)", whipText, {
        ddbDefinition: { description: whipText, properties: [], grantedModifiers: [{ type: "damage", subType: "piercing", restriction: "", dice: { diceCount: 1, diceValue: 4 } }] },
      });
      expect(whip.keepParsedActivities).toBe(true);
      expect(names(whip)).toEqual(["Thorns"]);
      expect(extra(whip, "Thorns").build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["piercing"] });
      // the attack keeps its own extra 1d4, which the Thorns die would otherwise claim
      expect(whip.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 4, types: ["piercing"] });
      // the parent has no weapon attack to set
      expect(record(ItemEnrichers.Thornpiercer, "Thornpiercer", whipText, { parsingType: "ammunition" }).activity).toBeNull();

      const shared = { type: "action", value: 1, condition: "" };
      const activities: Record<string, any> = {
        attack: { type: "attack", name: "", activation: shared, damage: { parts: [], critical: {} } },
        grapple: { type: "attack", name: "Restriction: if failed Grappled save - Escape Str. (Athletics) check: DC 17", damage: { parts: [] } },
        dagger: { type: "save", name: "Dagger", activation: shared, save: { ability: ["dex"] }, target: {}, effects: [{ _id: "grab" }] },
        whipSave: { type: "save", name: "Whip", save: { ability: ["str"] }, damage: { parts: [{ number: 1, denomination: 4 }] }, effects: [{ _id: "grab" }] },
      };
      whip.override.func({ enricher: { data: { system: { activities }, effects: [{ _id: "grab", statuses: ["grappled"] }] } } });
      expect(Object.keys(activities)).toEqual(["attack", "dagger", "whipSave"]);
      expect(activities.whipSave.damage.parts).toEqual([]);
      // the dagger's retarget must not reach the attack through their shared activation object
      expect(activities.attack.activation.type).toBe("action");
      expect(activities.dagger.activation.type).toBe("special");
      expect(activities.dagger.effects).toEqual([]);
      expect(activities.whipSave.effects).toEqual([{ _id: "grab" }]);
    });

    it("puts Coldsnap's frozen and halved speed effects on its save, the halving on a success", () => {
      const [frozen, chilled] = record(ItemEnrichers.Coldsnap, "Coldsnap").effects;
      expect(frozen).toMatchObject({ activityMatch: "Save", options: { expiry: "sourceStart" } });
      expect(frozen.onSave).toBeUndefined();
      expect(frozen.changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0" });
      expect(chilled).toMatchObject({ activityMatch: "Save", onSave: true });
      expect(chilled.changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0.5" });
    });

    it("adds the Staff of the Forgotten One's Invoke Curse beside its parsed saves", () => {
      const staff = record(ItemEnrichers.StaffOfTheForgottenOne, "Staff of the Forgotten One");
      expect(staff.keepParsedActivities).toBe(true);
      const [curse] = staff.additionalActivities;
      expect(curse.build.saveOverride).toMatchObject({ ability: ["con"], dc: { calculation: "spellcasting" } });
      expect(curse.overrides.itemConsumeValue).toBe("1");
      const curseEffect = staff.effects.find((e: any) => e.name === "Cursed by the Forgotten One");
      expect(curseEffect.options).toMatchObject({ durationSeconds: null, expiry: null });
      expect(staff.effects.find((e: any) => e.name === "Staff of the Forgotten One: Lore").changes.map((c: any) => c.key))
        .toEqual(["system.skills.arc.value", "system.skills.his.value"]);
      const activities: Record<string, any> = {
        possess: { type: "save", name: "The Forgotten One", damage: { includeBase: true, parts: [] } },
        destroy: { type: "save", name: "Destroying the Staff", damage: { includeBase: true, parts: [{ number: 24, denomination: 10 }] } },
      };
      staff.override.func({ enricher: { data: { system: { activities } } } });
      expect(activities.possess).toMatchObject({ activation: { type: "special" }, target: { affects: { type: "self" } }, damage: { includeBase: false, parts: [] } });
      expect(activities.destroy).toMatchObject({ range: { units: "self" }, target: { template: { type: "radius", size: "30" } }, damage: { includeBase: false } });
    });
  });

  describe("conditional weapon dice off the attack", () => {
    const parts = (e: any) => e.activity.data.damage.parts;
    const extra = (e: any, name: string) => e.additionalActivities.find((x: any) => x.init.name === name);

    it("fixes the Thunderous Greatclub's limits, Prone and Strength, and Sword of Kas's critical range", () => {
      const club = record(ItemEnrichers.ThunderousGreatclub, "Thunderous Greatclub");
      expect(club.clearAutoStatusEffect).toBe(true);
      expect(names(club)).toEqual(["Clap of Thunder", "Earthquake", "Earthquake: Concentration Save", "Earthquake: Fissure"]);
      expect(club.additionalActivities.map((a: any) => a.overrides.addItemConsume ?? false)).toEqual([false, true, false, false]);
      expect(club.effects).toEqual([expect.objectContaining({ activitiesMatch: ["Clap of Thunder", "Earthquake"], statuses: ["Prone"] })]);
      expect(record(ItemEnrichers.SwordOfKas, "Sword of Kas").activity.data.attack.critical.threshold).toBe(19);
    });

    it("moves charge, mote and choice dice into their own activities", () => {
      for (const [Enricher, name, activity] of [
        [ItemEnrichers.EldritchStaff, "Eldritch Staff", "Eldritch Attack"],
        [ItemEnrichers.Shaedenstaff, "Shaedenstaff", "Annihilating Strike"],
        [ItemEnrichers.CrosierOfDivinePower, "Crosier of Divine Power", "Radiant Mote: Damage"],
        [ItemEnrichers.StaffOfTheReverentWarrior, "Staff of the Reverent Warrior", "True Strike: Radiant"],
        [ItemEnrichers.BladeOfForlornHope, "Blade of Forlorn Hope", "Burning Corona: Radiant"],
        [ItemEnrichers.MagentanSunSaw, "Magentan Sun-Saw (Uncommon)", "Sun-Saw Trigger"],
      ] as [TEnricher, string, string][]) {
        const weapon = record(Enricher, name);
        expect(parts(weapon)).toEqual([]);
        expect(names(weapon)).toContain(activity);
      }
      expect(extra(record(ItemEnrichers.EldritchStaff, "Eldritch Staff"), "Eldritch Attack").overrides).toMatchObject({ addItemConsume: true, addConsumptionScalingMax: "min(3, @item.uses.value)" });
      expect(extra(record(ItemEnrichers.EldritchStaff, "Eldritch Staff"), "Eldritch Escape").init.type).toBe("teleport");
      expect(extra(record(ItemEnrichers.MagentanSunSaw, "Magentan Sun-Saw (Very Rare)"), "Sun-Saw Trigger").build.damageParts[0]).toMatchObject({ number: 2, denomination: 6 });
      const striking = record(ItemEnrichers.StaffOfStriking, "Staff of Striking");
      expect(parts(striking)).toEqual([]);
      expect(striking.additionalActivities[0].build.includeBaseDamage).toBe(false);
    });

    it("lights the Mace of the Black Crown and Witchlight Scimitar through a self enchantment with a light rider", () => {
      const mace = record(ItemEnrichers.MaceOfTheBlackCrown, "Mace of the Black Crown (Awakened)", "", {
        ddbDefinition: { description: "", properties: [], grantedModifiers: [{ type: "damage", subType: "fire", restriction: "", dice: { diceCount: 2, diceValue: 6 } }] },
      });
      expect(parts(mace)).toEqual([]);
      const [ablaze, light] = mace.effects;
      expect(ablaze).toMatchObject({ type: "enchant", activityMatch: "Ignite" });
      expect(ablaze.changes.map((c: any) => c.value)).toEqual(["2d6[fire]", "Extinguish"]);
      expect(ablaze.data.flags.ddbimporter.effectRiders).toEqual([light.data._id]);
      expect(light.options.transfer).toBe(true);
      expect(light.tokenChanges.slice(0, 2).map((c: any) => c.value)).toEqual(["40", "80"]);
      // the unsuffixed record carries the exalted 3d6
      expect(record(ItemEnrichers.MaceOfTheBlackCrown, "Mace of the Black Crown").effects[0].changes[0].value).toBe("3d6[fire]");
      const scimitar = record(ItemEnrichers.WitchlightScimitar, "Witchlight Scimitar");
      expect(scimitar.effects[0].changes.map((c: any) => c.value)).toEqual(["2d6[radiant]", "Douse Witchlight"]);
    });

    it("splits crits against some creatures into their own activities instead of Restriction attacks", () => {
      const dagger = record(ItemEnrichers.PurgingDagger, "Purging Dagger");
      expect(names(dagger)).toEqual(["Extra Damage vs Undead", "Crit vs Undead", "Lodged Blade", "Remove Lodged Dagger"]);
      expect(extra(dagger, "Lodged Blade").build.damageParts[0]).toMatchObject({ number: 3, denomination: 4, types: ["radiant"] });
      expect(dagger.effects[0]).toMatchObject({ activityMatch: "Crit vs Undead", options: { expiry: null } });
      const scythe = record(ItemEnrichers.SoulSearingScythe, "Soul-Searing Scythe");
      expect(parts(scythe)).toEqual([]);
      expect(names(scythe)).toEqual(["Ignite", "Crit vs Living Creatures"]);
      expect(extra(scythe, "Crit vs Living Creatures").build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "17" } });
      expect(scythe.effects[0].changes.map((c: any) => c.value)).toEqual(["3d4[fire]", "Extinguish"]);
      expect(scythe.effects.find((e: any) => e.activityMatch === "Crit vs Living Creatures")).toMatchObject({ statuses: ["Stunned"] });
      const sword = record(ItemEnrichers.KinestheticProjection, "Kinesthetic Projection");
      expect(parts(sword)[0]).toMatchObject({ number: 1, denomination: 6, types: ["psychic"] });
      expect(names(sword)).toEqual(["Curse: Violent Nightmares", "Visceral Reach", "Visceral Pull", "Curse: Violent Nightmares (Long Rest)"]);
      expect(extra(sword, "Curse: Violent Nightmares").build.targetOverride.affects.type).toBe("self");
      expect(extra(sword, "Visceral Reach").overrides.additionalConsumptionTargets[0]).toMatchObject({ type: "hitDice", value: "2" });
      expect(sword.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
        ["system.range.reach", "15"],
        ["activities[enchant].name", "End Visceral Reach"],
        ["activities[enchant].consumption.targets", "[]"],
      ]);
    });

    it("empowers the Bloodthirster by profile and gives the Dream Shepherd its sheep save", () => {
      const sword = record(ItemEnrichers.BloodthirsterScimitar, "Bloodthirster Scimitar");
      expect(parts(sword)).toEqual([]);
      const profiles = sword.effects.filter((e: any) => e.type === "enchant");
      expect(profiles.map((e: any) => e.name)).toEqual(["Bloodthirster: Empowered +1", "Bloodthirster: Empowered +2", "Bloodthirster: Empowered +3"]);
      expect(profiles[2].changes.map((c: any) => c.value)).toEqual(["3", "3", "1d6[necrotic]", "Change or End Empowerment"]);
      const shepherd = record(ItemEnrichers.StaffOfTheDreamShepherd, "Staff of the Dream Shepherd");
      expect(parts(shepherd)).toEqual([]);
      const sheep = extra(shepherd, "Spectral Sheep");
      expect(sheep.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { calculation: "spellcasting" } });
      expect(sheep.build.targetOverride.template).toMatchObject({ type: "line", size: "20", width: "10" });
      expect(shepherd.effects[0]).toMatchObject({ statuses: ["Unconscious"], options: { durationSeconds: 60 } });
      expect(names(record(ItemEnrichers.LightningKhopesh, "Lightning Khopesh"))).toEqual(["Stray Sparks"]);
      expect(record(ItemEnrichers.WitchlightVane, "Witchlight Vane").activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, types: ["radiant"] });
    });
  });

  it("stops the stray primary on a parent record that does not parse as a weapon", () => {
    expect(record(ItemEnrichers.Moonblade, "Moonblade", "", { parsingType: "wondrous" }).stopDefaultActivity).toBe(true);
    expect(record(ItemEnrichers.Moonblade, "Moonblade Longsword").stopDefaultActivity).toBe(false);
  });
});

// magic-bonus wave: wondrous items, potions and rings whose DDB "magic" bonus the parser has
// nowhere to put, so each enricher has to carry it (an item without enricher effects logs an error)
describe("magic bonus items", () => {
  const rules = (effect: any) => effect.changes.map((c: any) => [c.key, c.value]);

  it("Hero's Blade enchants a weapon with +3 for a minute", () => {
    const e = build(ItemEnrichers.HerosBlade);
    expect(e.type).toBe("enchant");
    expect(e.activity.data.duration).toEqual({ value: "1", units: "minute" });
    expect(e.effects[0]).toMatchObject({ type: "enchant", magicalBonus: { bonus: "3" } });
  });

  it("Poundwise Porter's Drink applies a non-transfer +3 unarmed effect for a minute", () => {
    const e = build(ItemEnrichers.PoundwisePorter);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Drink", targetType: "self", addItemConsume: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ activityMatch: "Drink", options: { transfer: false, durationSeconds: 60 } });
    expect(effect.changes).toHaveLength(2);
    for (const change of effect.changes) expect(change.value).toBe("3");
  });

  it("Battlechef's Splendid Saucepan is the SRD mace with thunder damage and a helmet AC toggle", () => {
    const e = build(ItemEnrichers.BattlechefsSplendidSaucepan);
    expect(e.documentStub).toMatchObject({ documentType: "weapon", systemType: { baseItem: "mace" } });
    expect(e.addAutoAdditionalActivities).toBe(false);
    expect(e.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["thunder"] });
    expect(e.effects[0]).toMatchObject({ name: "Worn as a Helmet", options: { transfer: true, disabled: true } });
    expect(rules(e.effects[0])).toEqual([["system.attributes.ac.bonus", "1"]]);
  });

  it("Crimson Fulcrum Lens and Ring of Eldritch Ire carry their bonus as item effects", () => {
    expect(build(ItemEnrichers.CrimsonFulcrumLens).effects[0].options).toMatchObject({ transfer: true });
    const ring = build(ItemEnrichers.RingOfEldritchIre).effects[0];
    expect(ring.options).toMatchObject({ transfer: true, disabled: true });
    expect(ring.changes).toHaveLength(2);
  });

  it("The Thorn of Kren keeps the parsed saves beside its Bite", () => {
    const e = build(ItemEnrichers.TheThornOfKren);
    expect(e.keepParsedActivities).toBe(true);
    expect(e.additionalActivities[0].init).toEqual({ name: "Bite", type: "attack" });
    expect(e.additionalActivities[0].overrides.data.attack.type).toEqual({ value: "melee", classification: "unarmed" });
    expect(e.effects[0].options).toMatchObject({ transfer: true });
  });

  it("Galvanized Claw transforms the Unarmed Strike into a +1 1d8 slashing finesse claw", () => {
    const e = build(ItemEnrichers.GalvanizedClaw);
    const [transform] = e.additionalActivities;
    expect(transform.init.type).toBe("enchant");
    expect(transform.overrides.data.restrictions).toMatchObject({ type: "weapon", categories: ["natural"] });
    const [enchant] = e.effects;
    expect(enchant).toMatchObject({ type: "enchant", activityMatch: transform.init.name, magicalBonus: { bonus: "1" } });
    expect(rules(enchant)).toEqual(expect.arrayContaining([
      ["system.damage.base.denomination", "8"],
      ["system.damage.base.types", "slashing"],
      ["system.properties", "fin"],
    ]));
    // the extra lightning is a roll-time rule on the enchantment, gated on temporary hit points
    const lightning = enchant.changes.find((c: any) => c.type === "dnd5e.bonus");
    expect(lightning).toMatchObject({ key: "damage", value: "1d8[lightning]" });
    expect(JSON.parse(lightning.conditions)).toEqual({ k: "attributes.hp.temp", o: "gt", v: 0 });
  });

  it("imports DDB's Galvanized Claw state copies as weapons, named Galvanized Claw on a character", () => {
    const base = build(ItemEnrichers.GalvanizedClaw, { name: "Galvanized Claw" });
    expect(base.documentStub).toBeNull();
    expect(base.override).toBeNull();

    for (const name of ["Galvanized Claw (Transformed)", "Galvanized Claw (Untransformed)"]) {
      const copy = build(ItemEnrichers.GalvanizedClaw, { name });
      expect(copy.documentStub).toMatchObject({ documentType: "weapon", parsingType: "wondrous", systemType: { value: "simpleM" } });
      expect(copy.override.data.name).toBe("Galvanized Claw");
    }
  });

  it("only the Transformed copy enchants the Unarmed Strike on a character import", () => {
    const transformed = build(ItemEnrichers.GalvanizedClaw, { name: "Galvanized Claw (Transformed)" });
    const transfer = transformed.override.data.flags.ddbimporter.transferEnchantment;
    expect(transfer).toMatchObject({
      activityId: transformed.additionalActivities[0].overrides.id,
      effectId: transformed.effects[0].data._id,
    });
    // a natural weapon target: the claw itself is a simple weapon, so it never enchants itself
    expect(transfer.targetItemMatches).toEqual([
      { field: "type", value: "weapon" },
      { field: "system.type.value", value: "natural" },
    ]);

    const untransformed = build(ItemEnrichers.GalvanizedClaw, { name: "Galvanized Claw (Untransformed)" });
    expect(untransformed.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    // munched copies keep DDB's names (the compendium would merge two same-named weapons) and no flag
    const munched = build(ItemEnrichers.GalvanizedClaw, { name: "Galvanized Claw (Transformed)", ddbParser: { isMuncher: true } });
    expect(munched.override.data.name).toBeUndefined();
    expect(munched.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    expect(munched.documentStub).toMatchObject({ documentType: "weapon" });
    // DDB types the copies as ammunition; the base item must not survive the weapon retype
    expect(munched.override.data.system.type).toEqual({ value: "simpleM", baseItem: "" });
    expect(transformed.override.data.system.type.baseItem).toBe("");
  });
});

// DDB ships each hoopak twice (melee and "(Ranged)"); both import as the melee weapon with a Sling
describe("Hoopak", () => {
  const magic = (value: number) => ({ ddbDefinition: { grantedModifiers: [{ type: "bonus", subType: "magic", value }] } });

  it("adds a Sling ranged attack carrying the DDB magic bonus in its damage", () => {
    const sling = (options: Record<string, any>) => build(ItemEnrichers.Hoopak, { name: "Hoopak", ...options }).additionalActivities[0];
    const plain = sling({});
    expect(plain.init).toEqual({ name: "Sling", type: "attack" });
    expect(plain.overrides.data.range).toEqual({ override: true, value: "40", units: "ft" });
    expect(plain.overrides.data.attack.type).toEqual({ value: "ranged", classification: "weapon" });
    expect(plain.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"] });
    expect(sling({ name: "Forcebreaker Hoopak", ddbParser: magic(2) }).overrides.data.damage.parts[0].bonus).toBe("@mod + 2");
  });

  it("leaves the melee copy's own weapon alone", () => {
    const e = build(ItemEnrichers.Hoopak, { name: "Hoopak of Throne's Command", ddbParser: magic(1) });
    expect(e.override).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.keepParsedActivities).toBe(true);
  });

  it("reshapes the (Ranged) copy into the melee hoopak, renamed only on a character import", () => {
    const data = { system: { properties: ["amm", "fin", "spc", "two", "mgc"] } };
    const character = build(ItemEnrichers.Hoopak, { name: "Forcebreaker Hoopak (Ranged)", ddbParser: { data } });
    expect(character.activity.data.attack.type).toEqual({ value: "melee", classification: "weapon" });
    expect(character.override.data).toMatchObject({
      name: "Forcebreaker Hoopak",
      system: {
        type: { value: "martialM", baseItem: "hoopak" },
        damage: { base: { number: 1, denomination: 6, types: ["piercing"] } },
        range: { value: 5, long: null },
        ammunition: { type: "" },
        properties: ["fin", "spc", "two", "mgc"],
      },
    });
    const munched = build(ItemEnrichers.Hoopak, { name: "Hoopak (Ranged)", ddbParser: { data, isMuncher: true } });
    expect(munched.override.data.name).toBeUndefined();
    expect(munched.override.data.system.type.value).toBe("martialM");
  });
});

// trick weapons (item/_TrickWeapon.ts): every DDB copy is one weapon with a Transform self-enchant
describe("trick weapons", () => {
  const changes = (effect: any) => Object.fromEntries(effect.changes.map((c: any) => [c.key, c.value]));

  it("imports every copy as the Untransformed weapon, named and pre-transformed only on a character", () => {
    const base = build(ItemEnrichers.DreamExecutioner, { name: "Dream Executioner" });
    expect(base.documentStub).toMatchObject({ documentType: "weapon", parsingType: "weapon", systemType: { value: "martialM", baseItem: "" } });
    expect(base.override.data).toMatchObject({
      name: "Dream Executioner",
      system: {
        damage: { base: { number: 1, denomination: 10, types: ["slashing"] } },
        properties: ["fin", "rch", "two", "mgc"],
        mastery: "cleave",
        range: { value: 10 },
        magicalBonus: 1,
      },
    });
    expect(base.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();

    const maul = build(ItemEnrichers.DreamExecutioner, { name: "Dream Executioner (Maul)" });
    expect(maul.override.data.flags.ddbimporter.transferEnchantment).toEqual({
      targetItemId: "self",
      effectId: maul.effects[0].data._id,
      activityId: "ddbItemTransform",
    });

    const munched = build(ItemEnrichers.DreamExecutioner, { name: "Dream Executioner (Maul)", ddbParser: { isMuncher: true } });
    expect(munched.override.data.name).toBeUndefined();
    expect(munched.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    // a munched copy keeps DDB's suffixed name, so the form takes the weapon's name, not "{} (Maul)"
    expect(munched.effects[0].changes.find((c: any) => c.key === "name").value).toBe("Dream Executioner (Maul)");
    expect(maul.effects[0].changes.find((c: any) => c.key === "name").value).toBe("{} (Maul)");
  });

  it("switches to the Transformed form with a self-enchant that renames itself to revert", () => {
    const e = build(ItemEnrichers.Revelations, { name: "Revelations" });
    const transform = e.additionalActivities[0];
    expect(transform.init).toMatchObject({ name: "Transform", type: "enchant" });
    expect(transform.overrides).toMatchObject({ activationType: "bonus", data: { enchant: { self: true } } });
    const enchant = e.effects[0];
    expect(enchant).toMatchObject({ type: "enchant", activityMatch: "Transform" });
    expect(changes(enchant)).toMatchObject({
      "name": "{} (Whip)",
      "system.type.baseItem": "whip",
      "system.damage.base.denomination": "6",
      "system.mastery": "slow",
      "activities[enchant].name": "Revert to Cleaver",
    });
    // properties change one by one (Cleaver hvy/ver to Whip rch/ver); mgc is never touched
    const props = enchant.changes.filter((c: any) => c.key === "system.properties").map((c: any) => c.value);
    expect(props).toEqual(["rch", "-hvy"]);
    expect(JSON.parse(changes(enchant)["system.damage.versatile"])).toMatchObject({ number: 1, denomination: 8 });
  });

  it("adds form-only hit damage as a rule limited to the weapon's attacks", () => {
    const rule = build(ItemEnrichers.OrphansCradle, { name: "Orphan's Cradle" }).effects[0].changes
      .find((c: any) => c.type === "dnd5e.bonus");
    expect(rule).toMatchObject({ key: "damage", value: "2d6[fire]" });
    expect(JSON.parse(rule.conditions)).toEqual({ k: "activity.type", o: "exact", v: "attack" });
  });

  it("switches the attack type when the forms differ (Unstable Crumbler's Cannon to Maul)", () => {
    const e = build(ItemEnrichers.UnstableCrumbler, { name: "Unstable Crumbler (Cannon)" });
    expect(e.activity.data.attack.type.value).toBe("ranged");
    expect(changes(e.effects[0])["activities[attack].attack.type.value"]).toBe("melee");
    expect(e.effects[0].changes.filter((c: any) => c.key === "system.properties").map((c: any) => c.value))
      .toEqual(["hvy", "-amm"]);
  });

  it("gives Ravenous Gazer's Transformed bonuses as a rider of the enchantment", () => {
    const e = build(ItemEnrichers.RavenousGazer, { name: "Ravenous Gazer" });
    const rider = e.effects.find((x: any) => x.name === "Ravenous Gazer: Transformed Bonuses");
    expect(rider.options.transfer).toBe(true);
    expect(e.effects[0].data.flags.ddbimporter.effectRiders).toEqual([rider.data._id]);
    expect(e.override.data.system.proficient).toBe(1);
  });

  it("gives the Meat Hookshot a Blunderbuss attack and a Transformed-only Hookshot", () => {
    const e = build(ItemEnrichers.MeatHookshot, { name: "Meat Hookshot (Blunderbuss)" });
    expect(e.override.data).toMatchObject({
      name: "Meat Hookshot",
      system: { type: { value: "simpleM", baseItem: "sickle" }, properties: ["lgt", "fin"], mastery: "nick" },
    });
    expect(e.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    const names = e.additionalActivities.map((a: any) => a.init.name);
    expect(names).toEqual(["Transform", "Blunderbuss", "Hookshot", "Hookshot: Pull"]);
    const blunderbuss = e.additionalActivities[1];
    expect(blunderbuss.overrides).toMatchObject({ noConsumeTargets: true, data: { range: { value: "20" }, attack: { type: { value: "ranged" } } } });
    // the hookshot and its pull save only exist while Transformed
    const riders = e.effects[0].data.flags.ddbimporter.activityRiders;
    expect(riders).toEqual([e.additionalActivities[2].init.id, e.additionalActivities[3].init.id]);
    expect(changes(e.effects[0])).toMatchObject({ "system.type.baseItem": "battleaxe", "system.damage.base.denomination": "10" });
    expect(e.effects[0].changes.filter((c: any) => c.key === "system.properties").map((c: any) => c.value))
      .toEqual(["two", "-lgt", "-fin"]);

    const battleaxe = build(ItemEnrichers.MeatHookshot, { name: "Meat Hookshot (Battleaxe)" });
    expect(battleaxe.override.data.flags.ddbimporter.transferEnchantment.effectId).toBe(battleaxe.effects[0].data._id);
  });

  it.each([
    ["RavenousGazer", "Ravenous Gazer", ["Feed the Gazer"]],
    ["DreamExecutioner", "Dream Executioner", ["Soul Explosion"]],
    ["Revelations", "Revelations", ["Crush"]],
    ["ShardOfMoonlight", "Shard of Moonlight", ["Revealing Glow", "Transient Moonlight", "Lunar Explosion"]],
    ["OrphansCradle", "Orphan's Cradle", ["Fanned Flames", "Withering Flames"]],
  ])("hides %s's Transformed-only activities until it transforms", (key, name, transformedOnly) => {
    const e = build((ItemEnrichers as Record<string, any>)[key], { name });
    const ids = transformedOnly.map((n) => e.additionalActivities.find((a: any) => a.init.name === n)?.init.id);
    expect(ids.every(Boolean)).toBe(true);
    expect(e.effects[0].data.flags.ddbimporter.activityRiders).toEqual(ids);
  });

  it.each([
    ["StaffOfTheAdder", "Staff of the Adder", "Awaken Snake Head", ["Attack with Snake"]],
    ["SpellSlingersPuppet", "Spell Slinger's Puppet", "Levitate Doll", ["Move Doll"]],
  ])("%s hides its follow-ups until it is activated", (key, name, activation, followUps) => {
    const e = build((ItemEnrichers as Record<string, any>)[key], { name });
    const activities = [e.activity, ...e.additionalActivities];
    const ids = followUps.map((n) => {
      const activity = e.additionalActivities.find((a: any) => a.init?.name === n);
      return activity?.init?.id ?? activity?.overrides?.id;
    });
    expect(ids.every(Boolean)).toBe(true);
    const profile = e.effects.find((f: any) => f.type === "enchant" && f.activityMatch === activation);
    expect(profile.options.transfer).toBe(false);
    expect(profile.data.flags.ddbimporter.activityRiders).toEqual(ids);
    expect(activities.filter((a: any) => (a?.init?.type ?? e.type) === "enchant")).toHaveLength(1);
  });

  it("swaps Dawn and Dusk's Radiant for Necrotic in its Sickle form", () => {
    const e = build(ItemEnrichers.DawnAndDusk, { name: "Dawn and Dusk" });
    expect(e.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 4, types: ["radiant"] });
    expect(changes(e.effects[0])["system.damage.parts"]).toBe(`[["1d6", "necrotic"]]`);
    expect(e.additionalActivities[0].overrides.activationType).toBe("special");
  });
});

// Precipit, the Formless: one State Change self-enchant whose profiles carry each state's riders
describe("PrecipitTheFormless", () => {
  const Enricher = ItemEnrichers.PrecipitTheFormless;
  const byName = (list: any[], name: string) => list.find((x: any) => (x.init?.name ?? x.name) === name);

  it("offers one profile per state, each with its own effect and activity riders", () => {
    const e = build(Enricher, { name: "Precipit, the Formless" });
    const profiles = e.effects.filter((x: any) => x.type === "enchant");
    expect(profiles.map((p: any) => p.name)).toEqual([
      "Precipit, the Formless: Gas", "Precipit, the Formless: Liquid", "Precipit, the Formless: Solid",
    ]);
    expect(profiles.every((p: any) => p.activityMatch === "State Change")).toBe(true);
    // a state's activity name says that choosing it again ends it
    expect(profiles[0].changes).toContainEqual(expect.objectContaining({ key: "activities[enchant].name", value: "Change or End Gas State" }));

    const solid = profiles[2].data.flags.ddbimporter;
    const solidEffect = e.effects.find((x: any) => x.data?._id === solid.effectRiders[0]);
    expect(solidEffect.name).toBe("Precipit, the Formless: Solid State");
    expect(solidEffect.options.transfer).toBe(true);
    expect(solidEffect.changes.find((c: any) => c.key === "system.attributes.ac.bonus").value).toBe("3");

    const riderNames = solid.activityRiders.map((id: string) => e.additionalActivities.find((a: any) => a.init.id === id).init.name);
    expect(riderNames).toEqual(["Cone of Cold", "Ice Storm", "Ray of Frost", "Wall of Ice", "Deep Freeze", "Ray of Frost (Level 5)", "Frozen Shell"]);
    // the level 5 ray is an attack for 1 charge: dnd5e scales a cantrip cast by character level only
    const ray = e.additionalActivities.find((a: any) => a.init.name === "Ray of Frost (Level 5)");
    expect(ray.init.type).toBe("attack");
    expect(ray.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(ray.overrides.data.attack).toMatchObject({ bonus: "10", flat: true });
    expect(ray.overrides.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 8, types: ["cold"] });
    expect(e.effects.find((x: any) => x.activityMatch === "Ray of Frost (Level 5)").changes[0].value).toBe("-10");

    // every activity id is distinct, so no rider replaces another
    const ids = e.additionalActivities.map((a: any) => a.init.id);
    expect(new Set(ids).size).toBe(ids.length);
    // the State Change and its Reaction form are never riders
    const allRiders = profiles.flatMap((p: any) => p.data.flags.ddbimporter.activityRiders);
    expect(allRiders).not.toContain(e.additionalActivities[0].init.id);
    expect(allRiders).not.toContain(e.additionalActivities[1].init.id);
  });

  it("casts each state's spells for their charges at the printed DC", () => {
    const e = build(Enricher, { name: "Precipit, the Formless" });
    const cloudkill = byName(e.additionalActivities, "Cloudkill");
    expect(cloudkill.init.type).toBe("cast");
    expect(cloudkill.overrides).toMatchObject({ addSpellUuid: "Cloudkill", addItemConsume: true, itemConsumeValue: "5" });
    expect(cloudkill.build.spellOverride.challenge).toMatchObject({ save: "18", override: true });
    expect(byName(e.additionalActivities, "Ray of Frost").build.spellOverride.challenge).toMatchObject({ save: "18", attack: "10" });
    expect(byName(e.additionalActivities, "Ray of Frost").overrides).toMatchObject({ addItemConsume: false, noConsumeTargets: true });
    const reaction = byName(e.additionalActivities, "State Change (Reaction)");
    expect(reaction.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { activity: { id: e.additionalActivities[0].init.id } } });
  });

  it("imports a state copy already in its state on a character only", () => {
    const gas = build(Enricher, { name: "Precipit, the Formless (Gas)" });
    expect(gas.override.data.name).toBe("Precipit, the Formless");
    const gasProfile = gas.effects.find((x: any) => x.name === "Precipit, the Formless: Gas");
    expect(gas.override.data.flags.ddbimporter.transferEnchantment).toEqual({
      targetItemId: "self",
      effectId: gasProfile.data._id,
      activityId: gas.additionalActivities[0].init.id,
    });
    expect(build(Enricher, { name: "Precipit, the Formless" }).override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    const munched = build(Enricher, { name: "Precipit, the Formless (Gas)", ddbParser: { isMuncher: true } });
    expect(munched.override.data.name).toBeUndefined();
    expect(munched.override.data.flags.ddbimporter.transferEnchantment).toBeUndefined();
    const munchedSolid = munched.effects.find((x: any) => x.name === "Precipit, the Formless: Solid");
    expect(munchedSolid.changes[0]).toMatchObject({ key: "name", value: "Precipit, the Formless (Solid)" });
  });
});

// The wands' hand-built activities copy spells the item also casts. cleanup() runs after the item
// spells became cast activities and drops the copy only when the cast is really there.
describe("hand-built activities copied by an item cast", () => {
  const withActivities = (activities: Record<string, any>) => ({ system: { activities } });

  it("drops Wand of Fireballs' save once the Fireball cast exists, and keeps it without one", async () => {
    const data = withActivities({
      saveWandOfFire: { type: "save" },
      castFireWand: { type: "cast", name: "Fireball (Wand of Fireballs)" },
    });
    await build(ItemEnrichers.WandOfFireballs, { data }).cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["castFireWand"]);

    const noCast = withActivities({ saveWandOfFire: { type: "save" } });
    await build(ItemEnrichers.WandOfFireballs, { data: noCast }).cleanup();
    expect(Object.keys(noCast.system.activities)).toEqual(["saveWandOfFire"]);
  });

  it("matches the 2014 cast name with its (Legacy) suffix", async () => {
    const data = withActivities({
      damageWandMagic: { type: "damage" },
      castMagicMiss: { type: "cast", name: "Magic Missile (Wand of Magic Missiles) (Legacy)" },
    });
    await build(ItemEnrichers.WandOfMagicMissiles, { data, is2014: true }).cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["castMagicMiss"]);
  });

  it("keeps the 2014 Cone of Fear, which no cast replaces, and drops both copies in 2024", async () => {
    const legacy = withActivities({
      command: { type: "save", name: "Command" },
      cone: { type: "save", name: "Cone of Fear" },
      castCommand: { type: "cast", name: "Command (Wand of Fear) (Legacy)" },
    });
    await build(ItemEnrichers.WandOfFear, { data: legacy, is2014: true }).cleanup();
    expect(Object.keys(legacy.system.activities)).toEqual(["cone", "castCommand"]);

    const modern = withActivities({
      command: { type: "save", name: "Command" },
      cone: { type: "save", name: "Cone of Fear" },
      castCommand: { type: "cast", name: "Command (Wand of Fear)" },
      castFear: { type: "cast", name: "Fear (Wand of Fear)" },
    });
    await build(ItemEnrichers.WandOfFear, { data: modern }).cleanup();
    expect(Object.keys(modern.system.activities)).toEqual(["castCommand", "castFear"]);
  });
});

describe("BrambleheartQuiver", () => {
  const quiver = () => build(ItemEnrichers.BrambleheartQuiver, {
    name: "Brambleheart Quiver",
    ddbParser: { originalName: "Brambleheart Quiver", ddbDefinition: { description: "", properties: [] }, ddbItem: { chargesUsed: 0 }, data: { system: { uses: {} } } },
  });

  it("imports as a plain wondrous item, not a container", async () => {
    const { EQUIPMENT } = await import("../../../src/config/dictionary/items/equipment");
    expect(EQUIPMENT.NON_CONTAINERS).toContain("Brambleheart Quiver");
  });

  it("tracks the grown arrows as uses and enchants a picked arrow with +2", () => {
    const enricher = quiver();
    expect(enricher.override.uses.max).toBe("4");
    expect(enricher.override.uses.recovery[0].formula).toBe("1d3 + 1");
    const pick = enricher.additionalActivities[0];
    expect(pick.overrides.data.restrictions).toMatchObject({ type: "consumable", categories: ["ammo"] });
    expect(pick.overrides.itemConsumeValue).toBe("1");
    expect(enricher.effects[0]).toMatchObject({ type: "enchant", activityMatch: "Pick a Magic Arrow", magicalBonus: { bonus: "2" } });
  });

  it("grows a Spike Growth field from the command word until the start of your next turn", () => {
    const activities = quiver().additionalActivities;
    expect(activities.map((a: any) => a.init.name)).toEqual(["Pick a Magic Arrow", "Thorn Command", "Thorn Field", "Thorn Field: Movement Damage"]);
    const field = activities[2];
    expect(field.build.targetOverride.template).toMatchObject({ type: "radius", size: "20" });
    expect(field.build.durationOverride).toMatchObject({ units: "round", value: "1" });
    expect(field.overrides.data.behaviors).toHaveLength(2);
  });
});

describe("_ManaPotion", () => {
  const slotTarget = (a: any) => a.build.consumptionOverride.targets.find((t: any) => t.type === "spellSlots");
  const usesTarget = (a: any) => a.build.consumptionOverride.targets.find((t: any) => t.type === "itemUses");

  it("Rejuvenation heals, restores the slot and spends the potion in one activity per level", () => {
    const e = build(ItemEnrichers.PotionOfRejuvenationGreater);
    expect(e.type).toBe("heal");
    expect(e.activity.name).toBe("Drink");
    const extras = e.additionalActivities;
    expect(extras.map((a: any) => a.init.name)).toEqual([1, 2, 3].map((l) => `Drink, Regain Level ${l} Slot`));
    extras.forEach((a: any, i: number) => {
      expect(a.init.type).toBe("heal");
      expect(a.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "6d4 + 6" } });
      expect(usesTarget(a)).toMatchObject({ value: "1" });
      expect(slotTarget(a)).toMatchObject({ target: `${i + 1}`, value: "-1" });
    });
  });

  it("Mana restores the slot and spends the potion without healing", () => {
    const e = build(ItemEnrichers.PotionOfMana);
    expect(e.activity).toBeNull();
    const [only] = e.additionalActivities;
    expect(only.init).toMatchObject({ name: "Regain Level 1 Slot", type: "utility" });
    expect(only.build.generateHealing).toBeUndefined();
    expect(usesTarget(only)).toMatchObject({ value: "1" });
    expect(slotTarget(only)).toMatchObject({ target: "1", value: "-1" });
  });
});

describe("consumables kept for their follow-up activity", () => {
  it.each([
    ["FollowUpConsumable", "Bottled Bind"],
    ["ScrollOfProtection", "Scroll of Protection (Fiends)"],
    ["BurntOthurFumes", "Burnt Othur Fumes"],
    ["HaintHooch", "Haint Hooch"],
    ["UnarmedElementalPotion", "Salamander Sauce"],
  ])("%s spends the stack's quantity", (enricher, name) => {
    const e = build((ItemEnrichers as Record<string, any>)[enricher], { name, data: { name } });
    expect(e.override).toEqual({ spendOwnQuantity: true });
  });

  // drinking is a self-enchantment whose riders are the follow-up activity and the drinker's effect
  it.each([
    ["PotionOfFireBreath", "Potion of Fire Breath", "BREATH_ID", "End Fire Breath"],
    ["PotionOfPugilism", "Potion of Pugilism", "DAMAGE_ID", "End Pugilism"],
    ["PotionOfMaximumPower", "Potion of Maximum Power", "MACRO_ID", "End Maximum Power"],
  ])("%s drinks as a self-enchantment that reveals its follow-up", (enricher, name, riderKey, endName) => {
    const Enricher = (ItemEnrichers as Record<string, any>)[enricher];
    const e = build(Enricher, { name, data: { name } });
    expect(e.override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    expect(e.type).toBe("enchant");
    expect(e.activity).toMatchObject({ name: "Drink", addItemConsume: true, allowMagical: true, data: { enchant: { self: true } } });

    const [follow] = e.additionalActivities;
    expect(follow.init.id).toBe(Enricher[riderKey]);

    const [rider, enchantment] = e.effects;
    expect(rider.options.transfer).toBe(true);
    expect(rider.data._id).toBe(Enricher.EFFECT_ID);
    expect(enchantment).toMatchObject({ type: "enchant", activityMatch: "Drink" });
    expect(enchantment.data.flags.ddbimporter).toEqual({ activityRiders: [Enricher[riderKey]], effectRiders: [Enricher.EFFECT_ID] });
    // a second use of Drink ends the potion, so it is renamed and spends nothing
    expect(enchantment.changes.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["activities[enchant].name", endName],
      ["activities[enchant].consumption.targets", "[]"],
    ]));
  });

  it("Potion of Fire Breath brings three fresh breaths with each drink", () => {
    const [breath] = build(ItemEnrichers.PotionOfFireBreath, { name: "Potion of Fire Breath", data: { name: "Potion of Fire Breath" } }).additionalActivities;
    expect(breath.overrides.data.uses).toEqual({ max: "3", spent: 0, recovery: [] });
  });
});

describe("TrollsBloodElixir", () => {
  const Enricher = ItemEnrichers.TrollsBloodElixir;
  const named = (name: string) => build(Enricher, { name, data: { name } });

  afterEach(() => {
    modules.midiQolInstalled = true;
  });

  it("drinks as a self-enchantment whose riders are the Regenerate heal and the drinker's effect", () => {
    const e = named("Troll's Blood Elixir (Greater)");
    expect(e.override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    expect(e.type).toBe("enchant");
    expect(e.activity).toMatchObject({ name: "Drink", activationType: "bonus", allowMagical: true, data: { enchant: { self: true } } });
    const [rider, enchantment] = e.effects;
    expect(rider.data._id).toBe(Enricher.EFFECT_ID);
    expect(enchantment.data.flags.ddbimporter).toEqual({ activityRiders: [Enricher.HEAL_ID], effectRiders: [Enricher.EFFECT_ID] });
  });

  it.each([true, false])("keeps Regenerate for the first heal (Midi-QOL %s)", (midi) => {
    modules.midiQolInstalled = midi;
    const [heal] = named("Troll's Blood Elixir (Greater)").additionalActivities;
    expect(heal.init).toMatchObject({ name: "Regenerate", id: Enricher.HEAL_ID });
    expect(heal.build.noeffect).toBe(true);
    expect(heal.build.healingPart.custom.formula).toBe("4");
    // it only heals while the elixir lasts, so it is not a turnStart activation
    expect(heal.build.activationOverride.type).toBe("special");
  });

  it("heals each turn through the drinker's effect under Midi-QOL", () => {
    const [rider] = named("Troll's Blood Elixir (Supreme)").effects;
    expect(rider.options.transfer).toBe(true);
    expect(rider.midiChanges[0].key).toBe("flags.midi-qol.OverTime");
    expect(rider.midiChanges[0].value).toContain("damageRoll=8,damageType=healing");
  });

  it("leaves the catalog entry alone", () => {
    modules.midiQolInstalled = false;
    const e = named("Troll's Blood Elixirs");
    expect(e.override).toBeNull();
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

// the enchants the official modules give these items
describe("official item enchants", () => {
  const named = (Enricher: any, name: string) => build(Enricher, { name, data: { name } });
  const changeOf = (hint: any, key: string) => hint.changes.find((change: any) => change.key === key)?.value;

  it("Dagger of Venom coats the blade as a self-enchant whose rider is the Poison Save", () => {
    const Enricher = ItemEnrichers.DaggerOfVenom;
    const e = named(Enricher, "Dagger of Venom");
    expect(e.addAutoAdditionalActivities).toBe(false);
    const [coat, save] = e.additionalActivities;
    expect(coat.init).toMatchObject({ name: "Coat Blade with Poison", type: "enchant" });
    expect(coat.overrides).toMatchObject({ activationType: "bonus", addItemConsume: true, data: { enchant: { self: true } } });
    expect(save.init).toMatchObject({ name: "Poison Save", id: Enricher.SAVE_ID });
    expect(save.build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "15" } });
    const [poisoned, enchantment] = e.effects;
    expect(poisoned).toMatchObject({ activityMatch: "Poison Save", statuses: ["Poisoned"] });
    expect(enchantment.data.flags.ddbimporter.activityRiders).toEqual([Enricher.SAVE_ID]);
    expect(changeOf(enchantment, "activities[enchant].name")).toBe("Wipe Off Poison");
  });

  it("Dagger of Venom coats the blade with an Action in 2014", () => {
    const e = build(ItemEnrichers.DaggerOfVenom, { name: "Dagger of Venom", data: { name: "Dagger of Venom" }, is2014: true });
    expect(e.additionalActivities[0].overrides.activationType).toBe("action");
  });

  it("Ruby of the War Mage makes a Simple or Martial weapon a spellcasting focus", () => {
    const e = named(ItemEnrichers.RubyOfTheWarMage, "Ruby of the War Mage");
    expect(e.type).toBe("enchant");
    // ten minutes to attach, and a magical weapon is fine
    expect(e.activity).toMatchObject({ activationType: "minute", activationValue: 10 });
    expect(e.activity.data.restrictions).toMatchObject({ type: "weapon", allowMagical: true, categories: ["simpleM", "simpleR", "martialM", "martialR"] });
    // the ruby stays until removed, so the enchantment has no duration
    expect(e.activity.data.duration).toMatchObject({ units: "inst", override: true });
    const [attached] = e.effects;
    expect(changeOf(attached, "system.properties")).toBe("foc");
    expect(changeOf(attached, "name")).toBe("{} of the War Mage");
  });

  it("Prismatic Rune offers one spell enchantment per damage type for a charge", () => {
    const e = named(ItemEnrichers.PrismaticRune, "Prismatic Rune");
    expect(e.activity).toMatchObject({ name: "Prismatic Conversion", addItemConsume: true, data: { restrictions: { type: "spell" } } });
    expect(e.effects.map((effect: any) => changeOf(effect, "system.damage.types"))).toEqual(["acid", "cold", "fire", "lightning", "thunder"]);
  });

  it("Helm of Brilliance sets a held weapon alight for an extra 1d6 Fire", () => {
    const e = build(ItemEnrichers.HelmOfBrilliance);
    const flames = e.additionalActivities.find((activity: any) => activity.init.name === "Fire Opal Flames");
    expect(flames.overrides.data.restrictions.type).toBe("weapon");
    const [burst] = e.effects;
    expect(JSON.parse(changeOf(burst, "activities[attack].damage.parts"))).toEqual({ number: 1, denomination: 6, types: ["fire"] });
  });

  it("Veteran's Cane is a cane weapon that transforms into a Longsword", () => {
    const e = named(ItemEnrichers.VeteransCane, "Veteran's Cane");
    expect(e.documentStub).toEqual({ documentType: "weapon", parsingType: "weapon", systemType: { value: "improv", baseItem: "longsword" } });
    expect(e.override.data.system.damage.base).toMatchObject({ number: 1, denomination: 4, types: ["bludgeoning"] });
    const [transform] = e.additionalActivities;
    expect(transform.init).toMatchObject({ name: "Transform", type: "enchant" });
    expect(transform.overrides).toMatchObject({ activationType: "bonus", data: { enchant: { self: true } } });
    const [form] = e.effects;
    expect(form.activityMatch).toBe("Transform");
    expect(changeOf(form, "system.type.value")).toBe("martialM");
    expect(changeOf(form, "system.damage.base.denomination")).toBe("8");
    expect(changeOf(form, "activities[enchant].name")).toBe("Revert to Cane");
  });

  it("Staff of the Lost exhausts into a plain Quarterstaff with its spells hidden", () => {
    const e = named(ItemEnrichers.StaffOfTheLost, "Staff of the Lost");
    expect(e.additionalActivities[0].init.name).toBe("Exhaust Staff");
    const [exhausted] = e.effects;
    expect(changeOf(exhausted, "name")).toBe("Quarterstaff");
    expect(changeOf(exhausted, "system.properties")).toBe("-mgc");
    expect(changeOf(exhausted, "activities[cast].visibility.level.max")).toBe("0");
    expect(changeOf(exhausted, "activities[enchant].name")).toBe("Unexhaust Staff");
  });

  it("Universal Pantograph hides its Clone cast while a clone grows", () => {
    const e = named(ItemEnrichers.UniversalPantograph, "Universal Pantograph");
    expect(e.additionalActivities[0].init.name).toBe("Grow Clone");
    const [grow] = e.effects;
    expect(changeOf(grow, "activities[cast].visibility.level.max")).toBe("0");
    expect(changeOf(grow, "activities[enchant].name")).toBe("Complete Clone Growth");
  });

  it("Universal Pantograph's Clone cast names the diamond dust it consumes", async () => {
    const casts = await parsedCasts(ItemEnrichers.UniversalPantograph, ["Clone"], { name: "Universal Pantograph" });
    expect(casts.Clone.activation).toMatchObject({ type: "hour", value: 1, condition: expect.stringMatching(/100 GP/), override: true });
  });

  it("Workshop Wrecker activates as a self-enchant whose riders are the four cube saves", () => {
    const Enricher = ItemEnrichers.WorkshopWrecker;
    const e = named(Enricher, "Workshop Wrecker");
    expect(e.type).toBe("enchant");
    expect(e.activity).toMatchObject({ name: "Activate Wrecker", addItemConsume: true, data: { duration: { value: "1", units: "minute" } } });
    const saves = e.additionalActivities;
    expect(saves.map((save: any) => save.init.name)).toEqual(["Save: 15-foot Cube", "Save: 30-foot Cube", "Save: 50-foot Cube", "Save: 100-foot Cube"]);
    expect(saves.map((save: any) => save.build.saveOverride.dc.formula)).toEqual(["18", "17", "15", "14"]);
    expect(saves.every((save: any) => save.overrides.noConsumeTargets)).toBe(true);
    const [enchantment] = e.effects;
    expect(enchantment.data.flags.ddbimporter.activityRiders).toEqual(Enricher.AREAS.map((area: any) => area.id));
  });
});

describe("Basic Rules item pass (2026-11-28)", () => {
  it("DwarvenThrower makes the hammer thrown and returning, with a ranged throw per target kind", () => {
    for (const [is2014, type] of [[false, "force"], [true, "bludgeoning"]] as const) {
      const enricher = build(ItemEnrichers.DwarvenThrower, { is2014 });
      expect(enricher.addAutoAdditionalActivities).toBe(false);
      expect(enricher.activity).toMatchObject({ name: "Attack", primaryOnly: true });
      const throws = enricher.additionalActivities;
      expect(throws.map((a: any) => a.init.name)).toEqual(["Throw", "Throw vs Giant"]);
      for (const [index, number] of [[0, 1], [1, 2]]) {
        const data = throws[index].overrides.data;
        expect(data.attack.type.value).toBe("ranged");
        expect(data.damage.includeBase).toBe(true);
        expect(data.damage.parts[0]).toMatchObject({ number, denomination: 8, types: [type] });
        expect(data.range.override).toBe(false);
      }
      const doc: any = { system: { properties: ["mgc", "ver"], range: { value: 5, units: "ft" } } };
      enricher.override.func({ enricher: { data: doc } });
      expect(doc.system.properties).toEqual(expect.arrayContaining(["thr", "ret", "mgc", "ver"]));
      expect(doc.system.range).toMatchObject({ value: 20, long: 60, units: "ft" });
    }
  });

  it("StaffOfWithering replaces the parsed save with a charged Damage & Save applying Withered", () => {
    const enricher = build(ItemEnrichers.StaffOfWithering);
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    const [save] = enricher.additionalActivities;
    expect(save.init).toMatchObject({ name: "Damage & Save", type: "save" });
    expect(save.build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "15" } });
    expect(save.build.damageParts[0]).toMatchObject({ number: 2, denomination: 10, types: ["necrotic"] });
    expect(save.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", noeffect: false });
    expect(save.overrides.data.damage.onSave).toBe("full");
    const [withered] = enricher.effects;
    expect(withered).toMatchObject({ name: "Withered", activityMatch: "Damage & Save" });
    expect(withered.options).toMatchObject({ transfer: false, durationSeconds: 3600 });
    expect(withered.changes.map((c: any) => c.key)).toEqual([
      "system.abilities.str.check.roll.mode",
      "system.abilities.str.save.roll.mode",
      "system.abilities.con.check.roll.mode",
      "system.abilities.con.save.roll.mode",
    ]);
  });

  it("ScimitarOfSpeed makes its one attack an Action or Bonus Action", () => {
    const activity = build(ItemEnrichers.ScimitarOfSpeed).activity;
    expect(activity).toMatchObject({ primaryOnly: true, activationType: "special" });
    expect(activity.activationCondition).toContain("Bonus Action");
  });

  it("AnimatedShield animates for a minute with a marker effect", () => {
    const enricher = build(ItemEnrichers.AnimatedShield);
    expect(enricher.activity).toMatchObject({ name: "Animate", type: "utility", activationType: "bonus", targetType: "self" });
    expect(enricher.effects[0]).toMatchObject({ name: "Animated Shield", activityMatch: "Animate" });
    expect(enricher.effects[0].options).toMatchObject({ transfer: false, durationSeconds: 60 });
  });

  it("SpellguardShield merges the spell attack Disadvantage into the item's effect for midi and AC5e", () => {
    const [hint] = build(ItemEnrichers.SpellguardShield).effects;
    expect(hint.noCreate).toBe(true);
    expect(hint.ac5eChanges).toEqual([
      expect.objectContaining({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: "actionType.msak || actionType.rsak" }),
    ]);
    expect(hint.midiChanges.map((c: any) => c.key)).toEqual([
      "flags.midi-qol.grants.disadvantage.attack.msak",
      "flags.midi-qol.grants.disadvantage.attack.rsak",
    ]);
  });
});

describe("Basic Rules item pass, wondrous items and potions (2026-11-28)", () => {
  it("BootsOfSpeed doubles every speed (the movement multiplier) on 2024 and walking on 2014", () => {
    const keys = (is2014: boolean) => build(ItemEnrichers.BootsOfSpeed, { is2014 }).effects[0].data.system.changes.map((c: any) => c.key);
    expect(keys(true)).toEqual(["system.attributes.movement.speeds.walk"]);
    expect(keys(false)).toEqual(["system.attributes.movement.multiplier"]);
  });

  it("BootsOfTheWinterlands ignores ice and snow difficult terrain", () => {
    const [hint] = build(ItemEnrichers.BootsOfTheWinterlands).effects;
    expect(hint.options.transfer).toBe(true);
    expect(hint.changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.movement.ignoredDifficultTerrain", "ice"],
      ["system.attributes.movement.ignoredDifficultTerrain", "snow"],
    ]);
  });

  it("CloakOfTheBat moves the fly speed from the worn effect to Grip Edges", () => {
    const enricher = build(ItemEnrichers.CloakOfTheBat);
    expect(enricher.additionalActivities[0].init.name).toBe("Grip Edges");
    const [fly] = enricher.effects;
    expect(fly).toMatchObject({ name: "Fly Speed", activityMatch: "Grip Edges", statuses: ["Flying"] });
    expect(fly.options.transfer).toBe(false);
    expect(fly.changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "40" });
    const data: any = { effects: [{ transfer: true, system: { changes: [
      { key: "system.attributes.movement.speeds.fly", value: "40" },
      { key: "system.skills.ste.roll.mode", value: "1" },
    ] } }] };
    enricher.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((c: any) => c.key)).toEqual(["system.skills.ste.roll.mode"]);
  });

  it("CloakOfTheBat puts DDB's Polymorph cast on the wearer in dim light", async () => {
    const data: any = { system: { activities: {
      cast1: { type: "cast", name: "Polymorph (Cloak of the Bat)", activation: { type: "action" }, target: {} },
    } } };
    await build(ItemEnrichers.CloakOfTheBat, { data }).cleanup();
    expect(data.system.activities.cast1.activation).toMatchObject({ condition: "In an area of Dim Light or Darkness", override: true });
    expect(data.system.activities.cast1.target).toMatchObject({ override: true, affects: { type: "self" } });
  });

  it("CrystalBallOfTrueSeeing drops the permanent Truesight", () => {
    expect(build(ItemEnrichers.CrystalBallOfTrueSeeing).clearAutoEffects).toBe(true);
  });

  it("PotionOfFlying adds hover to the drink effect", () => {
    const [hint] = build(ItemEnrichers.PotionOfFlying).effects;
    expect(hint.noCreate).toBe(true);
    expect(hint.changes[0]).toMatchObject({ key: "system.attributes.movement.hover", value: "true" });
  });

  it("RingOfFreeAction ignores difficult terrain and leaves the magic-only protection as text", () => {
    const [hint] = build(ItemEnrichers.RingOfFreeAction).effects;
    expect(hint.changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.movement.ignoredDifficultTerrain", "all"],
    ]);
  });

  it("WindFan has 5 uses and a Tear Check, and leaves the Gust of Wind cast to the parsed one", () => {
    const data: any = { system: { uses: { spent: 0 } } };
    const fresh = build(ItemEnrichers.WindFan, { data, ddbParser: { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } } });
    expect(fresh.override.uses).toMatchObject({ max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(fresh.activity).toMatchObject({ name: "Tear Check", noConsumeTargets: true, data: { roll: { formula: "1d5cs>@item.uses.spent" } } });
    expect(fresh.additionalActivities).toBeNull();
  });

  it("WindFan gives DDB's own Gust of Wind cast the charge and the DC in cleanup", async () => {
    const data: any = { system: { activities: {
      cast1: { type: "cast", name: "Gust of Wind (Wind Fan)", consumption: { targets: [] }, spell: { challenge: {} } },
      other: { type: "utility", name: "Tear Check", consumption: { targets: [] } },
    } } };
    const enricher = build(ItemEnrichers.WindFan, { data });
    await enricher.cleanup();
    expect(data.system.activities.cast1.consumption.targets).toEqual([
      { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    expect(data.system.activities.cast1.spell.challenge).toMatchObject({ save: "13", override: true });
    expect(data.system.activities.other.consumption.targets).toEqual([]);
  });

  it("PotionOfHeroism and OilOfEtherealness drop DDB's item-spell casts, as their official copies have none", async () => {
    for (const Enricher of [ItemEnrichers.PotionOfHeroism, ItemEnrichers.OilOfEtherealness]) {
      const data: any = { system: { activities: {
        drink: { type: "heal", name: "Drink" },
        cast1: { type: "cast", name: "Blessing (Draught)" },
      } } };
      await build(Enricher, { data }).cleanup();
      expect(Object.keys(data.system.activities)).toEqual(["drink"]);
    }
    expect(build(ItemEnrichers.OilOfEtherealness).activity).toMatchObject({ name: "Apply Oil" });
  });
});

describe("DMG 2014 item pass (2026-11-28)", () => {
  it("PotionOfLongevity is a self Drink that rolls the years and lasts no time", () => {
    expect(build(ItemEnrichers.PotionOfLongevity).activity).toMatchObject({
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      data: { duration: { units: "inst", override: true }, roll: { formula: "1d6 + 6", name: "Determine Years" } },
    });
  });

  it("TomeOfTheStilledTongue is an instantaneous Cast Spell", () => {
    expect(build(ItemEnrichers.TomeOfTheStilledTongue).activity).toMatchObject({
      name: "Cast Spell",
      rangeSelf: true,
      data: { duration: { units: "inst", override: true } },
    });
  });

  it("SwordOfVengeance gives each weapon the DC 15 Wisdom Call to Vengeance, and the root nothing", () => {
    const [save] = build(ItemEnrichers.SwordOfVengeance, { data: { type: "weapon", system: {} } }).additionalActivities;
    expect(save.init).toMatchObject({ name: "Call to Vengeance", type: "save" });
    expect(save.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "15" } });
    expect(save.build.targetOverride.affects.type).toBe("self");
    expect(save.build.activationOverride.type).toBe("special");
    expect(build(ItemEnrichers.SwordOfVengeance, { data: { type: "consumable", system: {} } }).additionalActivities).toEqual([]);
  });

  it("SaddleOfTheCavalier gives the mount Disadvantage on attacks against it through AC5e and midi-qol", () => {
    const enricher = build(ItemEnrichers.SaddleOfTheCavalier);
    expect(enricher.activity).toMatchObject({ name: "Saddle the Mount", targetType: "creature", activationType: "special" });
    const [hint] = enricher.effects;
    expect(hint.options.transfer).toBe(false);
    expect(hint.ac5eChanges.map((c: any) => c.key)).toEqual(["flags.automated-conditions-5e.grants.attack.disadvantage"]);
    expect(hint.midiChanges.map((c: any) => c.key)).toEqual(["flags.midi-qol.grants.disadvantage.attack.all"]);
  });
});

describe("Gemini sweep of the Basic Rules item pass (2026-11-29)", () => {
  it("CrystalBall casts Scrying at will: no per-dawn use on the cast", async () => {
    const data: any = { system: { activities: {
      cast1: { type: "cast", name: "Scrying (Crystal Ball)", uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", target: "", value: "1" }] } },
      other: { type: "utility", name: "Gaze", uses: { spent: 0, max: "1", recovery: [] }, consumption: { targets: [{ type: "activityUses", target: "", value: "1" }] } },
    } } };
    await build(ItemEnrichers.CrystalBall, { data }).cleanup();
    expect(data.system.activities.cast1.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(data.system.activities.cast1.consumption.targets).toEqual([]);
    expect(data.system.activities.other.uses.max).toBe("1");
  });
});

describe("Hoard of the Dragon Queen item pass (2026-11-29)", () => {
  it("the dragon masks give Legendary Resistance, Dragon Sight and the color's property", () => {
    const red = build(ItemEnrichers.RedDragonMask);
    expect(red.stopDefaultActivity).toBe(true);
    const names = red.additionalActivities.map((a: any) => a.init.name);
    expect(names).toEqual(["Legendary Resistance", "Dragon Sight", "Dragon Fire"]);
    const [resistance, sight, fire] = red.additionalActivities;
    expect(resistance.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "day", type: "recoverAll" }] });
    // only Dragon Sight lasts its 5 minutes; the description's first duration must not reach the rest
    expect(resistance.overrides.data.duration).toMatchObject({ units: "inst", override: true });
    expect(fire.overrides.data.duration).toMatchObject({ units: "inst", override: true });
    expect(sight.overrides.data.uses.max).toBe("1");
    // applying Burning rolls nothing; the 1d6 is the effect's turn-start roll
    expect(fire.init.type).toBe("utility");
    expect(fire.build.damageParts ?? []).toEqual([]);
    const [sightEffect] = red.effects;
    expect(sightEffect).toMatchObject({ name: "Dragon Sight", activityMatch: "Dragon Sight", options: { durationSeconds: 300 } });
    expect(sightEffect.changes[0]).toMatchObject({ key: "system.attributes.senses.ranges.blindsight", value: "30" });
    const burning = red.effects.find((e: any) => e.name === "Dragon Fire: Burning");
    expect(burning).toMatchObject({ activityMatch: "Dragon Fire", options: { durationSeconds: null, expiry: null } });
    expect(burning.statuses).toBeUndefined();
    expect(burning.midiChanges[0]).toMatchObject({ key: "flags.midi-qol.OverTime" });
    expect(burning.midiChanges[0].value).not.toContain("undefined");
    expect(fire.overrides.noeffect).toBe(false);
    expect(build(ItemEnrichers.BlackDragonMask).additionalActivities).toHaveLength(2);
    const white = build(ItemEnrichers.WhiteDragonMask);
    expect(white.additionalActivities.map((a: any) => a.init.name)).toEqual(["Legendary Resistance", "Dragon Sight"]);
    const fury = white.effects.find((e: any) => e.name === "Winter's Fury");
    expect(fury.options).toMatchObject({ transfer: true, disabled: false, durationSeconds: null });
    expect(JSON.stringify(fury.changes[0].conditions)).toContain("attributes.hp.pct");
    expect(fury.changes[0]).toMatchObject({ key: "damage", value: "1d8[cold]" });
    expect(JSON.stringify(fury.changes[0].conditions)).not.toContain("statuses.bloodied");
    const blue = build(ItemEnrichers.BlueDragonMask);
    expect(blue.effects.map((e: any) => e.name)).toEqual(["Dragon Sight", "Lingering Shock"]);
  });

  it("the Mask of the Dragon Queen has five Legendary Resistances and every color's property", () => {
    const queen = build(ItemEnrichers.MaskOfTheDragonQueen);
    const [resistance] = queen.additionalActivities;
    expect(resistance.overrides.data.uses.max).toBe("5");
    expect(queen.additionalActivities.map((a: any) => a.init.name)).toEqual([
      "Legendary Resistance", "Dragon Sight", "Lingering Shock", "Dragon Fire",
    ]);
    expect(queen.effects.map((e: any) => e.name)).toEqual(["Dragon Sight", "Winter's Fury", "Dragon Fire: Burning", "Lingering Shock"]);
    // one choice among the masks' properties on the Queen, so it starts disabled there
    expect(queen.effects.find((e: any) => e.name === "Winter's Fury").options.disabled).toBe(true);
  });

  it("Dragongleam holds 10 charges of Daylight, and builds the cast only when DDB ships none", () => {
    const data: any = { system: { uses: { spent: 0 } } };
    const fresh = build(ItemEnrichers.Dragongleam, { data, ddbParser: { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } } });
    expect(fresh.override.uses).toMatchObject({ max: "10", recovery: [] });
    const [cast] = fresh.additionalActivities;
    expect(cast.overrides).toMatchObject({ addSpellUuid: "Daylight", addItemConsume: true, itemConsumeValue: "1" });
  });

  it("Wand of Winter fires Ray of Frost as fixed +5 attacks and checks its last charge", () => {
    const enricher = build(ItemEnrichers.WandOfWinter, { ddbParser: { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } } });
    const activities = enricher.additionalActivities;
    expect(activities.map((a: any) => a.init.name)).toEqual(["Ray of Frost", "Ray of Frost (5th Level)", "Last Charge Check"]);
    const [ray, ray5, check] = activities;
    expect(ray.overrides).toMatchObject({ noConsumeTargets: true, data: { attack: { bonus: "5", flat: true, type: { classification: "spell" } } } });
    expect(ray.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, types: ["cold"] });
    expect(ray5.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(ray.overrides.data.visibility).toEqual({ requireMagic: true });
    expect(ray5.build.damageParts[0]).toMatchObject({ number: 2, denomination: 8 });
    expect(check.overrides.activationCondition).toContain("on a 20");
    expect(enricher.effects.map((e: any) => e.activitiesMatch)).toEqual([["Ray of Frost", "Ray of Frost (5th Level)"]]);
  });

  it("Wand of Winter drops DDB's own Ray of Frost cast for the fixed attacks", async () => {
    const data: any = { system: { activities: {
      cast1: { type: "cast", name: "Ray of Frost (Wand of Winter)" },
      cast2: { type: "cast", name: "Sleet Storm (Wand of Winter)" },
    } } };
    await build(ItemEnrichers.WandOfWinter, { data }).cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["cast2"]);
  });

  it("Dragontooth Dagger adds a stronger attack against Cult of the Dragon enemies", () => {
    const [attack] = build(ItemEnrichers.DragontoothDagger).additionalActivities;
    expect(attack.init.name).toBe("Attack vs Cult Enemy");
    expect(attack.overrides.data.attack.bonus).toBe("1");
    expect(attack.build.damageParts.map((p: any) => p.types?.[0])).toEqual(["piercing", "acid"]);
  });

  it("Insignia of Claws gives worn +1 attack and damage rules on unarmed attacks and natural weapons", () => {
    const [hint] = build(ItemEnrichers.InsigniaOfClaws).effects;
    expect(hint.options.transfer).toBe(true);
    expect(hint.changes.map((c: any) => c.key)).toEqual(["attack", "damage"]);
    const conditions = JSON.stringify(hint.changes[0].conditions);
    expect(conditions).toContain("roll.attack.classification");
    expect(conditions).toContain("item.type.value");
  });

  it("the dragon masks keep their spent daily uses on a re-import, and Lingering Shock blocks reactions under midi and AC5e", () => {
    expect(build(ItemEnrichers.RedDragonMask).override).toMatchObject({ retainActivityUseSpent: true });
    const shock = build(ItemEnrichers.BlueDragonMask).effects.find((e: any) => e.name === "Lingering Shock");
    expect(shock.midiChanges).toHaveLength(1);
    expect(shock.ac5eChanges).toHaveLength(1);
  });

  it("Bracers of Defense give +2 AC with no armor and no shield from dnd5e 6.1", () => {
    const original = (globalThis as any).game.system;
    const spy = vi.spyOn(foundry.utils, "isNewerVersion").mockImplementation((next, current) =>
      String(next).localeCompare(String(current), undefined, { numeric: true }) > 0);
    try {
      (globalThis as any).game.system = { ...(original ?? {}), version: "6.1.0" };
      const enricher = build(ItemEnrichers.BracersOfDefense);
      expect(enricher.clearAutoEffects).toBe(true);
      const [change] = enricher.effects[0].changes;
      expect(change).toMatchObject({ key: "system.attributes.ac.bonus", value: "2" });
      expect(change.conditions).toContain("equippedArmor");
      expect(change.conditions).toContain("equippedShield");
    } finally {
      (globalThis as any).game.system = original;
      spy.mockRestore();
    }
  });
});

describe("Princes of the Apocalypse weapons of Elemental Evil (2026-11-29)", () => {
  it("each performs its node ritual once per dawn, leaving dominate monster to the item's spell", () => {
    for (const [Enricher, element, ritual] of [
      [ItemEnrichers.Drown, "Water", "Tears of Endless Anguish"],
      [ItemEnrichers.Tinderstrike, "Fire", "Dance of the All-Consuming Fire"],
      [ItemEnrichers.Windvane, "Air", "Song of the Four Winds"],
    ] as const) {
      const weapon = build(Enricher);
      const [rite] = weapon.additionalActivities;
      expect(weapon.additionalActivities.map((a: any) => a.init.name)).toEqual([ritual]);
      expect(rite.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
      expect(rite.overrides.activationCondition).toContain(`${element.toLowerCase()} node, consuming 2,000 gp`);
      expect(rite.build.activationOverride).toMatchObject({ type: "hour", value: 1 });
      expect(rite.overrides.data.duration).toMatchObject({ units: "inst", override: true });
      expect(weapon.activity.data.duration).toMatchObject({ units: "inst" });
      // the text-parsed item use goes: each power has its own
      expect(weapon.override).toMatchObject({ retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } });
    }
  });

  it("Ironfang also casts shatter for a charge and keeps DDB's charges", () => {
    const pick = build(ItemEnrichers.Ironfang);
    expect(pick.additionalActivities.map((a: any) => a.init.name)).toEqual(["Shatter", "The Rumbling"]);
    expect(pick.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(pick.additionalActivities[1].overrides.activationCondition).toContain("an earth node");
    // its charges are set even when the per-spell path cleared them
    expect(pick.override).toMatchObject({
      retainActivityUseSpent: true,
      uses: { max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] },
    });
    // after the per-spell path nulled the spent count, DDB's own count is kept
    const spentPick = build(ItemEnrichers.Ironfang, {
      data: { system: { uses: { spent: null } } },
      ddbParser: { ddbItem: { limitedUse: { maxUses: 3, numberUsed: 2 } } },
    });
    expect(spentPick.override.uses.spent).toBe(2);
  });

  it("gives dominate monster, built or shipped, its own use per dawn", async () => {
    const activities: Record<string, any> = {
      castDominate: { type: "cast", name: "Dominate Monster (Drown) (Legacy)", consumption: { targets: [] } },
      swarm: { type: "cast", name: "Dominate Monster Swarm", consumption: { targets: [] } },
      attack: { type: "attack", name: "", consumption: { targets: [] } },
    };
    const drown = build(ItemEnrichers.Drown, { data: { system: { activities } } });
    await drown.cleanup();
    expect(activities.castDominate.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(activities.castDominate.consumption.targets).toMatchObject([{ type: "activityUses", value: "1" }]);
    expect(activities.castDominate.activation).toMatchObject({ type: "action", value: 1, condition: "The target is a water elemental", override: true });
    expect(activities.castDominate.spell.challenge).toEqual({ save: "17", attack: null, override: true });
    expect(activities.attack.uses).toBeUndefined();
    expect(activities.swarm.activation).toBeUndefined();
  });

  it("on Ironfang, a built Dominate Monster gets its condition and a shipped Shatter spends a charge", async () => {
    const activities: Record<string, any> = {
      dominate: { type: "cast", name: "Dominate Monster", consumption: { targets: [] } },
      shatter: { type: "cast", name: "Shatter (Ironfang) (Legacy)", uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", target: "", value: "1" }] } },
      attack: { type: "attack", name: "", consumption: { targets: [] } },
    };
    await build(ItemEnrichers.Ironfang, { data: { system: { activities } } }).cleanup();
    expect(activities.dominate.activation).toMatchObject({ condition: "The target is an earth elemental", override: true });
    expect(activities.dominate.consumption.targets).toMatchObject([{ type: "activityUses", value: "1" }]);
    expect(activities.shatter.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(activities.shatter.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(activities.shatter.activation).toBeUndefined();
    expect(activities.attack).toEqual({ type: "attack", name: "", consumption: { targets: [] } });
  });
});

describe("Rise of Tiamat item pass (2026-11-29)", () => {
  it("Draakhorn is a special sounding carrying the crew it needs", () => {
    const horn = build(ItemEnrichers.Draakhorn);
    expect(horn.type).toBe("utility");
    expect(horn.activity).toMatchObject({ activationType: "special", activationCondition: expect.stringContaining("third creature sounds it") });
  });
});

describe("Tomb of Annihilation item pass (2026-11-29)", () => {
  it("the Amulet of the Black Skull teleports for a charge, then a save and the transformation roll", () => {
    const amulet = build(ItemEnrichers.AmuletOfTheBlackSkull);
    expect(amulet.type).toBe("teleport");
    expect(amulet.activity).toMatchObject({ name: "Teleport", activationType: "action", addItemConsume: true, rangeValue: 100, targetType: "self" });
    const [save, table] = amulet.additionalActivities;
    expect(save.init).toMatchObject({ type: "save", name: "Transformation Save" });
    expect(save.overrides.data.save).toEqual({ ability: ["con"], dc: { calculation: "", formula: "16" } });
    expect(save.overrides.activationCondition).toContain("unless you are undead");
    expect(save.overrides.data.damage).toMatchObject({ onSave: "none", parts: [] });
    expect(table.overrides).toMatchObject({ noeffect: false, data: { roll: { formula: "1d100" }, midiProperties: { chooseEffects: true } } });
    const effects = amulet.effects;
    expect(effects.every((effect: any) => effect.activityMatch === "Black Skull Transformation")).toBe(true);
    expect(effects.map((effect: any) => [effect.name, effect.options.durationSeconds])).toEqual([
      ["Symbol of Acererak", null],
      ["Black Skull: Enlarged", 3600],
      ["Black Skull: Reduced", 3600],
      ["Black Skull: Paralyzed", 60],
      ["Black Skull: Petrified", null],
    ]);
    expect(effects[3].statuses).toEqual(["Paralyzed"]);
  });

  it("Bookmark's properties are bonus actions, its casts once per dawn each", () => {
    const dagger = build(ItemEnrichers.Bookmark);
    const [light, compass, door, compulsion] = dagger.additionalActivities;
    expect(light.init.type).toBe("enchant");
    expect(light.overrides.data.enchant).toEqual({ self: true });
    expect(light.build.activationOverride).toMatchObject({ type: "bonus" });
    expect(compass.build.activationOverride).toMatchObject({ type: "bonus" });
    // each activity has its own activation override, which the builder writes the condition into
    expect(light.build.activationOverride).not.toBe(compass.build.activationOverride);
    expect(door.init).toMatchObject({ type: "cast", name: "Dimension Door" });
    expect(door.overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(compulsion.build.spellOverride.challenge).toMatchObject({ save: "15", override: true });
    expect(dagger.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "" } });
    // the enchantment toggles off on the next use; its light rides along as a wielder effect
    const [enchantment, rider] = dagger.effects;
    expect(enchantment).toMatchObject({ type: "enchant", activityMatch: "Gem Light" });
    expect(enchantment.changes).toEqual([expect.objectContaining({ value: "Darken the Gem", key: "activities[enchant].name" })]);
    expect(rider.tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "20"],
      ["token.light.dim", "40"],
    ]));
  });

  it("Bookmark's shipped casts get their use, the bonus action and compulsion's range and DC", async () => {
    const activities: Record<string, any> = {
      door: { type: "cast", name: "Dimension Door (Bookmark)", consumption: { targets: [] } },
      compulsion: { type: "cast", name: "Compulsion (Bookmark)", consumption: { targets: [] } },
      attack: { type: "attack", name: "", consumption: { targets: [] } },
    };
    await build(ItemEnrichers.Bookmark, { data: { system: { activities } } }).cleanup();
    expect(activities.door.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(activities.door.activation).toMatchObject({ type: "bonus", value: 1, override: true });
    expect(activities.door.range).toBeUndefined();
    expect(activities.compulsion.range).toEqual({ value: "90", units: "ft", special: "", override: true });
    expect(activities.compulsion.spell.challenge).toEqual({ save: "15", attack: null, override: true });
    expect(activities.compulsion.activation.condition).toContain("spiders that are beasts");
    expect(activities.attack).toEqual({ type: "attack", name: "", consumption: { targets: [] } });
  });

  it("the Ghost Lantern lights up as a bonus action toggle and stabilizes its bearer", () => {
    const lantern = build(ItemEnrichers.GhostLantern);
    expect(lantern.type).toBe("enchant");
    expect(lantern.activity).toMatchObject({ name: "Light", activationType: "bonus", noTemplate: true });
    expect(lantern.activity.data).toMatchObject({ enchant: { self: true }, restrictions: { type: "equipment" } });
    expect(lantern.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Spirit Stabilizes You"]);
    expect(lantern.additionalActivities[0].overrides.noeffect).toBe(false);
    const [lit, rider, stable] = lantern.effects;
    expect(lit).toMatchObject({ type: "enchant", activityMatch: "Light" });
    expect(lit.changes).toEqual([expect.objectContaining({ value: "Dim the Lantern", key: "activities[enchant].name" })]);
    expect(rider.tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "30"],
      ["token.light.dim", "60"],
      ["token.light.animation.type", "ghost"],
    ]));
    expect(stable).toMatchObject({ name: "Stabilized", activityMatch: "Spirit Stabilizes You", statuses: ["Stable"] });
  });

  it("the Ghost Lantern's mage hand says the lantern must be held", async () => {
    const activities: Record<string, any> = {
      cast: { type: "cast", name: "Mage Hand (Ghost Lantern) (Legacy)", consumption: { targets: [] } },
    };
    await build(ItemEnrichers.GhostLantern, { data: { system: { activities } } }).cleanup();
    expect(activities.cast.activation).toMatchObject({ type: "action", value: 1, override: true, condition: expect.stringContaining("holding the lantern") });
  });

  it("the Mask of the Beast casts animal friendship for one of its 3 charges", async () => {
    const mask = build(ItemEnrichers.MaskOfTheBeast);
    expect(mask.stopDefaultActivity).toBe(true);
    expect(mask.additionalActivities).toBeNull();
    expect(mask.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const activities: Record<string, any> = {
      cast: { type: "cast", name: "Animal Friendship (Mask of the Beast)", consumption: { targets: [] } },
    };
    await build(ItemEnrichers.MaskOfTheBeast, { data: { system: { activities } } }).cleanup();
    expect(activities.cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(activities.cast.activation).toMatchObject({ type: "action", condition: "While wearing the mask", override: true });
  });

  it("the Ring of Winter spends its charges on the cold, its spells at DC 17 and its ice", async () => {
    const ring = build(ItemEnrichers.RingOfWinter);
    expect(ring.activity).toMatchObject({ name: "Lower the Temperature", addItemConsume: true });
    expect(ring.activity.data.target.template).toMatchObject({ type: "sphere", size: "120" });
    expect(ring.activity.data.range).toMatchObject({ value: "300", units: "ft" });
    const byName = Object.fromEntries(ring.additionalActivities.map((activity: any) => [activity.init.name, activity]));
    expect(Object.keys(byName)).toEqual(["End the Cold", "Flesh to Stone", "Create Ice Object", "Create Ice Creature"]);
    expect(byName["Flesh to Stone"].overrides).toMatchObject({ itemConsumeValue: "3" });
    expect(byName["Flesh to Stone"].build.spellOverride.challenge).toMatchObject({ save: "17" });
    expect(byName["Create Ice Creature"].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "4", data: { duration: { value: "24", units: "hour" } } });
    expect(byName["Create Ice Object"].overrides.data.target).toMatchObject({ override: true, affects: { type: "space", count: "1" } });
    expect(byName["End the Cold"].overrides.data.duration).toMatchObject({ units: "inst", override: true });
    // DDB's restricted immunity modifier is dropped by the generic parse; the enricher carries it
    expect(ring.effects).toEqual([expect.objectContaining({
      name: "Ring of Winter: Cold Immunity",
      options: expect.objectContaining({ transfer: true }),
      changes: [expect.objectContaining({ key: "system.traits.di.value", value: "cold" })],
    })]);
    expect(ring.override.uses).toMatchObject({ max: "12", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const activities: Record<string, any> = {
      cone: { type: "cast", name: "Cone of Cold (Ring of Winter)", uses: { spent: 0, max: "1", recovery: [] }, consumption: { targets: [] } },
    };
    await build(ItemEnrichers.RingOfWinter, { data: { system: { activities } } }).cleanup();
    expect(activities.cone.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(activities.cone.consumption.targets).toMatchObject([{ type: "itemUses", value: "2" }]);
    expect(activities.cone.spell.challenge).toEqual({ save: "17", attack: null, override: true });
    // a cast with an attack override keeps it when the DC is set
    const withAttack: Record<string, any> = {
      hand: { type: "cast", name: "Bigby's Hand (Ring of Winter) (Legacy)", spell: { challenge: { attack: "9", save: null, override: true } }, consumption: { targets: [] } },
    };
    await build(ItemEnrichers.RingOfWinter, { data: { system: { activities: withAttack } } }).cleanup();
    expect(withAttack.hand.spell.challenge).toEqual({ save: "17", attack: "9", override: true });
  });

  it("Scorpion Armor's curse is a self save against poison on donning or doffing", () => {
    const armor = build(ItemEnrichers.ScorpionArmor);
    expect(armor.type).toBe("save");
    expect(armor.activity).toMatchObject({ name: "Curse", activationType: "special", targetType: "self", removeDamageParts: true });
    expect(armor.activity.damageParts[0]).toMatchObject({ number: 10, denomination: 10, bonus: "45", types: ["poison"] });
    expect(armor.activity.data).toMatchObject({ save: { ability: ["con"], dc: { formula: "15" } }, damage: { onSave: "half" } });
    // usable on the first donning, before attunement
    expect(armor.activity.data.visibility).toEqual({ requireMagic: false });
  });
});

describe("Xanathar's Guide to Everything item pass (2026-11-29)", () => {
  it("the beads are one Consume, used up", () => {
    for (const Enricher of [ItemEnrichers.BeadOfNourishment, ItemEnrichers.BeadOfRefreshment]) {
      const bead = build(Enricher);
      expect(bead.type).toBe("utility");
      expect(bead.activity).toMatchObject({ name: "Consume", activationType: "special", targetType: "self", data: { duration: { units: "inst" } } });
      expect(bead.override.data.system.uses.autoDestroy).toBe(true);
    }
  });

  it("the Candle of the Deep burns for the minutes spent from its 60", () => {
    const candle = build(ItemEnrichers.CandleOfTheDeep);
    expect(candle.activity).toMatchObject({
      name: "Light Candle (Minutes)",
      activationType: "action",
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: "@item.uses.max",
      // the card offers the light only to an activity that targets the user
      targetType: "self",
      data: { duration: { value: "@scaling", units: "minute" } },
    });
    expect(candle.override.uses).toMatchObject({ max: "60", autoDestroy: true });
    expect(candle.effects[0]).toMatchObject({ activityMatch: "Light Candle (Minutes)" });
    expect(candle.effects[0].tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "5"],
      ["token.light.dim", "10"],
    ]));
  });

  it("a normal candle sheds bright light 5 feet and dim light to 10 feet", () => {
    const changes = build(ItemEnrichers.Candle).effects[0].changes.map((change: any) => [change.key, change.value]);
    expect(changes).toEqual(expect.arrayContaining([["token.light.bright", "5"], ["token.light.dim", "10"]]));
  });

  it("a Moon-Touched Sword's moonlight is a toggled self enchantment with a 15/30 light rider", () => {
    const sword = build(ItemEnrichers.MoonTouchedSword);
    const [moonlight] = sword.additionalActivities;
    expect(moonlight.init).toMatchObject({ type: "enchant", name: "Moonlight" });
    expect(moonlight.overrides.data).toMatchObject({ enchant: { self: true }, restrictions: { type: "weapon" } });
    const [enchantment, rider] = sword.effects;
    expect(enchantment.changes).toEqual([expect.objectContaining({ value: "Sheathe", key: "activities[enchant].name" })]);
    expect(rider.tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "15"],
      ["token.light.dim", "30"],
    ]));
  });

  it("names the cloaks' official activities", () => {
    expect(build(ItemEnrichers.CloakOfBillowing).activity).toMatchObject({ name: "Billow", rangeSelf: true, data: { description: { chatFlavor: "The cloak billows dramatically." } } });
    expect(build(ItemEnrichers.CloakOfBillowing).activity).toMatchObject({ data: { target: { affects: { type: "object", count: "1" } } } });
    expect(build(ItemEnrichers.CloakOfManyFashions).activity).toMatchObject({ name: "Use", data: { duration: { units: "perm" } } });
  });

  it("the Clockwork Amulet forgoes the d20 for a 10, and the Mystery Key rolls its 5 percent", () => {
    expect(build(ItemEnrichers.ClockworkAmulet).activity).toMatchObject({
      name: "Forgo Roll",
      activationType: "special",
      data: { roll: { name: "d20 Result", formula: "10" } },
    });
    expect(build(ItemEnrichers.MysteryKey).activity).toMatchObject({
      name: "Roll for Chance",
      activationType: "action",
      noConsumeTargets: true,
      data: { roll: { formula: "1d100cs<6" } },
    });
  });

  it("the walloping ammunition's save is made by the creature it hits, and the staff's attack is instantaneous", () => {
    expect(build(ItemEnrichers.WallopingAmmunition).activity).toMatchObject({
      name: "Walloping Save",
      activationType: "special",
      activationCondition: "On a hit with this ammunition",
      targetType: "creature",
      rangeType: "any",
      data: { duration: { units: "inst" } },
    });
    expect(build(ItemEnrichers.StaffOfAdornment).activity.data.duration).toEqual({ value: "", units: "inst" });
    // the doll's 5 feet is a trigger distance, not an area to place
    expect(build(ItemEnrichers.TalkingDoll).activity).toEqual({ noTemplate: true });
  });
});

describe("Critical Role, MToF and WDH item pass (2026-11-29)", () => {
  const gun = (name: string, properties: { name: string; notes?: string | null }[]) => build(ItemEnrichers.ExandriaFirearm, {
    name,
    ddbParser: { ddbDefinition: { name, properties } },
  });

  it("an Exandria firearm's Reload score is its magazine and its Misfire score sets the repair DC", () => {
    const pistol = gun("Pistol (Exandria)", [{ name: "Reload", notes: "4" }, { name: "Misfire", notes: "1" }]);
    expect(pistol.override.uses).toMatchObject({ max: "4" });
    expect(pistol.activity).toMatchObject({ addItemConsume: true, primaryOnly: true, activationCondition: expect.stringContaining("d20 of 1 or lower") });
    const [reload, repair, ...rest] = pistol.additionalActivities;
    expect(reload.init.name).toBe("Reload");
    expect(reload.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-@item.uses.spent" });
    expect(repair.init).toMatchObject({ type: "check", name: "Repair Misfire" });
    expect(repair.build.checkOverride).toMatchObject({ ability: "dex", associated: ["tinker"], dc: { formula: "9" } });
    expect(rest).toEqual([]);
    // with AC5e the gun's own attacks fumble at the Misfire score
    expect(pistol.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.fumbleThreshold", value: expect.stringContaining("set=(item.hasProficiency ? 1 : 2);") });
  });

  it("the Knave's Eye Patch and Ring of Truth Telling are opt-in skill Advantage", () => {
    const [patch, patchFallback] = build(ItemEnrichers.KnavesEyePatch).effects;
    expect(patch.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.skill.advantage", value: expect.stringContaining("optin; skill.prc;") });
    expect(patchFallback).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(build(ItemEnrichers.RingOfTruthTelling).effects[0].ac5eChanges[0].value).toContain("skill.ins");
    const [robe] = build(ItemEnrichers.LordsEnsemble).effects;
    expect(robe).toMatchObject({ options: { transfer: true, disabled: true }, changes: [expect.objectContaining({ key: "system.attributes.movement.ignoredDifficultTerrain", value: "all" })] });
    const [dragon] = build(ItemEnrichers.DragonstaffOfAhghairon).effects;
    expect(dragon.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.advantage", value: expect.stringContaining("opponentActor.creatureType.includes('dragon')") });
  });

  it("the Hand Mortar's Explosive save hits everything within 5 feet of the target", () => {
    const mortar = gun("Hand Mortar (Exandria)", [{ name: "Reload", notes: "1" }, { name: "Misfire", notes: "3" }, { name: "Explosive" }]);
    const explosive = mortar.additionalActivities.find((a: any) => a.init.name === "Explosive");
    expect(explosive.overrides.data).toMatchObject({
      save: { ability: ["dex"], dc: { formula: "8 + @prof + @abilities.dex.mod" } },
      damage: { onSave: "none" },
      target: { template: { type: "radius", size: "5" } },
    });
    expect(mortar.additionalActivities.find((a: any) => a.init.name === "Repair Misfire").build.checkOverride.dc.formula).toBe("11");
  });

  it("Azuredge hurls for a charge at 60/180 and toggles its glow", () => {
    const axe = build(ItemEnrichers.Azuredge);
    const hurl = axe.additionalActivities.find((a: any) => a.init.name === "Hurl");
    const glow = axe.additionalActivities.find((a: any) => a.init.name === "Illumination");
    // dnd5e's activity range has no long range, so it is in the special text
    expect(hurl.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { range: { value: "60", special: "Long range 180 feet" }, visibility: { requireMagic: true } } });
    expect(hurl.overrides.data.range.long).toBeUndefined();
    expect(glow.init).toMatchObject({ type: "enchant", name: "Illumination" });
    expect(axe.addAutoAdditionalActivities).toBe(false);
    const flames = axe.additionalActivities.find((a: any) => a.init.name === "Blue Flames");
    expect(flames.init.type).toBe("damage");
    expect(flames.build.damageParts[0]).toMatchObject({ number: 2, denomination: 6, types: ["radiant"] });
    expect(flames.overrides).toMatchObject({ targetType: "creature", allowCritical: true });
    expect(axe.effects[1].tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "30"],
      ["token.light.dim", "60"],
    ]));
  });

  it("the Badge of the Watch gives +2 AC without a shield", () => {
    const [effect] = build(ItemEnrichers.BadgeOfTheWatch).effects;
    expect(effect.changes[0]).toMatchObject({ key: "system.attributes.ac.bonus" });
    expect(JSON.parse(effect.changes[0].conditions)).toEqual({ k: "attributes.ac.equippedShield", o: "empty", v: true });
  });

  it("the Blackstaff is a staff of power with 20 charges, its spells and its own properties, and no force on every hit", async () => {
    const ddbParser = { ddbDefinition: { description: "<p>The Blackstaff has the magical properties of a staff of power.</p>", properties: [] } };
    const staff = build(ItemEnrichers.Blackstaff, { ddbParser });
    // the staff of power's distance bands, which the Blackstaff's text only refers to
    const strike = staff.additionalActivities.find((a: any) => a.init.name === "Retributive Strike");
    expect(strike.build.activationOverride.condition).toContain("8x charges within 10 ft, 6x at 11-20 ft, 4x at 21-30 ft");
    expect(strike.build.activationOverride.condition).toContain("You take 16x charges");
    expect(staff.additionalActivities.find((a: any) => a.init.name === "Master of Enchantment").build.checkOverride.dc.formula).toBe("");
    expect(staff.override.uses).toMatchObject({ max: "20", recovery: [{ period: "dawn", formula: "2d8 + 4" }] });
    expect(staff.activity.data.damage).toEqual({ includeBase: true, parts: [] });
    const names = staff.additionalActivities.map((a: any) => a.init.name);
    expect(names).toEqual(expect.arrayContaining(["Power Strike", "Fireball", "Animate Walking Statues", "Drain Magic", "Master of Enchantment"]));
    expect(names).not.toContain("Dispel Magic");
    const fireball = staff.additionalActivities.find((a: any) => a.init.name === "Fireball");
    expect(fireball.build.spellOverride.level).toBe(5);
    expect(fireball.overrides).toMatchObject({ itemConsumeValue: "5" });
    const activities: Record<string, any> = {
      dispel: { type: "cast", name: "Dispel Magic (Blackstaff)", consumption: { targets: [] } },
    };
    await build(ItemEnrichers.Blackstaff, { ddbParser, data: { system: { activities } } }).cleanup();
    expect(activities.dispel.activation).toMatchObject({ type: "bonus", override: true });
    expect(activities.dispel.range).toMatchObject({ units: "touch", override: true });
    expect(activities.dispel.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
  });

  it("the Bracer hurls daggers, the Dragonstaff casts command for a charge and the Stone's memory save spends nothing", async () => {
    const bracer = build(ItemEnrichers.BracerOfFlyingDaggers);
    expect(bracer.activity).toMatchObject({
      name: "Hurl Dagger",
      data: { attack: { ability: "dex", type: { value: "ranged" } }, range: { value: "20", special: "Long range 60 feet" }, visibility: { requireMagic: true } },
    });
    // dnd5e reads a trinket's proficiency from its own field; a formula bonus would double an NPC's
    expect(bracer.activity.data.attack.bonus).toBeUndefined();
    expect(bracer.override.data.system.proficient).toBe(1);
    const dragonstaff = build(ItemEnrichers.DragonstaffOfAhghairon);
    expect(dragonstaff.override.uses).toMatchObject({ max: "10", recovery: [{ formula: "1d10" }] });
    expect(dragonstaff.additionalActivities.map((a: any) => a.init.name)).toEqual(["Dragonward Passage"]);
    const { Command: command } = await parsedCasts(ItemEnrichers.DragonstaffOfAhghairon, ["Command"]);
    expect(command.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    const stone = build(ItemEnrichers.StoneOfGolorr);
    expect(stone.activity).toMatchObject({ name: "Failed Memory", noConsumeTargets: true, data: { save: { ability: ["wis"], dc: { formula: "16" } } } });
    expect(stone.additionalActivities).toBeNull();
    const { "Legend Lore": lore } = await parsedCasts(ItemEnrichers.StoneOfGolorr, ["Legend Lore"]);
    expect(lore.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
  });

  it("smokepowder explodes for 1d6 or 9d6 fire, and paper birds are used up", () => {
    const powder = build(ItemEnrichers.Smokepowder);
    expect(powder.activity).toMatchObject({ name: "Explode (Packet)", data: { damage: { onSave: "half" }, target: { template: { size: "20" } } } });
    expect(powder.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 9, denomination: 6 });
    expect(powder.override.data.system.uses.autoDestroy).toBe(true);
    expect(build(ItemEnrichers.PaperBird).override.data.system.uses.autoDestroy).toBe(true);
  });
});

describe("Waterdeep: Dungeon of the Mad Mage item pass (2026-11-29)", () => {
  it("the Black Crystal Tablet's madness save spends nothing and its spells share the daily use", async () => {
    const tablet = build(ItemEnrichers.BlackCrystalTablet);
    expect(tablet.activity).toMatchObject({ name: "Far Realm Madness", noConsumeTargets: true, data: { save: { ability: ["wis"], dc: { formula: "20" } } } });
    expect(tablet.additionalActivities).toBeNull();
    const casts = await parsedCasts(ItemEnrichers.BlackCrystalTablet, ["Eyebite", "Gate"]);
    expect(Object.values(casts).map((cast: any) => cast.consumption.targets[0].value)).toEqual(["1", "1"]);
    expect(tablet.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(build(ItemEnrichers.CircletOfHumanPerfection).effects[0].changes[0]).toMatchObject({ key: "system.traits.size", value: "med" });
  });

  it("the Blast Scepter casts thunderwave at 4th level and DC 16 at will", async () => {
    const scepter = build(ItemEnrichers.BlastScepter);
    expect(scepter.stopDefaultActivity).toBe(true);
    expect(scepter.additionalActivities).toBeNull();
    const activities: Record<string, any> = { wave: { type: "cast", name: "Thunderwave (Blast Scepter)", spell: { level: null }, consumption: { targets: [] } } };
    await build(ItemEnrichers.BlastScepter, { data: { system: { activities } } }).cleanup();
    expect(activities.wave.spell).toMatchObject({ level: 4, challenge: { save: "16" } });
  });

  it("the Dodecahedron of Doom rolls its d12 and has an activity per result", () => {
    const die = build(ItemEnrichers.DodecahedronOfDoom);
    expect(die.activity).toMatchObject({ name: "Hurl", data: { roll: { formula: "1d12" }, range: { value: "60" } } });
    const byName = Object.fromEntries(die.additionalActivities.map((a: any) => [a.init.name, a]));
    expect(byName["1-2: Explosion"].overrides.data).toMatchObject({ save: { dc: { formula: "13" } }, damage: { onSave: "half" }, target: { template: { size: "20" } } });
    expect(byName["5-6: Ray of Frost"].overrides.data.attack).toMatchObject({ bonus: "5", flat: true, type: { value: "ranged", classification: "spell" } });
    expect(byName["7-8: Shocking Grasp"].overrides.data.attack.type.value).toBe("melee");
    // the die's attacks range from the die, not the thrower
    expect(byName["5-6: Ray of Frost"].build.rangeOverride).toMatchObject({ units: "spec" });
    expect(byName["9-10: Darkness"].overrides.data).toMatchObject({ duration: { value: "10", units: "minute" }, target: { template: { type: "sphere", size: "15" } } });
    expect(byName["3-4: Light"]).toBeDefined();
    expect(die.effects.map((e: any) => [e.name, e.activityMatch])).toEqual([["Ray of Frost", "5-6: Ray of Frost"], ["Shocked: No Reactions", "7-8: Shocking Grasp"]]);
    expect(byName["11-12: Temporary Hit Points"].build.healingPart).toMatchObject({ number: 1, denomination: 10, types: ["temphp"] });
  });

  it("the Shield of the Uven Rune rebukes for 3d6 necrotic and casts bane without concentration once per rest", async () => {
    const shield = build(ItemEnrichers.ShieldOfTheUvenRune);
    expect(shield.activity).toMatchObject({ name: "Deadly Rebuke", activationType: "reaction" });
    expect(shield.activity.damageParts[0]).toMatchObject({ number: 3, denomination: 6, types: ["necrotic"] });
    expect(shield.override).toMatchObject({ uses: { max: "" } });
    const activities: Record<string, any> = { bane: { type: "cast", name: "Bane (Shield of the Uven Rune)", spell: { properties: ["vocal", "somatic"] }, consumption: { targets: [] } } };
    await build(ItemEnrichers.ShieldOfTheUvenRune, { data: { system: { activities } } }).cleanup();
    expect(activities.bane.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    expect(activities.bane.duration).toMatchObject({ value: "1", units: "minute", concentration: false, override: true });
    expect(activities.bane.spell.challenge).toMatchObject({ save: "17" });
    // dnd5e 6.0 keeps a cast's concentration under a duration override, so it is ignored as a property
    expect(activities.bane.spell.properties).toEqual(["vocal", "somatic", "concentration"]);
    // a cast with no list yet keeps the default ignored components
    const bare: Record<string, any> = { bane: { type: "cast", name: "Bane", consumption: { targets: [] } } };
    await build(ItemEnrichers.ShieldOfTheUvenRune, { data: { system: { activities: bare } } }).cleanup();
    expect(bare.bane.spell.properties).toEqual(["vocal", "somatic", "material", "concentration"]);
  });

  it("Tearulai is a sword of sharpness with its charges, spells, natural 20 and light", async () => {
    const sword = build(ItemEnrichers.Tearulai);
    expect(sword.override.uses).toMatchObject({ max: "6", recovery: [{ formula: "1d4 + 2" }] });
    const names = sword.additionalActivities.map((a: any) => a.init.name);
    // the 14 slashing on a 20 is the parser's natural-twenty handling, so auto activities stay on
    expect(names).toEqual(expect.arrayContaining(["Lop Off a Limb", "Command Word Light"]));
    expect(names).not.toContain("Natural 20");
    const evil = sword.additionalActivities.find((a: any) => a.init.name === "Evil Attunement");
    expect(evil.overrides.data.visibility).toEqual({ requireMagic: false });
    expect(evil.build.damageParts[0]).toMatchObject({ custom: expect.objectContaining({ formula: "20" }), types: ["psychic"] });
    expect(sword.addAutoAdditionalActivities).not.toBe(false);
    expect(sword.additionalActivities.find((a: any) => a.init.name === "Lop Off a Limb").init.type).toBe("utility");
    const casts = await parsedCasts(ItemEnrichers.Tearulai, ["Fly", "Polymorph", "Transport via Plants"]);
    expect(Object.values(casts).map((cast: any) => cast.consumption.targets[0].value)).toEqual(["2", "3", "4"]);
    expect(sword.effects.some((e: any) => e.name === "Tearulai: Glow: Light")).toBe(true);
  });

  it("the Tangler Grenade bursts in 10 feet at up to 60, and the Propeller Helm rolls for magic loss", () => {
    expect(build(ItemEnrichers.TanglerGrenade).activity.data).toMatchObject({ range: { value: "60" }, target: { template: { type: "radius", size: "10" } } });
    const helm = build(ItemEnrichers.PropellerHelm);
    expect(helm.additionalActivities.map((a: any) => a.init.name)).toEqual(["Magic Loss"]);
    expect(build(ItemEnrichers.PotionOfWatchfulRest).activity).toMatchObject({ name: "Drink", targetType: "self", data: { duration: { value: "8", units: "hour" } } });
  });
});

describe("Wayfinder's Guide to Eberron item pass (2026-11-29)", () => {
  const named = (Enricher: any, name: string) => build(Enricher, { name, ddbParser: { originalName: name } });

  it("an imbued wood focus's +1 is an opt-in for a spell cast through it, or a disabled rule bonus", () => {
    const [ac5e, fallback] = named(ItemEnrichers.ImbuedWoodFocus, "Kythrian Manchineel Focus").effects;
    expect(ac5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.damage.bonus", value: expect.stringContaining("bonus=1[acid, poison]; optin; isSpell && (damageTypes.acid || damageTypes.poison)") });
    // one type is a typed bonus of that type
    expect(named(ItemEnrichers.ImbuedWoodFocus, "Irian Rosewood Focus").effects[0].ac5eChanges[0].value).toContain("bonus=1[radiant];");
    expect(fallback).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(fallback.changes[0]).toMatchObject({ key: "damage", value: "1" });
    expect(JSON.parse(fallback.changes[0].conditions)).toEqual(expect.arrayContaining([{ k: "roll.damage.type", o: "in", v: ["acid", "poison"] }]));
    expect(named(ItemEnrichers.ImbuedWoodFocus, "Imbued Wood Focus").effects).toEqual([]);
  });

  it("an orb of shielding reduces its types by 1d4 as a reaction, and the Wayfinder's thunder orb is an AC5e save bonus", () => {
    const orb = named(ItemEnrichers.OrbOfShielding, "Orb of Shielding (Lightning and Thunder)");
    expect(orb.damageTypes).toEqual(["lightning", "thunder"]);
    expect(orb.activity).toMatchObject({ name: "Reduce Damage", activationType: "reaction", data: { roll: { formula: "1d4" } } });
    expect(orb.effects).toEqual([]);
    // the unsuffixed root keeps DDB's activity
    expect(named(ItemEnrichers.OrbOfShielding, "Orb of Shielding").activity).toBeNull();
    const thunder = build(ItemEnrichers.OrbOfShielding, {
      name: "Orb of Shielding (Thunder)",
      ddbParser: { originalName: "Orb of Shielding (Thunder)", ddbDefinition: { description: "<p>you receive a +1 bonus to any saving throws you make against a spell</p>" } },
    });
    expect(thunder.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.bonus", value: expect.stringContaining("bonus=1; isSpell") });
  });

  it("glamerweave's pattern is at will, and the uncommon d4 is a dawn roll instead of DDB's permanent bonus", () => {
    expect(build(ItemEnrichers.Glamerweave).override).toEqual({ uses: { spent: 0, max: "", recovery: [] } });
    const uncommon = build(ItemEnrichers.UncommonGlamerweave);
    expect(uncommon.clearAutoEffects).toBe(true);
    expect(uncommon.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(uncommon.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, data: { roll: { formula: "1d4" } } });
    expect(uncommon.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.skill.bonus", value: expect.stringContaining("bonus=1d4; usesCount=Item.") });
  });

  it("the double-bladed scimitars have a 1d4 bonus attack, and the revenant one +1 AC", () => {
    const [bonus] = build(ItemEnrichers.DoubleBladedScimitar).additionalActivities;
    expect(bonus.build.activationOverride.type).toBe("bonus");
    expect(bonus.build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["slashing"] });
    expect(build(ItemEnrichers.RevenantDoubleBladedScimitar).effects[0].changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "1" });
  });

  it("the Bag of Bounty casts create food and water three times a day and the Speaking Stone casts sending", async () => {
    const bag = build(ItemEnrichers.BagOfBounty);
    expect(bag.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn" }] });
    expect(bag.additionalActivities.map((a: any) => a.init.name)).toEqual(["Finer Food"]);
    expect(bag.additionalActivities[0].build.checkOverride).toMatchObject({ ability: "cha", associated: ["cook"] });
    const { "Create Food and Water": food } = await parsedCasts(ItemEnrichers.BagOfBounty, ["Create Food and Water"]);
    expect(food.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(build(ItemEnrichers.SpeakingStone).additionalActivities).toBeNull();
    const activities: Record<string, any> = { sending: { type: "cast", name: "Sending (Speaking Stone)", consumption: { targets: [] } } };
    await build(ItemEnrichers.SpeakingStone, { data: { system: { activities } } }).cleanup();
    expect(activities.sending.target).toMatchObject({ override: true, affects: { type: "object", count: "1" } });
  });

  it("the Docent rolls its +6 Medicine, the rings mark the link, and the lantern lights a 60/120 cone", () => {
    const docent = build(ItemEnrichers.Docent);
    expect(docent.activity).toMatchObject({ name: "Life Support", noeffect: false, data: { roll: { formula: "1d20 + 6" } } });
    expect(docent.effects[0]).toMatchObject({ name: "Stabilized", statuses: ["Stable"] });
    const rings = build(ItemEnrichers.RingsOfSharedSuffering);
    expect(rings.activity).toMatchObject({ name: "Link", activationType: "bonus", targetType: "creature" });
    // the split is by hand: a resistance would neither pass the rest on nor stack
    expect(rings.effects[0].changes).toBeUndefined();
    const lantern = build(ItemEnrichers.EverbrightLantern);
    expect(lantern.type).toBe("enchant");
    expect(lantern.effects[1].tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["token.light.bright", "60"],
      ["token.light.dim", "120"],
      ["token.light.angle", "53.13"],
    ]));
    const goggles = build(ItemEnrichers.InquisitivesGoggles);
    expect(goggles.additionalActivities[0].build.checkOverride).toMatchObject({ ability: "wis", associated: ["prc"], dc: { formula: "" } });
    // the wearer rolls it, so it targets yourself and is instantaneous
    expect(goggles.additionalActivities[0].build.targetOverride.affects.type).toBe("self");
    expect(goggles.additionalActivities[0].overrides.data.duration).toMatchObject({ units: "inst" });
    expect(build(ItemEnrichers.ScribesPen).activity).toMatchObject({ name: "Write", data: { range: { units: "touch" }, duration: { units: "" } } });
    expect(build(ItemEnrichers.FeatherTokenFeatherFall).activity).toMatchObject({ name: "Feather Fall", activationType: "special" });
  });
});

describe("Guildmasters' Guide to Ravnica item pass (2026-11-29)", () => {
  const named = (Enricher: any, name: string) => build(Enricher, { name, ddbParser: { originalName: name } });

  it("a guild signet casts its guild's spell for a charge at DC 13, and the root keeps its parse", async () => {
    const signet = named(ItemEnrichers.GuildSignet, "Izzet Guild Signet");
    expect(signet.stopDefaultActivity).toBe(true);
    expect(signet.additionalActivities).toBeNull();
    const { "Chaos Bolt": bolt } = await parsedCasts(ItemEnrichers.GuildSignet, ["Chaos Bolt"], {
      name: "Izzet Guild Signet",
      ddbParser: { originalName: "Izzet Guild Signet" },
    });
    expect(bolt.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(bolt.spell.challenge).toEqual({ save: "13", attack: null, override: true });
    const root = named(ItemEnrichers.GuildSignet, "Guild Signet");
    expect(root.stopDefaultActivity).toBe(false);
    expect(root.additionalActivities).toBeNull();
  });

  it("the Mizzium Mortar sprays a half-damage cone and bombards a 60-foot cylinder for 3 charges", () => {
    const mortar = build(ItemEnrichers.MizziumMortar);
    expect(mortar.addAutoAdditionalActivities).toBe(false);
    expect(mortar.activity.data).toMatchObject({ damage: { onSave: "half" }, target: { template: { type: "cone", size: "30" } } });
    const [bombard] = mortar.additionalActivities;
    expect(bombard.overrides).toMatchObject({
      itemConsumeValue: "3",
      data: { range: { value: "60" }, target: { template: { type: "cylinder", size: "20", height: "40" } }, damage: { onSave: "half" } },
    });
  });

  it("the Pyroconverger counts its shots, checks d10 + shots and malfunctions for the rest of the day", () => {
    const pyro = build(ItemEnrichers.Pyroconverger);
    expect(pyro.override.uses).toMatchObject({ max: "10", recovery: [{ period: "lr", type: "recoverAll" }] });
    // one 4d6 part: DDB adds the malfunction's to the cone
    expect(pyro.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 4, denomination: 6 }] });
    const [check, malfunction] = pyro.additionalActivities;
    expect(check.overrides.data.roll.formula).toBe("1d10 + @item.uses.spent");
    expect(malfunction.overrides).toMatchObject({ itemConsumeValue: "@item.uses.value" });
  });

  it("the Rakdos Riteknife holds souls as its uses: a d4 each on the attack, a d10 each to heal, all five to annihilate", () => {
    const knife = build(ItemEnrichers.RakdosRiteknife);
    expect(knife.override).toMatchObject({ retainActivityUseSpent: ["Annihilation"], uses: { max: "5", spent: 5, recovery: [] } });
    expect(knife.activity.data.damage.parts[0]).toMatchObject({ custom: { enabled: true, formula: "(@item.uses.value)d4" }, types: ["necrotic"] });
    const [imprison, siphon, annihilation] = knife.additionalActivities;
    expect(imprison.overrides.itemConsumeValue).toBe("-1");
    expect(siphon.overrides).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value", data: { healing: { custom: { formula: "(@scaling)d10" } } } });
    expect(annihilation.overrides).toMatchObject({ itemConsumeValue: "5 + 5 * @activity.uses.spent", noeffect: false, data: { uses: { max: "1", recovery: [{ period: "lr" }] } } });
    // the long-rest lock only follows a kill, so the use is marked by hand
    expect(annihilation.overrides.addActivityConsume).toBeUndefined();
    expect(knife.effects[0]).toMatchObject({ name: "Annihilated", statuses: ["Dead"], activityMatch: "Annihilation" });
  });

  it("the Skyblinder Staff flares as a reaction at a flier within 30 feet, blinding it until its next turn", () => {
    const staff = build(ItemEnrichers.SkyblinderStaff);
    expect(staff.clearAutoStatusEffect).toBe(true);
    const [flare] = staff.additionalActivities;
    expect(flare.build).toMatchObject({ activationOverride: { type: "reaction" }, rangeOverride: { value: "30" }, saveOverride: { ability: ["con"], dc: { formula: "15" } } });
    const [disadvantage, blinded] = staff.effects;
    expect(disadvantage.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: expect.stringContaining("optin; distance <= 30") });
    expect(blinded).toMatchObject({ statuses: ["Blinded"], activityMatch: "Flare", options: { expiry: "targetStart" } });
  });

  it("the Voyager Staff casts its five spells for their charges, and the Sword of the Paruns rallies once a turn", async () => {
    const staff = build(ItemEnrichers.VoyagerStaff);
    expect(staff.additionalActivities.map((a: any) => a.init.name)).toEqual(["Last Charge Check"]);
    const casts = await parsedCasts(ItemEnrichers.VoyagerStaff, ["Banishment", "Blink", "Misty Step", "Passwall", "Teleport"]);
    expect(Object.values(casts).map((cast: any) => cast.consumption.targets[0].value)).toEqual(["4", "3", "2", "5", "7"]);
    const activities: Record<string, any> = { misty: { type: "cast", name: "Misty Step (Voyager Staff) (Legacy)", consumption: { targets: [] } } };
    await build(ItemEnrichers.VoyagerStaff, { data: { system: { activities } } }).cleanup();
    // cast through the staff with an action, though Misty Step is a bonus action as a spell
    expect(activities.misty).toMatchObject({ activation: { type: "action", value: 1, override: true }, consumption: { targets: [{ value: "2" }] } });
    const [rally] = build(ItemEnrichers.SwordOfTheParuns).additionalActivities;
    expect(rally.overrides.data).toMatchObject({ range: { value: "60" }, uses: { max: "1", recovery: [{ period: "turnStart" }] } });
  });

  it("Pariah's Shield counts allies with AC5e, with disabled toggles otherwise; mizzium armor saves with midi-qol", () => {
    const [allies, ...toggles] = build(ItemEnrichers.PariahsShield).effects;
    expect(allies).toMatchObject({ ac5eOnly: true });
    // unconscious allies count, dead ones do not
    expect(allies.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.modifyAC", value: expect.stringContaining("includeIncapacitated: true, includeHidden: true}) - checkNearby(opponentId, 'ally', 5, {count: true, includeIncapacitated: 'only', includeHidden: true, hasStatuses: ['dead']})") });
    expect(toggles.map((t: any) => [t.changes[0].value, t.options.disabled])).toEqual([["1", true], ["2", true], ["3", true]]);
    expect(toggles[1].options.description).toContain("4 or 5 allies");
    expect(build(ItemEnrichers.MizziumArmor).effects[0].midiChanges.map((c: any) => c.key)).toEqual([
      "flags.midi-qol.semiSuperSaver.str", "flags.midi-qol.semiSuperSaver.con",
    ]);
  });

  it("the apparatus checks Arcana for an unknown spell, the bracers recast a cantrip and the paint marks its user for 8 hours", () => {
    const [check] = build(ItemEnrichers.MizziumApparatus).additionalActivities;
    expect(check.build.checkOverride).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "" } });
    expect(build(ItemEnrichers.MizziumApparatus).noDescriptionSpells).toBe(true);
    expect(build(ItemEnrichers.IllusionistsBracers).activity).toMatchObject({ activationType: "bonus", data: { duration: { units: "inst" } } });
    const paint = build(ItemEnrichers.MoodmarkPaint);
    expect(paint.activity).toMatchObject({ activationType: "minute", data: { target: { affects: { type: "self" } }, duration: { value: "8", units: "hour" } } });
    expect(paint.effects[0].options).toMatchObject({ durationSeconds: 28800, expiry: null });
  });
});

describe("Lost Laboratory of Kwalish item pass (2026-11-29)", () => {
  const named = (Enricher: any, name: string) => build(Enricher, { name, ddbParser: { originalName: name } });

  it("the Blade of the Medusa restrains on a 20, turns the curse on you on a 1, and petrifies after three failures", () => {
    const blade = build(ItemEnrichers.BladeOfTheMedusa);
    expect(blade.activity).toMatchObject({ primaryOnly: true, data: { duration: { units: "inst" } } });
    const [gaze, curse, stone] = blade.additionalActivities;
    expect(gaze.build).toMatchObject({ saveOverride: { ability: ["con"], dc: { formula: "15" } }, activationOverride: { type: "special" } });
    expect(curse.build.targetOverride.affects.type).toBe("self");
    expect(stone.overrides).toMatchObject({ noeffect: false, data: { duration: { value: "1", units: "hour" } } });
    const [restrained, petrified] = blade.effects;
    expect(restrained).toMatchObject({ statuses: ["Restrained"], activitiesMatch: ["Medusa's Gaze", "Curse: Medusa's Gaze"] });
    expect(petrified).toMatchObject({ statuses: ["Petrified"], activityMatch: "Turned to Stone", options: { durationSeconds: 3600 } });
  });

  it("the Gambler's Blade wagers +1 to +3 as enchantment profiles whose riders take as much from death saves", () => {
    const blade = build(ItemEnrichers.GamblersBlade);
    expect(blade.additionalActivities[0].init).toMatchObject({ name: "Choose the Wager", type: "enchant" });
    const profiles = blade.effects.filter((e: any) => e.type === "enchant");
    expect(profiles.map((e: any) => e.changes[0].value)).toEqual(["1", "2", "3"]);
    expect(profiles[2].data.flags.ddbimporter.effectRiders).toEqual([ItemEnrichers.GamblersBlade.penaltyId(3)]);
    const penalty = blade.effects.find((e: any) => e.data?._id === ItemEnrichers.GamblersBlade.penaltyId(3));
    expect(penalty).toMatchObject({ options: { transfer: true } });
    expect(penalty.changes[0]).toMatchObject({ key: "system.attributes.death.roll.bonus", value: "-3" });
  });

  it("the Polymorph Blade saves on a 20, curses you on a 1 and rolls the new form", () => {
    const [strike, curse, form] = build(ItemEnrichers.PolymorphBlade).additionalActivities;
    expect(strike.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "15" } });
    expect(curse.overrides.data.duration).toMatchObject({ value: "1", units: "hour" });
    expect(form.overrides.data).toMatchObject({ roll: { formula: "1d20" }, duration: { units: "inst" } });
  });

  it("a knowledge Ioun stone adds +1 to its skill only when the character is already proficient", () => {
    const [effect] = named(ItemEnrichers.IounKnowledge, "Ioun Stone of Natural Knowledge").effects;
    expect(effect.changes[0]).toMatchObject({ key: "system.skills.nat.bonuses.check", value: "1" });
    expect(JSON.parse(effect.changes[0].conditions)).toEqual({ k: "skills.nat.value", o: "gte", v: 1 });
    expect(named(ItemEnrichers.IounKnowledge, "Ioun Stone of Supreme Intellect").effects).toEqual([]);
    // a character import stores the stone's own proficiency, so the character's is worked out
    // from DDB's non-item modifiers and the +1 is all or nothing
    const nature = { type: "proficiency", subType: "nature", friendlySubtypeName: "Nature", restriction: "" };
    const imported = (modifiers: Record<string, any[]>) => build(ItemEnrichers.IounKnowledge, {
      name: "Ioun Stone of Natural Knowledge",
      ddbParser: {
        originalName: "Ioun Stone of Natural Knowledge",
        isMuncher: false,
        ddbData: {
          character: { classes: [], options: { class: [] }, modifiers: { class: [], race: [], background: [], feat: [], item: [], ...modifiers } },
          unfilteredModifiers: {},
        },
        // the skills parse's test: a proficiency modifier among those passed in
        ddbCharacter: {
          getCustomSkillProficiency: () => undefined,
          getSkillProficiency: (skill: any, mods: any[]) => (mods.some((mod) => mod.type === "proficiency" && mod.friendlySubtypeName === skill.label) ? 1 : 0),
        },
      },
    });
    // the stone's own modifier (an item one) earns nothing; a species proficiency earns the +1
    expect(imported({ item: [nature] }).effects).toEqual([]);
    expect(imported({ race: [nature] }).effects[0].changes[0].conditions).toBeUndefined();
  });

  it("Leather Golem Armor absorbs lightning, saves against spells with AC5e and carries its fire aversion", () => {
    const armor = build(ItemEnrichers.LeatherGolemArmor);
    const [absorb, aversion, berserk] = armor.additionalActivities;
    expect(absorb.overrides.data.healing).toMatchObject({ bonus: "5", types: ["temphp"] });
    expect(aversion.overrides.noeffect).toBe(false);
    expect(berserk.overrides.data.roll.formula).toBe("1d6");
    const [saves, fire] = armor.effects;
    expect(saves.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.bonus", value: "bonus=1; isSpell || isMagical" });
    expect(fire.changes.map((c: any) => [c.key, c.value])).toEqual([["attack", "-1"], ["check", "-1"]]);
  });

  it("Powered Armor spends a cell charge for each of its six bonus-action powers", () => {
    const printing = (sourceId: number) => build(ItemEnrichers.PoweredArmor, {
      ddbParser: { ddbDefinition: { sources: [{ sourceType: 1, sourceId }] } },
    });
    // Quests from the Infinite Staircase prints another Powered Armor, which keeps its parse
    const staircase = printing(137);
    expect([staircase.stopDefaultActivity, staircase.additionalActivities, staircase.effects, staircase.override]).toEqual([false, [], [], null]);
    const armor = printing(40);
    expect(armor.override.uses).toMatchObject({ max: "20", recovery: [] });
    const activities = armor.additionalActivities;
    expect(activities.map((a: any) => a.init.name)).toEqual([
      "Force Field", "Boosters", "Arm Laser", "Translate Writing", "Air Supply", "Darkvision", "Energy Cell Charges",
    ]);
    expect(activities.slice(0, 6).every((a: any) => a.overrides.itemConsumeValue === "1" && a.build.activationOverride.type === "bonus")).toBe(true);
    expect(activities[2].overrides.data).toMatchObject({ attack: { bonus: "8", flat: true }, visibility: { requireMagic: true } });
    expect(activities[6].overrides.data.roll.formula).toBe("2d10");
    expect(armor.effects.map((e: any) => e.changes[0].key)).toEqual([
      "system.attributes.movement.speeds.fly", "system.attributes.senses.ranges.darkvision",
    ]);
  });
});

describe("Ghosts of Saltmarsh item pass (2026-11-29)", () => {
  it("the Charm of Plant Command casts speak with plants for a charge, with the Charisma Advantage as an opt-in or toggle", async () => {
    const charm = build(ItemEnrichers.CharmOfPlantCommand);
    expect(charm.stopDefaultActivity).toBe(true);
    expect(charm.additionalActivities).toBeNull();
    const [optin, toggle] = charm.effects;
    expect(optin.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.advantage", value: expect.stringContaining("optin; ability.cha;") });
    expect(toggle).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(toggle.changes[0]).toMatchObject({ key: "system.abilities.cha.check.roll.mode", value: "1" });
    const activities: Record<string, any> = { cast: { type: "cast", name: "Speak with Plants (Charm of Plant Command)", consumption: { targets: [] } } };
    await build(ItemEnrichers.CharmOfPlantCommand, { data: { system: { activities } } }).cleanup();
    expect(activities.cast.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("the Cursed Luckstone grants Advantage once per dawn and its curse two checks at Disadvantage", () => {
    const stone = build(ItemEnrichers.CursedLuckstone);
    expect(stone.activity).toMatchObject({ name: "Call on Luck", noeffect: false, targetType: "self" });
    expect(stone.additionalActivities[0].init.name).toBe("Curse: Bad Luck");
    const [optin, luck, curse] = stone.effects;
    expect(optin.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.advantage", value: expect.stringContaining("optin; usesCount=Item.") });
    expect(luck).toMatchObject({ activityMatch: "Call on Luck" });
    expect(luck.changes[0]).toMatchObject({ key: "check", value: "1" });
    expect(curse).toMatchObject({ activityMatch: "Curse: Bad Luck" });
    expect(curse.changes[0]).toMatchObject({ key: "check", value: "-1" });
    // AC5e removes the Advantage after one check and counts the Disadvantage down over two
    expect(luck.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.advantage", value: "once; 1" });
    expect(luck.daeSpecialDurations).toEqual(["isCheck", "isSkill"]);
    expect(curse.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.disadvantage", value: "usesCount=2; 1" });
  });

  it("a Pressure Capsule stack spends one capsule per use", () => {
    expect(build(ItemEnrichers.PressureCapsule).override).toEqual({ data: { system: { uses: { autoDestroy: true } } } });
  });

  it("the Pipe of Remembrance lasts the 10 minutes of smoke and the 5 of performance", () => {
    expect(build(ItemEnrichers.PipeOfRemembrance).activity.data.duration).toMatchObject({ value: "15", units: "minute" });
  });
});

describe("Acquisitions Incorporated item pass (2026-11-30)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const named = (activities: any[], name: string) => activities.find((activity) => activity.init.name === name);

  it("imports the map case, voting kit and portfolio keeper as wondrous items so they can hold activities", async () => {
    const { EQUIPMENT } = await import("../../../src/config/dictionary/items/equipment");
    expect(EQUIPMENT.NON_CONTAINERS).toEqual(expect.arrayContaining(["Cartographer's Map Case", "Voting Kit", "Portfolio Keeper"]));
  });

  it("the Elder Cartographer's Glossography opts in to Advantage on Intelligence or Wisdom checks", () => {
    const [optin, toggle] = build(ItemEnrichers.ElderCartographersGlossography).effects;
    expect(optin.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.check.advantage", value: expect.stringContaining("optin; ability.int || ability.wis;") });
    expect(toggle).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(toggle.changes.map((change: any) => change.key)).toEqual(["system.abilities.int.check.roll.mode", "system.abilities.wis.check.roll.mode"]);
  });

  it("the Cartographer's Map Case's Map of the Moment waits seven days by spending all 7 daily uses", () => {
    const mapCase = build(ItemEnrichers.CartographersMapCase, { ddbParser: parser });
    expect(mapCase.override).toMatchObject({ retainActivityUseSpent: true });
    expect(mapCase.override.uses).toMatchObject({ max: "7", recovery: [{ period: "dawn", type: "formula", formula: "1" }] });
    const [shortcuts, moment] = mapCase.additionalActivities;
    expect(shortcuts.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "lr" }] } } });
    expect(shortcuts.build.checkOverride).toMatchObject({ ability: "wis", associated: ["prc"], dc: { formula: "15" } });
    expect(moment.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "@item.uses.max" });
  });

  it("item checks and features are instantaneous unless given a duration", () => {
    const [check] = build(ItemEnrichers.SpyglassOfClairvoyance).additionalActivities;
    expect(check.overrides.data.duration).toMatchObject({ units: "inst", override: true });
    expect(check.build.checkOverride.associated).toEqual(["cartographer"]);
    const rotor = build(ItemEnrichers.RotorOfReturn, { ddbParser: parser }).additionalActivities;
    expect(named(rotor, "Recall").overrides.data.duration).toMatchObject({ units: "inst" });
    expect(named(rotor, "Borrow Object").overrides.data.duration).toMatchObject({ value: "10", units: "minute" });
    expect(named(rotor, "Recall").init.type).toBe("teleport");
    // a self check carries the user's own range as well as target
    expect(check.overrides.data.range).toMatchObject({ units: "self", override: true });
  });

  it("the Orrery components give each daily property its own use and the item none", async () => {
    for (const Enricher of [ItemEnrichers.Chronolometer, ItemEnrichers.DimensionalLoop, ItemEnrichers.FarGear, ItemEnrichers.RotorOfReturn, ItemEnrichers.TimepieceOfTravel]) {
      const component = build(Enricher, { ddbParser: parser });
      expect(component.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "" } });
      const daily = component.additionalActivities.filter((activity: any) => activity.overrides.addActivityConsume || activity.overrides.data?.uses?.max === "1");
      expect(daily.length).toBeGreaterThanOrEqual(1);
    }
    // the daily casts take their own use in cleanup, and Longstrider stays at will
    const { Bane: bane } = await parsedCasts(ItemEnrichers.FarGear, ["Bane"]);
    expect(bane.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const timepiece = await parsedCasts(ItemEnrichers.TimepieceOfTravel, ["Teleport", "Longstrider"]);
    expect(timepiece.Teleport.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(timepiece.Longstrider.uses.max).toBe("");
  });

  it("the Dimensional Cloak imposes Disadvantage on attacks against you through AC5e and midi-qol", () => {
    const [cloak, noAc5e] = build(ItemEnrichers.DimensionalLoop).effects;
    expect(cloak).toMatchObject({ ac5eOnly: true });
    expect(cloak.midiChanges[0].key).toBe("flags.midi-qol.grants.disadvantage.attack.all");
    expect(cloak.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.grants.attack.disadvantage",
      "flags.automated-conditions-5e.skill.advantage",
    ]);
    // without AC5e the Stealth Advantage applies outright
    expect(noAc5e).toMatchObject({ ac5eNever: true, activityMatch: "Dimensional Cloak" });
    expect(noAc5e.midiChanges[0].key).toBe("flags.midi-qol.grants.disadvantage.attack.all");
    expect(noAc5e.changes[0]).toMatchObject({ key: "system.skills.ste.roll.mode", value: "1" });
  });

  it("the Occultant Abacus's d10s are AC5e opt-in bonuses that end after one roll", () => {
    const abacus = build(ItemEnrichers.OccultantAbacus, { ddbParser: parser });
    expect(named(abacus.additionalActivities, "Read the Kill").overrides.data.uses.recovery[0].period).toBe("sr");
    const [read, diverted] = abacus.effects;
    expect(read).toMatchObject({ activityMatch: "Read the Kill" });
    expect(diverted).toMatchObject({ activityMatch: "Bead of Diverted Karma" });
    expect(read.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.attack.bonus",
      "flags.automated-conditions-5e.check.bonus",
      "flags.automated-conditions-5e.save.bonus",
    ]);
    expect(read.ac5eChanges[0].value).toContain("optin; once; bonus=1d10;");
    const karma = abacus.effects.filter((effect: any) => effect.activityMatch === "Bead of Instant Karma");
    expect(karma.map((effect: any) => effect.ac5eChanges[0].key)).toEqual([
      "flags.automated-conditions-5e.d20.advantage",
      "flags.automated-conditions-5e.d20.disadvantage",
    ]);
    expect(karma.map((effect: any) => effect.changes[0])).toMatchObject([{ key: "d20", value: "1" }, { key: "d20", value: "-1" }]);
  });

  it("the Occultant Abacus's Augury keeps its minute and carries the corpse prerequisite", async () => {
    const activities: Record<string, any> = { augury: { type: "cast", name: "Augury (Occultant Abacus)", consumption: { targets: [] } } };
    await build(ItemEnrichers.OccultantAbacus, { data: { system: { activities } } }).cleanup();
    expect(activities.augury.activation).toMatchObject({ type: "minute", value: 1, condition: expect.stringContaining("within 5 feet"), override: true });
    expect(activities.augury.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });

  it("the Obviator's Lenses offer either lens on Choose the Lenses and spend the dawn use on Focused Strike", () => {
    const lenses = build(ItemEnrichers.ObviatorsLenses);
    expect(lenses.activity).toMatchObject({ name: "Choose the Lenses", noConsumeTargets: true, noeffect: false });
    expect(lenses.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    const strike = lenses.effects.find((effect: any) => effect.name === "Focused Strike");
    expect(strike.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.advantage", value: "once; mwak || rwak" });
    expect(lenses.effects.filter((effect: any) => effect.activityMatch === "Choose the Lenses")).toHaveLength(4);
  });

  it("the Whisper Jar's arcana share the item's dawn use and its other properties have their own", async () => {
    const jar = build(ItemEnrichers.WhisperJar, { ddbParser: parser });
    expect(jar.additionalActivities.filter((activity: any) => activity.init.type === "cast")).toEqual([]);
    const casts = Object.values(await parsedCasts(ItemEnrichers.WhisperJar, ItemEnrichers.WhisperJar.SPELLS, { ddbParser: parser }));
    expect(casts).toHaveLength(6);
    expect(casts.every((cast: any) => cast.consumption.targets[0].value === "1")).toBe(true);
    expect(named(jar.additionalActivities, "Whispered Encyclopedia").overrides.data.uses.recovery[0].period).toBe("dawn");
    expect(named(jar.additionalActivities, "Whispered Warnings").overrides.data.uses.recovery[0].period).toBe("dawn");
  });

  it("the Orrery of the Wanderer's casts spend their charges at save DC 17", async () => {
    const activities: Record<string, any> = { gate: { type: "cast", name: "Gate (Orrery of the Wanderer)", consumption: { targets: [] }, spell: {} } };
    await build(ItemEnrichers.OrreryOfTheWanderer, { data: { system: { activities } } }).cleanup();
    expect(activities.gate.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "7" })]);
    expect(activities.gate.spell.challenge).toMatchObject({ save: "17", override: true });
    // "use an action ... to cast": a 1-minute spell such as contact other plane too
    expect(activities.gate.activation).toMatchObject({ type: "action", value: 1, override: true });
  });

  it("the Far Gear's Bane keeps concentration that the item parse took from Aberrant Ally", async () => {
    const activities: Record<string, any> = {
      bane: { type: "cast", name: "Bane (Far Gear)", consumption: { targets: [] }, spell: { properties: ["vocal", "somatic", "material", "concentration"] } },
    };
    await build(ItemEnrichers.FarGear, { data: { system: { activities } } }).cleanup();
    expect(activities.bane.spell.properties).toEqual(["vocal", "somatic", "material"]);
    expect(activities.bane.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });

  it("the Failed Experiment Wand's casts scale by charges and its 2 charges return at dawn", async () => {
    const wand = build(ItemEnrichers.FailedExperimentWand, { ddbParser: parser });
    expect(wand.override.uses).toMatchObject({ max: "2", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const activities: Record<string, any> = { fireball: { type: "cast", name: "Fireball", consumption: { targets: [] }, spell: {} } };
    await build(ItemEnrichers.FailedExperimentWand, { data: { system: { activities } } }).cleanup();
    expect(activities.fireball.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(activities.fireball.consumption).toMatchObject({
      targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount" } }],
      scaling: { allowed: true, max: "@item.uses.value" },
    });
  });

  it("the Portfolio Keeper's sending waits seven days and its charm person is free", async () => {
    const activities: Record<string, any> = {
      sending: { type: "cast", name: "Sending (Portfolio Keeper)", consumption: { targets: [] }, spell: {} },
      charm: { type: "cast", name: "Charm Person (Portfolio Keeper)", consumption: { targets: [{ type: "activityUses", value: "1" }] }, uses: { max: "1" }, spell: {} },
    };
    await build(ItemEnrichers.PortfolioKeeper, { data: { system: { activities } } }).cleanup();
    expect(activities.sending.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "@item.uses.max" })]);
    expect(activities.charm.consumption.targets).toEqual([]);
    expect(activities.charm.spell.challenge).toMatchObject({ save: "15" });
  });
});

describe("Descent into Avernus and small 2014 books item pass (2026-11-30)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const named = (activities: any[], name: string) => activities.find((activity) => activity.init.name === name);

  it("Hellfire weapons light their wielder while equipped", () => {
    const [light] = build(ItemEnrichers.HellfireWeapon).effects;
    expect(light.options).toMatchObject({ transfer: true });
    expect(light.tokenChanges[0]).toMatchObject({ key: "token.light.dim", value: "5" });
  });

  it("the generic Hellfire Weapon record's light starts disabled, as an ammunition consumable is never unequipped", () => {
    const [light] = build(ItemEnrichers.HellfireWeapon, { ddbParser: { parsingType: "consumable" } }).effects;
    expect(light.options).toMatchObject({ transfer: true, disabled: true });
    const [weapon] = build(ItemEnrichers.HellfireWeapon, { ddbParser: { parsingType: "weapon" } }).effects;
    expect(weapon.options.disabled).toBe(false);
  });

  it("Winter's Dark Bite offers +3 and +4 enchantment profiles", () => {
    const bite = build(ItemEnrichers.WintersDarkBite);
    expect(bite.additionalActivities[0].overrides.data.enchant).toEqual({ self: true });
    expect(bite.effects.map((effect: any) => effect.magicalBonus.bonus)).toEqual(["3", "4"]);
  });

  it("a Hellfire firearm keeps its base firearm's enricher and adds the light", () => {
    const Composed = (ItemEnrichers.HellfireWeapon as any).withFirearm(ItemEnrichers.Revolver);
    const revolver = build(Composed);
    expect(revolver).toBeInstanceOf(ItemEnrichers.Revolver);
    expect(revolver.effects.map((effect: any) => effect.name)).toContain("Hellfire Weapon: Light");
  });

  it("the Sword of Zariel's radiant dice follow the attack mode and its light carries a fiend aura", () => {
    const sword = build(ItemEnrichers.SwordOfZariel, { ddbParser: { ddbDefinition: { canAttune: true } } });
    const searing = sword.effects.find((effect: any) => effect.type === "enchant");
    const [oneHanded, twoHanded] = searing.changes;
    expect(oneHanded).toMatchObject({ key: "damage", value: "2d8[radiant]" });
    expect(JSON.parse(oneHanded.conditions)).toContainEqual({ o: "NOT", v: { k: "roll.attack.mode", o: "exact", v: "twoHanded" } });
    expect(twoHanded).toMatchObject({ key: "damage", value: "3d10[radiant]" });
    expect(JSON.parse(twoHanded.conditions)).toContainEqual({ k: "roll.attack.mode", o: "exact", v: "twoHanded" });
    const lights = sword.effects.filter((effect: any) => effect.tokenChanges);
    // the intensified light rides a transfer rider of the self enchantment, so it follows the sword
    expect(lights.map((effect: any) => effect.options.transfer)).toEqual([true, true]);
    const intensify = sword.effects.find((effect: any) => effect.activityMatch === "Intensify Holy Light");
    expect(intensify.type).toBe("enchant");
    expect(intensify.data.flags.ddbimporter.effectRiders).toEqual([lights[1].data._id]);
    expect(named(sword.additionalActivities, "Intensify Holy Light").overrides.data.enchant).toEqual({ self: true });
    expect(lights.map((effect: any) => effect.ac5eChanges[0].value)).toEqual([
      expect.stringMatching(/^radius=5; includeSelf; wallsBlock; .*'fiend'/),
      expect.stringMatching(/^radius=15; includeSelf; wallsBlock; .*'fiend'/),
    ]);
  });

  it("the Gauntlets of Flaming Fury enchant the chosen melee weapons for the item's dawn use", () => {
    const gauntlets = build(ItemEnrichers.GauntletsOfFlamingFury);
    const [flames] = gauntlets.additionalActivities;
    expect(flames.init.type).toBe("enchant");
    expect(flames.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", noeffect: false });
    expect(flames.overrides.data).toMatchObject({ enchant: { self: false }, restrictions: { type: "weapon", categories: ["simpleM", "martialM"] } });
    const [effect] = gauntlets.effects;
    expect(effect).toMatchObject({ type: "enchant", magicalBonus: { makeMagical: true } });
    expect(effect.changes[0]).toMatchObject({ key: "damage", value: "1d6[fire]" });
  });

  it("the Soul Coin spends one of its 3 charges per use", () => {
    const coin = build(ItemEnrichers.SoulCoin, { ddbParser: parser });
    expect(coin.override.uses).toMatchObject({ max: "3" });
    const drain = named(coin.additionalActivities, "Drain Life");
    expect(drain.build.healingPart).toMatchObject({ number: 1, denomination: 10, types: ["temphp"] });
    expect(drain.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("the Shield of the Hidden Lord's aura is a region that saves each enemy starting its turn inside", () => {
    const shield = build(ItemEnrichers.ShieldOfTheHiddenLord);
    const [aura, save] = shield.additionalActivities;
    expect(aura.overrides.data).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(aura.overrides.data.behaviors[0].config).toMatchObject({ events: ["tokenTurnStart"] });
    expect(aura.build.targetOverride.template).toMatchObject({ size: "20" });
    expect(save.build.targetOverride.affects.type).toBe("enemy");
    expect(save.overrides.noConsumeTargets).toBe(true);
    expect(shield.effects[0]).toMatchObject({ activityMatch: "Aura of Dread Save", options: { durationSeconds: null, expiry: "targetStart" } });
  });

  it("the Gnomengarde Grenade's saves are one explosion thrown up to 120 feet", () => {
    const grenade = build(ItemEnrichers.GnomengardeGrenade);
    expect(grenade.activity.data).toMatchObject({ activation: { type: "action" }, range: { value: "120" }, target: { template: { size: "60" } } });
    const thunder = named(grenade.additionalActivities, "Thunder Damage");
    // the same explosion, not a second throw
    expect(thunder.overrides).toMatchObject({ noTemplate: true, data: { damage: { includeBase: false } } });
    expect(thunder.build.activationOverride).toMatchObject({ type: "special" });
    expect(grenade.effects[0].options).toMatchObject({ durationSeconds: null, expiry: "targetEnd" });
    expect(named(grenade.additionalActivities, "Wand of Wonder Effects").overrides.data.roll).toMatchObject({ formula: "1d100" });
  });

  it("the Helm of Devil Command casts at DC 21 for a charge, its cast limited to devils", async () => {
    const helm = build(ItemEnrichers.HelmOfDevilCommand, { ddbParser: parser });
    expect(helm.additionalActivities).toBeNull();
    const activities: Record<string, any> = { cast: { type: "cast", name: "Dominate Monster (Helm of Devil Command)", spell: { challenge: {} } } };
    await build(ItemEnrichers.HelmOfDevilCommand, { data: { system: { activities } } }).cleanup();
    expect(activities.cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(activities.cast.activation).toMatchObject({ type: "action", condition: expect.stringContaining("Devils only") });
    expect(activities.cast.spell.challenge).toMatchObject({ save: "21", override: true });
  });

  it("the Obsidian Flint Dragon Plate opts in to grapple Advantage, or toggles it without AC5e", () => {
    const [optin, toggle] = build(ItemEnrichers.ObsidianFlintDragonPlate).effects;
    expect(optin.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.check.advantage",
      "flags.automated-conditions-5e.save.advantage",
    ]);
    expect(toggle).toMatchObject({ ac5eNever: true, options: { disabled: true } });
  });

  it("the Blade of Avernus commands a devil within 60 feet for an hour", () => {
    const blade = build(ItemEnrichers.BladeOfAvernus, { ddbParser: parser });
    const command = named(blade.additionalActivities, "Command Devil");
    expect(command.build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "22" } });
    expect(command.build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
    expect(command.overrides.data.duration).toMatchObject({ value: "1", units: "hour" });
    expect(named(blade.additionalActivities, "Word of Recall")).toBeUndefined();
    const charmed = blade.effects.find((effect: any) => effect.activityMatch === "Command Devil");
    expect(charmed).toMatchObject({ statuses: ["Charmed"], options: { durationSeconds: 3600 } });
  });

  it("Fane-Eater heals by the situational bonus after a 20", () => {
    const [devour] = build(ItemEnrichers.FaneEater).additionalActivities;
    expect(devour.init).toMatchObject({ name: "Devour Life", type: "heal" });
    expect(devour.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" } });
  });

  it("Matalotok bursts cold on a 30-foot radius around the wielder", () => {
    const [burst] = build(ItemEnrichers.Matalotok).additionalActivities;
    expect(burst.build.damageParts[0]).toMatchObject({ number: 3, denomination: 6, types: ["cold"] });
    expect(burst.build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
    expect(burst.build.rangeOverride).toMatchObject({ units: "self" });
  });

  it("the Concertina freezes a 30-foot-wide cylinder for the item's dawn use", () => {
    const concertina = build(ItemEnrichers.Concertina);
    const freeze = named(concertina.additionalActivities, "Flash Freeze");
    expect(freeze.build.targetOverride.template).toMatchObject({ type: "cylinder", size: "15" });
    expect(freeze.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(named(concertina.additionalActivities, "Break Free").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"], dc: { formula: "20" } });
  });

  it("the Infernal Puzzle Box's backlash halves on a save and its check takes an hour", () => {
    const box = build(ItemEnrichers.InfernalPuzzleBox).additionalActivities;
    expect(named(box, "Solve the Puzzle").build).toMatchObject({ activationOverride: { type: "hour" }, checkOverride: { ability: "int", associated: ["inv"], dc: { formula: "30" } } });
    const backlash = named(box, "Puzzle Backlash");
    expect(backlash.overrides.data.damage).toMatchObject({ onSave: "half" });
    expect(backlash.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "18" } });
  });

  it("the Blade of Avernus's passive vorpal rule and the Sword of Zariel's blinding carry no stray duration", async () => {
    const { default: DDBEnricherData } = await import("../../../src/parser/enrichers/data/DDBEnricherData");
    // a passive rule must not take "charmed for 1 hour" from the item text
    const [vorpal] = DDBEnricherData.damageRuleEffect("Rule", [{ key: "damage", type: "dnd5e.bonus", value: "1", priority: 20 } as any]);
    expect(vorpal.options).toMatchObject({ transfer: true, durationSeconds: null, expiry: null });
    const sword = build(ItemEnrichers.SwordOfZariel, { ddbParser: { ddbDefinition: { canAttune: true } } });
    const blinded = sword.effects.find((effect: any) => effect.activityMatch === "Searing Radiance");
    expect(blinded.options).toMatchObject({ durationSeconds: null, expiry: "targetEnd" });
  });

  it("the Ruinstone's daily undo rolls its side effect", () => {
    const [undo] = build(ItemEnrichers.Ruinstone).additionalActivities;
    expect(undo.overrides.data).toMatchObject({ uses: { recovery: [{ period: "day" }] }, roll: { formula: "1d20" } });
  });
});

describe("Eberron: Rising from the Last War item pass (2026-11-30)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const named = (activities: any[], name: string) => activities.find((activity) => activity.init.name === name);

  it("the Arcane Propulsion Arm is stubbed as a proficient, thrown and returning simple weapon", () => {
    const arm = build(ItemEnrichers.ArcanePropulsionArm);
    expect(arm.documentStub).toMatchObject({ documentType: "weapon", parsingType: "weapon", systemType: { value: "simpleM" } });
    expect(arm.activity.data.damage).toMatchObject({ includeBase: true, parts: [] });
    const system: any = { properties: ["mgc"], damage: { parts: [] } };
    arm.override.func({ enricher: { data: { type: "weapon", system } } });
    expect(system).toMatchObject({ proficient: 1, range: { value: 20, long: 60, units: "ft" }, damage: { base: { number: 1, denomination: 8, types: ["force"] } } });
    expect(system.properties).toEqual(expect.arrayContaining(["thr", "ret", "mgc"]));
    expect(system.damage.parts).toBeUndefined();
  });

  it("Kyrzin's Ooze gives its breath and its shape change their own dawn uses", () => {
    const ooze = build(ItemEnrichers.KyrzinsOoze);
    expect(ooze.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "" } });
    const breath = named(ooze.additionalActivities, "Acid Breath");
    expect(breath.build.targetOverride.template).toMatchObject({ type: "line", size: "30", width: "5" });
    expect(breath.overrides).toMatchObject({ addActivityConsume: true, data: { damage: { onSave: "half" } } });
    expect(named(ooze.additionalActivities, "Amorphous").overrides.data.uses.recovery[0].period).toBe("dawn");
  });

  it("Living Armor feeds on half the remaining Hit Dice after a long rest", () => {
    const [feed] = build(ItemEnrichers.LivingArmor).additionalActivities;
    expect(feed.build.activationOverride.type).toBe("longRest");
    expect(feed.overrides.additionalConsumptionTargets[0]).toMatchObject({ type: "hitDice", target: "smallest", value: "ceil(@attributes.hd.value / 2)" });
  });

  it("Dyrrn's Tentacle Whip stuns on a 20 and has AC5e Disadvantage against aberrations", () => {
    const whip = build(ItemEnrichers.DyrrnsTentacleWhip);
    const [stunned, aversion] = whip.effects;
    expect(stunned).toMatchObject({ statuses: ["Stunned"], options: { expiry: "targetEnd" } });
    expect(aversion.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.disadvantage", value: expect.stringContaining("opponentActor.creatureType.includes('aberration')") });
  });

  it("the Earworm and Ventilating Lungs cast for their charges at DC 15", async () => {
    const earworm = await parsedCasts(ItemEnrichers.Earworm, ["Detect Thoughts", "Dissonant Whispers"], { ddbParser: parser });
    expect(Object.values(earworm).map((cast: any) => [cast.consumption.targets[0].value, cast.spell.challenge.save])).toEqual([["2", "15"], ["1", "15"]]);
    expect(build(ItemEnrichers.Earworm, { ddbParser: parser }).additionalActivities).toBeNull();
    const lungs = build(ItemEnrichers.VentilatingLungs, { ddbParser: parser });
    expect(lungs.additionalActivities).toBeNull();
    const { "Gust of Wind": gust } = await parsedCasts(ItemEnrichers.VentilatingLungs, ["Gust of Wind"], { ddbParser: parser });
    expect(gust.spell.challenge).toMatchObject({ save: "15" });
    expect(lungs.effects.map((effect: any) => effect.ac5eOnly ?? false)).toEqual([true, false]);
    // per-ability save keys, as a mode on system.rolls.ability.save is lost on most actors
    expect(lungs.effects[1].changes.map((change: any) => change.key)).toContain("system.abilities.con.save.roll.mode");
  });

  it("Finder's Goggles give the check its own dawn use and cast Locate Creature free", async () => {
    const goggles = build(ItemEnrichers.FindersGoggles, { ddbParser: parser }).additionalActivities;
    expect(named(goggles, "Read the Aura").overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(named(goggles, "Locate Creature")).toBeUndefined();
    // DDB's shipped cast arrives with a dawn use of its own
    const activities: Record<string, any> = { locate: { type: "cast", name: "Locate Creature (Finder's Goggles) (Legacy)", uses: { max: "1" }, consumption: { targets: [{ type: "activityUses" }] } } };
    await build(ItemEnrichers.FindersGoggles, { data: { system: { activities } } }).cleanup();
    expect(activities.locate.uses.max).toBe("");
    expect(activities.locate.consumption.targets).toEqual([]);
  });

  it("the dragonshards keep a description that spends nothing, and the Living Gloves root drops its effects", () => {
    expect(build(ItemEnrichers.Dragonshard).activity).toEqual({ noConsumeTargets: true });
    expect(build(ItemEnrichers.LivingGloves).clearAutoEffects).toBe(true);
  });

  it("the Prosthetic Limb takes the Tasha's shape on the 2014 record only", () => {
    expect(build(ItemEnrichers.ProstheticLimb, { is2014: true }).activity.data.duration).toMatchObject({ units: "perm" });
    expect(build(ItemEnrichers.ProstheticLimb, { is2014: false }).activity).toBeNull();
  });

  it("Ventilating Lungs set their dawn use outright", () => {
    expect(build(ItemEnrichers.VentilatingLungs, { ddbParser: parser }).override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });

  it("Dreamlily poisons for an hour and blocks fear", () => {
    const [effect] = build(ItemEnrichers.Dreamlily).effects;
    expect(effect).toMatchObject({ statuses: ["Poisoned"], options: { durationSeconds: 3600 } });
    expect(effect.changes[0]).toMatchObject({ key: "system.traits.ci.value", value: "frightened" });
    // not for a creature the poison cannot affect
    expect(JSON.parse(effect.data.system.conditions)).toEqual({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } });
  });
});

describe("Infernal Machine Rebuild, One Grung Above and Mythic Odysseys of Theros item pass (2026-11-30)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const named = (activities: any[], name: string) => activities.find((activity) => activity.init.name === name);
  const casts = (activities: any[]) => activities.filter((activity) => activity.init.type === "cast");

  it("Ruinblade keeps the weapon damage against undead and casts blight daily and disintegrate weekly", async () => {
    const ruinblade = build(ItemEnrichers.Ruinblade, { ddbParser: parser });
    expect(ruinblade.activity.additionalDamageIncludeBase).toBe(true);
    expect(ruinblade.additionalActivities).toBeNull();
    const { Blight: blight } = await parsedCasts(ItemEnrichers.Ruinblade, ["Blight"], { ddbParser: parser });
    expect(blight.uses).toMatchObject({ recovery: [{ period: "dawn" }] });
    const activities: Record<string, any> = {
      attack: { type: "attack", duration: { units: "day" } },
      disintegrate: { type: "cast", name: "Disintegrate", consumption: { targets: [] } },
    };
    ruinblade.override.func({ enricher: { data: { system: { activities } } } });
    expect(activities.attack.duration.units).toBe("inst");
    await build(ItemEnrichers.Ruinblade, { ddbParser: parser, data: { system: { activities } } }).cleanup();
    expect(activities.disintegrate.uses).toMatchObject({ max: "7", recovery: [{ period: "dawn", type: "formula", formula: "1" }] });
    expect(activities.disintegrate.consumption.targets[0]).toMatchObject({ type: "activityUses", value: "7" });
  });

  it("the Bridle of Capturing charms one beast within 20 feet", () => {
    const bridle = build(ItemEnrichers.BridleOfCapturing);
    const capture = named(bridle.additionalActivities, "Capture Beast");
    expect(capture.build.rangeOverride).toMatchObject({ value: "20", units: "ft" });
    expect(capture.overrides.data.target.affects).toMatchObject({ count: "1", type: "creature" });
    expect(bridle.effects[0]).toMatchObject({ statuses: ["Charmed"], activityMatch: "Capture Beast" });
    expect(named(bridle.additionalActivities, "Release").build.activationOverride.type).toBe("bonus");
  });

  it("the poisons take the durations their curse and polymorph last", () => {
    const dust = build(ItemEnrichers.DustOfTheMummy);
    expect(dust.activity.data.duration).toMatchObject({ units: "spec" });
    expect(dust.effects[0]).toMatchObject({ statuses: ["Cursed"], changes: [{ key: "system.traits.di.value", value: "healing" }] });
    const thessaltoxin = build(ItemEnrichers.Thessaltoxin);
    expect(thessaltoxin.activity.data.duration.special).toContain("long rest");
    expect(thessaltoxin.effects[0].options.expiry).toBe("longRest");
    expect(build(ItemEnrichers.IounStoneOfVitality).effects[0].changes[0]).toMatchObject({ key: "system.attributes.death.roll.bonus", value: "1" });
  });

  it("the Theros god weapons cast their spells at DC 18 once per dusk", async () => {
    const akmonEnricher = build(ItemEnrichers.AkmonHammerOfPurphoros, { ddbParser: parser });
    expect(akmonEnricher.effects[0]).toMatchObject({ options: { transfer: true }, changes: [{ key: "system.tools.smith.roll.mode", type: "add" }] });
    expect(akmonEnricher.additionalActivities).toBeNull();
    const akmon = Object.values(await parsedCasts(ItemEnrichers.AkmonHammerOfPurphoros, ItemEnrichers.AkmonHammerOfPurphoros.SPELLS, { ddbParser: parser }));
    expect(akmon).toHaveLength(6);
    expect(akmon[0].spell.challenge).toMatchObject({ save: "18" });
    expect(akmon[0].uses.recovery[0].period).toBe("dusk");
    const dekella = build(ItemEnrichers.DekellaBidentOfThassa, { ddbParser: parser });
    expect(dekella.override.uses.max).toBe("");
    expect(named(dekella.additionalActivities, "Command the Deep").overrides.data.uses.recovery[0].period).toBe("dusk");
    expect(casts(dekella.additionalActivities)).toEqual([]);
    const dekellaCasts = await parsedCasts(ItemEnrichers.DekellaBidentOfThassa, ["Dominate Monster", "True Polymorph"], { ddbParser: parser });
    expect(dekellaCasts["Dominate Monster"].uses.recovery[0].period).toBe("dusk");
    expect(dekellaCasts["True Polymorph"].uses.recovery[0].period).toBe("dusk");
  });

  it("Ephixis crits on a 19, ignores long range Disadvantage and fires four seasonal arrows", async () => {
    const ephixis = build(ItemEnrichers.EphixisBowOfNylea, { ddbParser: parser });
    expect(ephixis.override.uses.max).toBe("");
    // the threshold lives on each attack; DDB's shipped casts take the arrows' dusk uses
    const activities: Record<string, any> = {
      attack: { type: "attack", attack: {} },
      storm: { type: "cast", name: "Ice Storm (Ephixis, Bow of Nylea) (Legacy)", consumption: { targets: [{ type: "itemUses" }] } },
      awaken: { type: "cast", name: "Awaken (Ephixis, Bow of Nylea) (Legacy)", consumption: { targets: [{ type: "itemUses" }] } },
    };
    await build(ItemEnrichers.EphixisBowOfNylea, { ddbParser: parser, data: { system: { activities } } }).cleanup();
    expect(activities.attack.attack.critical.threshold).toBe(19);
    expect(activities.storm.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk" }] });
    expect(activities.storm.spell.challenge.save).toBe("18");
    // DDB's stock awaken cast goes; the Spring Arrow's hit applies the 8 hours of benefits
    expect(activities.awaken).toBeUndefined();
    expect(ephixis.effects[0]).toMatchObject({ activityMatch: "Spring Arrow", options: { durationSeconds: 28800 } });
    expect(ephixis.effects[1].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.range", value: expect.stringContaining("noLongDisadvantage") });
    expect(ephixis.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Spring Arrow", "Summer Arrow", "Wall of Thorns", "Ice Storm"]);
  });

  it("Khrusor retaliates once per dawn, blinding until the target's next turn, and spends charges on its spells", async () => {
    const khrusor = build(ItemEnrichers.KhrusorSpearOfHeliod, { ddbParser: parser });
    const retaliation = named(khrusor.additionalActivities, "Sun's Retaliation");
    expect(retaliation.build.activationOverride.type).toBe("reaction");
    expect(retaliation.overrides.data.uses.recovery[0].period).toBe("dawn");
    expect(khrusor.effects[0]).toMatchObject({ statuses: ["Blinded"], options: { expiry: "targetStart" } });
    expect(khrusor.effects[1].tokenChanges.map((change: any) => change.key)).toEqual(expect.arrayContaining(["token.light.bright", "token.light.dim"]));
    expect(casts(khrusor.additionalActivities)).toEqual([]);
    const khrusorCasts = await parsedCasts(ItemEnrichers.KhrusorSpearOfHeliod, ["Guiding Bolt", "Daylight", "Sunbeam"], { ddbParser: parser });
    expect(Object.values(khrusorCasts).map((cast: any) => [cast.consumption.targets[0].value, cast.spell.challenge.save])).toEqual([["1", "18"], ["3", "18"], ["6", "18"]]);
    // a character import has no text-read charges
    expect(khrusor.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "10", recovery: [{ formula: "1d6+4" }] } });
    expect(build(ItemEnrichers.HelmOfTheGods, { ddbParser: parser }).override.uses).toMatchObject({ max: "3", recovery: [{ formula: "1d3" }] });
  });

  it("Mastix moves its necrotic die onto the attack and drops the restricted attack", () => {
    const mastix = build(ItemEnrichers.MastixWhipOfErebos, { ddbParser: parser });
    const activities: Record<string, any> = {
      attack: { type: "attack", name: "", damage: { includeBase: true, parts: [] } },
      restricted: { type: "attack", name: "Restriction: regain hit points", damage: { parts: [] } },
    };
    mastix.override.func({ enricher: { data: { system: { activities } } } });
    expect(Object.keys(activities)).toEqual(["attack"]);
    expect(activities.attack.damage.parts[0]).toMatchObject({ number: 2, denomination: 8, types: ["necrotic"] });
    // a die the parser already put on the attack is not added twice
    mastix.override.func({ enricher: { data: { system: { activities } } } });
    expect(activities.attack.damage.parts).toHaveLength(1);
    expect(named(mastix.additionalActivities, "Long Lash").build.rangeOverride.value).toBe("300");
  });

  it("the Helm of the Gods, Siren Song Lyre and Pyxis of Pandemonium cast their listed spells", async () => {
    const helm = build(ItemEnrichers.HelmOfTheGods, { ddbParser: parser }).additionalActivities;
    expect(casts(helm)).toHaveLength(15);
    expect(casts(helm)[0].overrides).toMatchObject({ itemConsumeValue: "1" });
    expect(named(helm, "Pray").build.activationOverride.type).toBe("longRest");
    expect(build(ItemEnrichers.SirenSongLyre, { ddbParser: parser }).additionalActivities).toBeNull();
    const lyre = Object.values(await parsedCasts(ItemEnrichers.SirenSongLyre, ItemEnrichers.SirenSongLyre.SPELLS, { ddbParser: parser }));
    expect(lyre.map((cast: any) => cast.spell.challenge.save)).toEqual(["13", "13", "13", "13"]);
    const pyxis = build(ItemEnrichers.PyxisOfPandemonium, { ddbParser: parser });
    expect(casts(pyxis.additionalActivities)).toHaveLength(6);
    expect(pyxis.effects[0]).toMatchObject({ activityMatch: "Rest with the Vessel", options: { expiry: "shortRest" } });
  });

  it("Aqueous Form resists nonmagical weapons and has Advantage on physical saves; the Two-Birds Sling ricochets", async () => {
    const [form] = build(ItemEnrichers.PotionOfAqueousForm).effects;
    const keys = form.changes.map((change: any) => change.key);
    expect(keys).toEqual(expect.arrayContaining(["system.traits.dr.value", "system.abilities.str.save.roll.mode", "system.abilities.con.save.roll.mode"]));
    // an actor-wide magical bypass would strip the drinker's other physical resistances
    expect(keys).not.toContain("system.traits.dr.bypasses");
    const sling = build(ItemEnrichers.TwoBirdsSling, { data: { flags: {} } });
    const [ricochet] = sling.additionalActivities;
    expect(ricochet.overrides.data.attack.type.value).toBe("ranged");
    // the ricochet defaults to no ammunition: the first shot's piece bounces on
    await sling.cleanup();
    expect(sling.data.flags.dnd5e.last[ricochet.init.id].ammunition).toBe("");
  });

  it("the Pyxis casts its calamities around itself at DC 17 and the Flying Chariot's bonus is opt-in", async () => {
    const activities: Record<string, any> = {
      plague: { type: "cast", name: "Insect Plague" },
      tsunami: { type: "cast", name: "Tsunami" },
    };
    await build(ItemEnrichers.PyxisOfPandemonium, { ddbParser: parser, data: { system: { activities } } }).cleanup();
    expect(activities.plague).toMatchObject({ range: { units: "spec" }, target: { template: { type: "sphere", size: "30" } }, spell: { challenge: { save: "17" } } });
    expect(activities.plague.spell.properties).toContain("concentration");
    expect(activities.tsunami.range).toMatchObject({ value: "120", units: "ft" });
    const chariot = build(ItemEnrichers.FlyingChariot);
    expect(chariot.clearAutoEffects).toBe(true);
    expect(chariot.effects[0].options).toMatchObject({ transfer: true, disabled: true });
  });
});

describe("Explorer's Guide to Wildemount item pass (2026-11-30)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const staged = (Enricher: TEnricher, stage: string) => build(Enricher, {
    name: `Test Item${stage}`,
    ddbParser: { ...parser, originalName: `Test Item${stage}` },
  });
  const named = (activities: any[], name: string) => activities.find((activity) => activity.init.name === name);
  const casts = (activities: any[]) => activities.filter((activity) => activity.init.type === "cast");

  it("drops a change only from DDB's own effect, keeping an opt-in's fallback with the same key", () => {
    const key = "system.skills.ste.roll.mode";
    const data = {
      name: "Test Key",
      effects: [
        { name: "Test Key", system: { changes: [{ key }, { key: "system.tools.thief.value" }] } },
        { name: "Test Key: Muffled Steps", disabled: true, system: { changes: [{ key }] } },
      ],
    } as any;
    dropAutoChanges(data, [key]);
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.tools.thief.value"]);
    expect(data.effects[1].system.changes.map((change: any) => change.key)).toEqual([key]);
  });

  it("the Pride Silk Outfit is clothing with an unarmored AC formula, and the Grimoire's root gets its save advantage", () => {
    const outfit = build(ItemEnrichers.PrideSilkOutfit);
    expect(outfit.effects[0].changes[0]).toMatchObject({ key: "system.attributes.ac.formulas", value: { formula: "11 + @abilities.dex.mod", armored: false } });
    const data: any = { system: { type: { value: "light", baseItem: "pridesilkoutfit" }, armor: { value: 11 } } };
    outfit.override.func({ enricher: { data } });
    expect(data.system.type.value).toBe("clothing");
    expect(data.system.armor.value).toBeNull();
    expect(staged(ItemEnrichers.GrimoireInfinitus, "").effects).toHaveLength(1);
    expect(staged(ItemEnrichers.GrimoireInfinitus, " (Exalted)").effects).toHaveLength(0);
  });

  it("reads an artifact's stage from its record name, the unsuffixed record as exalted", () => {
    expect(artifactStage("Silken Spite (Dormant)")).toBe(0);
    expect(artifactStage("Silken Spite (Awakened)")).toBe(1);
    expect(artifactStage("Silken Spite (Exalted)")).toBe(2);
    expect(artifactStage("Silken Spite")).toBe(2);
  });

  it("bound blasting powder spends a pouch per step and grows its damage and sphere", () => {
    const powder = build(ItemEnrichers.BlastingPowder);
    // the dialog reads the maximum as the scaling value: 8 pouches for 10d6
    expect(powder.activity).toMatchObject({ addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "8" });
    expect(powder.activity.data.target.template).toMatchObject({ type: "sphere", size: "min(5 * @scaling, 20)" });
    expect(powder.activity.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6, scaling: { mode: "whole", number: 1 } });
    expect(powder.activity.data.damage.onSave).toBe("half");
    expect(powder.override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    expect(build(ItemEnrichers.ExplosiveSeed).activity.data.target.template.type).toBe("sphere");
  });

  it("the drugs apply their benefit on a save and their harm on a failure", () => {
    const sap = build(ItemEnrichers.BlackSap);
    expect(sap.effects[0]).toMatchObject({ onSave: true, changes: [{ value: "charmed" }, { value: "frightened" }] });
    expect(sap.effects[1].onSave).toBeUndefined();
    const ichor = build(ItemEnrichers.BlightIchor);
    expect(ichor.effects.map((effect: any) => effect.activityMatch)).toEqual(["Dose", "Dose", "Dose", "Undead Dose"]);
    expect(named(ichor.additionalActivities, "Undead Dose").overrides.itemConsumeValue).toBe("1");
  });

  it("the Arcane Cannon gives each shot its area and half damage on a save", () => {
    const cannon = build(ItemEnrichers.ArcaneCannon);
    const activities: Record<string, any> = {
      acid: { type: "save", name: "Acid Jet", damage: { onSave: "" } },
      frost: { type: "save", name: "Frost Shot", damage: { onSave: "none" } },
      spray: { type: "save", name: "Poison Spray", damage: { onSave: "none" } },
    };
    cannon.override.func({ enricher: { data: { system: { activities } } } });
    expect(activities.acid.target.template).toMatchObject({ type: "line", size: "300", width: "5" });
    expect(activities.frost.target.template).toMatchObject({ type: "sphere", size: "30" });
    expect(activities.frost.range).toMatchObject({ value: "1200", units: "ft" });
    expect(activities.spray.target.template).toMatchObject({ type: "cone", size: "60" });
    expect(Object.values(activities).map((activity: any) => activity.damage.onSave)).toEqual(["half", "half", "half"]);
  });

  it("the Staff of Dunamancy casts its three spells for 2, 3 and 4 charges", async () => {
    const staff = build(ItemEnrichers.StaffOfDunamancy, { ddbParser: parser });
    expect(casts(staff.additionalActivities)).toEqual([]);
    const staffCasts = await parsedCasts(ItemEnrichers.StaffOfDunamancy, ["Fortune's Favor", "Pulse Wave", "Gravity Sinkhole"], { ddbParser: parser });
    expect(Object.values(staffCasts).map((cast: any) => cast.consumption.targets[0].value)).toEqual(["2", "3", "4"]);
    expect(named(staff.additionalActivities, "New Possibility").overrides.data.uses.recovery[0].period).toBe("dawn");
  });

  it("the Ring of Obscuring's fog cloud is a sphere on the wearer for 1 minute without concentration", async () => {
    const activities: Record<string, any> = { fog: { type: "cast", name: "Fog Cloud", consumption: { targets: [] } } };
    await build(ItemEnrichers.RingOfObscuring, { ddbParser: parser, data: { system: { activities } } }).cleanup();
    expect(activities.fog.target.template).toMatchObject({ type: "sphere", size: "20" });
    expect(activities.fog.duration).toMatchObject({ value: "1", units: "minute" });
    expect(activities.fog.spell.properties).toContain("concentration");
    expect(activities.fog.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
  });

  it("the Corpse Slayer's undead attack keeps the weapon damage and takes its damage type", () => {
    const slayer = build(ItemEnrichers.CorpseSlayer, { ddbParser: { parsingType: "weapon" } });
    expect(slayer.activity.additionalDamageIncludeBase).toBe(true);
    expect(slayer.effects[0].activityMatch).toBe(ItemEnrichers.CorpseSlayer.RESTRICTION);
    const activities: Record<string, any> = {
      attack: { type: "attack", duration: { units: "turn" }, damage: { parts: [] } },
      undead: { type: "attack", name: ItemEnrichers.CorpseSlayer.RESTRICTION, duration: { units: "turn" }, damage: { parts: [{ number: 1, denomination: 8, types: [] }] } },
    };
    slayer.override.func({ enricher: { data: { system: { damage: { base: { types: ["slashing"] } }, activities } } } });
    expect(activities.undead.name).toBe("Against Undead");
    expect(activities.undead.damage.parts[0].types).toEqual(["slashing"]);
    expect(activities.attack.duration.units).toBe("inst");
  });

  it("the per-weapon families keep a firearm's magazine and spend a shot on the undead attack", () => {
    class Firearm extends ItemEnrichers.CorpseSlayer {}
    const Composed = ItemEnrichers.CorpseSlayer.withFirearm(Firearm as any);
    const slayer = build(Composed as any, { ddbParser: { parsingType: "weapon" } });
    expect(slayer.activity.additionalDamageIncludeBase).toBe(true);
    expect(slayer.effects.filter((effect: any) => effect.name === "Corpse Slayer: Turning")).toHaveLength(2);
    const activities: Record<string, any> = {
      undead: { type: "attack", name: ItemEnrichers.CorpseSlayer.RESTRICTION, damage: { parts: [] }, consumption: { targets: [] } },
    };
    slayer.override.func({ enricher: { data: { system: { uses: { max: "50" }, damage: { base: { types: ["radiant"] } }, activities } } } });
    expect(activities.undead.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
    const death = build(ItemEnrichers.WeaponOfCertainDeath.withFirearm(ItemEnrichers.WeaponOfCertainDeath as any) as any);
    expect(death.effects.map((effect: any) => effect.name)).toContain("Certain Death");
  });

  it("the Weapon of Certain Death blocks healing until the start of the wielder's next turn", () => {
    const effect = build(ItemEnrichers.WeaponOfCertainDeath).effects[0];
    expect(effect.changes[0]).toMatchObject({ key: "system.traits.di.value", value: "healing" });
    expect(effect.options.expiry).toBe("sourceStart");
  });

  it("the staged artifacts raise their save DCs and add properties by stage", async () => {
    const dc = (Enricher: TEnricher, stage: string) => casts(staged(Enricher, stage).additionalActivities)
      .map((cast: any) => cast.build.spellOverride.challenge.save);
    expect(casts(staged(ItemEnrichers.BladeOfBrokenMirrors, " (Dormant)").additionalActivities)).toHaveLength(0);
    expect(dc(ItemEnrichers.BladeOfBrokenMirrors, " (Awakened)")).toEqual(["15", "15", "15", "15"]);
    expect(dc(ItemEnrichers.BladeOfBrokenMirrors, " (Exalted)")).toEqual(["17", "17", "17", "17"]);
    const wreathDC = async (stage: string) => {
      const { "Dominate Monster": cast } = await parsedCasts(ItemEnrichers.WreathOfThePrism, ["Dominate Monster"], {
        name: `Test Item${stage}`,
        ddbParser: { ...parser, originalName: `Test Item${stage}` },
      });
      return cast.spell.challenge.save;
    };
    expect(staged(ItemEnrichers.WreathOfThePrism, " (Dormant)").additionalActivities).toBeNull();
    expect(await wreathDC(" (Dormant)")).toBe("13");
    expect(await wreathDC("")).toBe("17");
    const venom = (stage: string) => named(staged(ItemEnrichers.SilkenSpite, stage).additionalActivities, "Spite Venom").build.saveOverride.dc.formula;
    expect([venom(" (Dormant)"), venom(" (Awakened)"), venom(" (Exalted)")]).toEqual(["13", "15", "17"]);
    expect(named(staged(ItemEnrichers.SilkenSpite, " (Exalted)").additionalActivities, "Shadow Step").init.type).toBe("teleport");
    expect(staged(ItemEnrichers.HideOfTheFeralGuardian, " (Awakened)").effects[0].changes[0]).toMatchObject({ key: "system.bonuses.mwak.attack", value: "2" });
    expect(named(staged(ItemEnrichers.Grovelthrash, " (Dormant)").additionalActivities, "Retaliation")).toBeUndefined();
    // its own once-per-dawn use: a munch that ships the spells clears the item's uses
    expect(named(staged(ItemEnrichers.Grovelthrash, " (Awakened)").additionalActivities, "Retaliation").overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(staged(ItemEnrichers.Grovelthrash, " (Awakened)").override.uses.max).toBe("");
  });

  it("Danoth's Visor builds x-ray vision and see invisibility only once awakened", () => {
    const dormant = staged(ItemEnrichers.DanothsVisor, " (Dormant)");
    expect(dormant.activity).toEqual({});
    expect(dormant.effects[0].tokenChanges).toEqual([]);
    const awakened = staged(ItemEnrichers.DanothsVisor, " (Awakened)");
    expect(awakened.activity).toMatchObject({ name: "X-Ray Vision", noConsumeTargets: true, addActivityConsume: true });
    expect(awakened.override.uses.max).toBe("");
    expect(awakened.effects[0].tokenChanges.map((change: any) => change.key)).toContain("token.detectionModes.seeInvisibility.range");
  });

  it("the Verminshroud bites and poisons only once exalted", () => {
    const dormant = staged(ItemEnrichers.Verminshroud, " (Dormant)");
    expect(named(dormant.additionalActivities, "Bite")).toBeUndefined();
    const exalted = staged(ItemEnrichers.Verminshroud, " (Exalted)");
    expect(named(exalted.additionalActivities, "Bite").overrides.data.attack).toMatchObject({ ability: "str", bonus: "", type: { classification: "unarmed" } });
    // dnd5e reads the attack's proficiency from the item, so the exalted record is marked proficient
    expect(exalted.override.data.system.proficient).toBe(1);
    expect(dormant.override.data).toBeUndefined();
    expect(named(exalted.additionalActivities, "Bite Venom").build.saveOverride.dc.formula).toBe("17");
    expect(exalted.effects.find((effect: any) => effect.activityMatch === "Bite Venom").statuses).toEqual(["Poisoned"]);
  });

  it("the awakened Infiltrator's Key is a weapon whose Transform enchants it into a +1 dagger", () => {
    const dormant = staged(ItemEnrichers.InfiltratorsKey, " (Dormant)");
    expect(dormant.documentStub).toBeNull();
    expect(dormant.effects.find((effect: any) => effect.name === "Dagger Form")).toBeUndefined();
    const awakened = staged(ItemEnrichers.InfiltratorsKey, " (Awakened)");
    expect(awakened.documentStub).toEqual({ documentType: "weapon", parsingType: "weapon", systemType: { value: "improv", baseItem: "" } });
    expect(awakened.type).toBe("attack");
    expect(named(awakened.additionalActivities, "Transform").overrides).toMatchObject({ activationType: "bonus", allowMagical: true, data: { enchant: { self: true } } });
    const form = awakened.effects.find((effect: any) => effect.name === "Dagger Form");
    expect(form).toMatchObject({ type: "enchant", activityMatch: "Transform" });
    const value = (key: string) => form.changes.filter((change: any) => change.key === key).map((change: any) => change.value);
    expect(value("activities[enchant].name")).toEqual(["Revert to Key"]);
    expect(value("system.type.baseItem")).toEqual(["dagger"]);
    expect(value("system.magicalBonus")).toEqual(["1"]);
    expect(value("system.properties")).toEqual(["mgc", "fin", "lgt", "thr", "ret"]);
    expect([value("system.range.value"), value("system.range.long")]).toEqual([["20"], ["60"]]);
  });
});

describe("Icewind Dale: Rime of the Frostmaiden item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init.name === name);
  const keys = (hint: any) => hint.tokenChanges.map((change: any) => [change.key, change.value]);

  it("spends item uses for the conjuring items, keeping a chest's last-charge roll instantaneous", () => {
    const chest = named(ItemEnrichers.Abracadabrus, "Test Chest");
    expect(chest.override.uses).toMatchObject({ max: "20", recovery: [{ period: "dawn", type: "formula", formula: "1d20" }] });
    expect(chest.additionalActivities[0].overrides.data).toMatchObject({ roll: { formula: "1d20" }, duration: { units: "inst" } });
    const cauldron = named(ItemEnrichers.CauldronOfPlenty, "Test Cauldron");
    expect(cauldron.activity).toMatchObject({ activationType: "minute", activationValue: 1, addItemConsume: true });
    expect(cauldron.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const stone = named(ItemEnrichers.OrcStone, "Test Stone");
    expect(stone.type).toBe("summon");
    expect(stone.activity.data.profiles).toEqual([{ name: "", count: "1" }]);
    expect(stone.override.uses).toMatchObject({ max: "3", recovery: [], autoDestroy: false });
  });

  it("the fishing hook spends its daily use on the conjuring, not on the thrown fish's save", () => {
    const hook = named(ItemEnrichers.HookOfFishersDelight, "Test Hook");
    expect(hook.type).toBe("utility");
    expect(hook.activity).toMatchObject({ addItemConsume: true, data: { roll: { formula: "1d20" } } });
    const extras = hook.additionalActivities;
    expect(activity(extras, "Hourly Roll").overrides).toMatchObject({ noConsumeTargets: true, data: { roll: { formula: "1d6" } } });
    expect(activity(extras, "Throw Yellow Fish").build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "15" } });
    expect(activity(extras, "Throw Yellow Fish").overrides.noConsumeTargets).toBe(true);
    expect(activity(extras, "Eat Gold Fish").overrides.targetCount).toBe(1);
    expect(activity(extras, "Eat Gold Fish").overrides.data.healing).toMatchObject({ number: 2, denomination: 10, types: ["temphp"] });
    expect(hook.effects[0]).toMatchObject({ statuses: ["Prone"], activityMatch: "Throw Yellow Fish" });
  });

  it("lights the tracking lantern on use and the psi crystal by its Intelligence band", () => {
    const lantern = named(ItemEnrichers.LanternOfTracking, "Test Lantern (Fey)");
    expect(lantern.activity).toMatchObject({ name: "Light", targetType: "self", rangeSelf: true });
    expect(lantern.effects[0].activityMatch).toBe("Light");
    expect(keys(lantern.effects[0]).slice(0, 2)).toEqual([["token.light.bright", "30"], ["token.light.dim", "60"]]);
    expect(named(ItemEnrichers.PsiCrystal, "Test Crystal").effects).toEqual([]);
    expect(keys(named(ItemEnrichers.PsiCrystal, "Test Crystal (Int 3-7)").effects[0])[0]).toEqual(["token.light.dim", "5"]);
    expect(keys(named(ItemEnrichers.PsiCrystal, "Test Crystal (Int 16+)").effects[0]).slice(0, 2)).toEqual([["token.light.bright", "15"], ["token.light.dim", "30"]]);
  });

  it("the comet scroll is a half-damage force save over a placed area, the tarrasque scroll a utility", () => {
    const comet = named(ItemEnrichers.ScrollOfTheComet, "Test Scroll");
    expect(comet.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 30, denomination: 10, types: ["force"] }] });
    expect(comet.activity.data.target.template).toMatchObject({ type: "sphere", size: "500" });
    const tarrasque = named(ItemEnrichers.ScrollOfTarrasqueSummoning, "Test Scroll");
    expect(tarrasque.type).toBe("utility");
    expect(tarrasque.activity).toMatchObject({ addItemConsume: true, data: { range: { value: "1", units: "mi" } } });
  });

  it("the amulet's reactivation is an Arcana check and the mythallar touch save keeps no area", () => {
    const amulet = named(ItemEnrichers.ShieldGuardianAmulet, "Test Amulet");
    expect(amulet.activity.data.check).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "20" } });
    const globe = named(ItemEnrichers.YthrynMythallar, "Test Globe");
    expect(globe.activity).toMatchObject({ noTemplate: true, targetType: "creature" });
    expect(globe.additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Move the Mythallar", "Recharge Item"]);
    expect(globe.activity.data).toMatchObject({ visibility: { requireMagic: false }, damage: { onSave: "half" } });
    expect(globe.effects.find((effect: any) => effect.name === "Ythryn Mythallar: Light").options).toMatchObject({ transfer: true, disabled: true });
    const undead = globe.effects.find((effect: any) => effect.name === "Ythryn Mythallar: Undead");
    expect(undead.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.save.disadvantage" });
    expect(undead.ac5eChanges[0].value).toContain("rollingActor.creatureType.includes('undead')");
  });

  it("the mythallar's Control Weather cast takes the 10-minute casting and a 50-mile range", async () => {
    const data: any = { name: "Test Globe", system: { activities: { cast: { type: "cast", name: "Control Weather" }, other: { type: "utility", name: "Recharge Item" } } } };
    const globe = build(ItemEnrichers.YthrynMythallar, { name: "Test Globe", data, ddbParser: { ...parser, originalName: "Test Globe" } });
    await globe.cleanup();
    expect(data.system.activities.cast.activation).toMatchObject({ type: "minute", value: 10, override: true });
    expect(data.system.activities.cast.activation.condition).toContain("need not be outdoors");
    expect(data.system.activities.cast.range).toMatchObject({ value: "50", units: "mi", override: true });
    expect(data.system.activities.cast.target).toMatchObject({ template: { type: "radius", size: "50", units: "mi" }, override: true });
    expect(data.system.activities.other.range).toBeUndefined();
  });
});

describe("Tasha's Cauldron of Everything item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init.name === name);
  const changeKeys = (hint: any) => hint.changes.map((change: any) => change.key);

  it("names the root absorbing tattoo's type generically and makes barrier tattoos unarmored AC formulas", () => {
    expect(named(ItemEnrichers.AbsorbingTattoo, "Test Tattoo, Fire").activity.activationCondition).toMatch(/^When you take fire damage/);
    expect(named(ItemEnrichers.AbsorbingTattoo, "Test Tattoo").activity.activationCondition).toMatch(/^When you take damage of the tattoo's type/);
    expect(named(ItemEnrichers.BarrierTattoo, "Test Tattoo").effects).toEqual([]);
    const rare = named(ItemEnrichers.BarrierTattoo, "Test Tattoo (Rare)").effects[0].changes[0];
    expect(rare).toMatchObject({ key: "system.attributes.ac.formulas", value: { formula: "15 + min(2, @abilities.dex.mod)", armored: false } });
    expect(named(ItemEnrichers.BarrierTattoo, "Test Tattoo (Very Rare)").effects[0].changes[0].value.formula).toBe("18");
  });

  it("times the tattoos' triggers: on-hit damage, a grapple with nothing on a save, and a free reshaping", () => {
    const fury = named(ItemEnrichers.BloodFuryTattoo, "Test Tattoo");
    expect(fury.activity).toMatchObject({ activationType: "special", addItemConsume: true });
    expect(fury.additionalActivities[0].build.activationOverride.type).toBe("reaction");
    const grasp = named(ItemEnrichers.CoilingGraspTattoo, "Test Tattoo");
    expect(grasp.addAutoAdditionalActivities).toBe(false);
    expect(grasp.activity.data.damage.onSave).toBe("none");
    expect(grasp.effects[0]).toMatchObject({ statuses: ["Grappled"], activityMatch: "Grasping Tendrils" });
    expect(named(ItemEnrichers.MasqueradeTattoo, "Test Tattoo").activity).toMatchObject({ activationType: "bonus", noConsumeTargets: true });
    expect(named(ItemEnrichers.ShadowfellBrandTattoo, "Test Tattoo").override.uses.recovery).toEqual([{ period: "dusk", type: "recoverAll", formula: "" }]);
  });

  it("gives the masquerade tattoo's disguise self cast its DC", async () => {
    const data: any = { name: "Test Tattoo", system: { activities: { cast: { type: "cast", name: "Disguise Self (Test Tattoo)" } } } };
    const tattoo = build(ItemEnrichers.MasqueradeTattoo, { name: "Test Tattoo", data, ddbParser: { ...parser, data, originalName: "Test Tattoo" } });
    await tattoo.cleanup();
    expect(data.system.activities.cast.spell.challenge).toMatchObject({ save: "13", override: true });
    expect(data.system.activities.cast.activation).toMatchObject({ type: "action", condition: "DC 13 to discern the disguise" });
  });

  it("makes Eldritch Maul a self effect for melee weapon damage and Ghostly Form an incorporeal effect", () => {
    const claw = named(ItemEnrichers.EldritchClawTattoo, "Test Tattoo");
    expect(claw.activity.data.restrictions.type).toBe("weapon");
    expect(claw.effects[0].options).toMatchObject({ durationSeconds: null, expiry: null });
    const maul = claw.effects.find((effect: any) => effect.name === "Eldritch Maul");
    expect(maul.changes[0]).toMatchObject({ key: "system.rolls.damage.mwak.bonus", value: "1d6[force]" });
    expect(activity(claw.additionalActivities, "Eldritch Maul").overrides).toMatchObject({ addItemConsume: true, noeffect: false });
    expect(maul.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.range", value: "reach=15; actionType.mwak" });
    const step = named(ItemEnrichers.GhostStepTattoo, "Test Tattoo");
    expect(changeKeys(step.effects[0])).toEqual([
      "system.traits.dr.value", "system.traits.dr.value", "system.traits.dr.value",
      "system.traits.dr.bypasses", "system.traits.ci.value", "system.traits.ci.value",
    ]);
    expect(step.effects[0].changes.slice(-2).map((change: any) => change.value)).toEqual(["grappled", "restrained"]);
    expect(step.effects[0].options).toMatchObject({ expiry: "sourceEnd" });
  });

  it("builds each essence shard's property and rolls for the essence on the roots", () => {
    expect(named(ItemEnrichers.ElementalEssenceShard, "Test Shard").activity.data.roll).toMatchObject({ formula: "1d4" });
    expect(named(ItemEnrichers.OuterEssenceShard, "Test Shard").activity.data.roll).toMatchObject({ formula: "1d4" });
    const water = named(ItemEnrichers.ElementalEssenceShard, "Test Shard, Water");
    expect(water.type).toBe("save");
    expect(water.activity.data.damage).toMatchObject({ onSave: "full", parts: [{ number: 2, denomination: 6, types: ["cold"] }] });
    expect(water.activity.data.target).toMatchObject({ affects: { choice: true }, template: { type: "radius", size: "10" } });
    expect(water.effects[0].statuses).toEqual(["Prone"]);
    const earth = named(ItemEnrichers.ElementalEssenceShard, "Test Shard, Earth");
    expect(earth.effects.length).toBeGreaterThan(10);
    expect(earth.effects.every((effect: any) => effect.activityMatch === "Earth")).toBe(true);
    expect(named(ItemEnrichers.OuterEssenceShard, "Test Shard, Good").activity.data.healing).toMatchObject({ number: 3, denomination: 6, types: ["temphp"] });
    const chaotic = named(ItemEnrichers.OuterEssenceShard, "Test Shard, Chaotic").effects[0];
    expect(changeKeys(chaotic)).toContain("system.rolls.attack.mode");
    expect(changeKeys(chaotic)).toContain("system.abilities.wis.check.roll.mode");
    expect(named(ItemEnrichers.ShadowfellShard, "Test Shard").effects).toHaveLength(6);
    expect(named(ItemEnrichers.FarRealmShard, "Test Shard").effects[0].statuses).toEqual(["Frightened"]);
    expect(named(ItemEnrichers.AstralShard, "Test Shard").type).toBe("teleport");
    expect(named(ItemEnrichers.OuterEssenceShard, "Test Shard, Chaotic").effects[0].options).toMatchObject({ expiry: "sourceStart" });
    expect(activity(named(ItemEnrichers.FeywildShard, "Test Shard").additionalActivities, "Wild Magic Surge (Wild Magic Sorcerer)").overrides.noConsumeTargets).toBe(true);
  });

  it("casts the artifacts' spells at their DCs and charges and keeps Containment on its own daily use", async () => {
    const crook = named(ItemEnrichers.CrookOfRao, "Test Crook");
    expect(crook.activity).toMatchObject({ activationType: "minute", activationValue: 10, noConsumeTargets: true });
    expect(activity(crook.additionalActivities, "Aura of Life")).toBeUndefined();
    const { "Aura of Life": aura } = await parsedCasts(ItemEnrichers.CrookOfRao, ["Aura of Life"], { name: "Test Crook", ddbParser: { ...parser, originalName: "Test Crook" } });
    expect(aura.consumption.targets).toMatchObject([{ type: "itemUses", value: "2" }]);
    expect(aura.spell.challenge).toMatchObject({ save: "18", override: true });
    const lyre = named(ItemEnrichers.LyreOfBuilding, "Test Lyre");
    expect(lyre.additionalActivities).toBeNull();
    const deck = named(ItemEnrichers.LubasTarokkaOfSouls, "Test Deck");
    expect(deck.override.uses).toMatchObject({ max: "2" });
    expect(deck.effects.map((effect: any) => effect.name)).toEqual(["Weal", "Woe"]);
    expect(deck.effects[1].options).toMatchObject({ durationSeconds: 3600 });
    expect(changeKeys(deck.effects[1])).toEqual(expect.arrayContaining(["system.attributes.death.roll.mode", "system.attributes.concentration.roll.mode"]));
    const book = named(ItemEnrichers.DemonomiconOfIggwilv, "Test Book");
    expect(book.activity).toMatchObject({ noConsumeTargets: true, addActivityConsume: true, data: { uses: { max: "1" } } });
    expect(activity(book.additionalActivities, "Possession").build.activationOverride.type).toBe("longRest");
    expect(activity(book.additionalActivities, "Tasha's Hideous Laughter")).toBeUndefined();
    const { "Tasha's Hideous Laughter": laughter } = await parsedCasts(ItemEnrichers.DemonomiconOfIggwilv, ["Tasha's Hideous Laughter"], { name: "Test Book", ddbParser: { ...parser, originalName: "Test Book" } });
    expect(laughter.consumption.targets).toEqual([]);
    const binding = activity(book.additionalActivities, "Ensnarement: Planar Binding");
    expect(binding.build.spellOverride.level).toBe(9);
    expect(binding.overrides.data.consumption).toMatchObject({ scaling: { allowed: true, max: "4" }, targets: [{ type: "spellSlots", target: "5", scaling: { mode: "" } }] });
    expect(binding.build.generateActivation).toBe(false);
    expect(binding.init.id).not.toBe(activity(book.additionalActivities, "Planar Binding").init.id);
  });

  it("re-times the casts DDB ships: the deck's and lyre's as daily uses, the crook's on its charges", async () => {
    const shipped = (spells: string[], targets: any[]) => Object.fromEntries(spells.map((spell, i) => [`cast${i}`, {
      type: "cast", name: `${spell} (Test)`, consumption: { targets: [...targets] }, uses: { spent: 0, max: "", recovery: [] },
    }]));
    const run = async (Enricher: TEnricher, activities: any) => {
      const data: any = { name: "Test", system: { activities } };
      await build(Enricher, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
      return Object.values(data.system.activities) as any[];
    };
    const deck = await run(ItemEnrichers.LubasTarokkaOfSouls, shipped(["Detect Magic", "Scrying"], [{ type: "itemUses", target: "", value: "1" }]));
    expect(deck.map((cast) => [cast.consumption.targets[0].type, cast.uses.max, cast.spell.challenge.save])).toEqual([["activityUses", "1", "18"], ["activityUses", "1", "18"]]);
    const lyre = await run(ItemEnrichers.LyreOfBuilding, shipped(["Mending", "Passwall"], [{ type: "itemUses", target: "", value: "1" }]));
    expect(lyre.map((cast) => cast.consumption.targets.map((target: any) => target.type))).toEqual([[], ["activityUses"]]);
    expect(lyre.map((cast) => cast.activation)).toEqual([
      { type: "action", value: 1, condition: "", override: true }, { type: "action", value: 1, condition: "", override: true },
    ]);
    const crook = await run(ItemEnrichers.CrookOfRao, shipped(["Mass Cure Wounds"], []));
    expect(crook[0].consumption.targets[0]).toMatchObject({ type: "itemUses", value: "3" });
    expect(crook[0].spell.challenge).toMatchObject({ save: "18", override: true });
    const book = await run(ItemEnrichers.DemonomiconOfIggwilv, {
      ens: { type: "cast", name: "Ensnarement: Planar Binding", consumption: { targets: [] }, spell: { properties: ["vocal", "somatic", "material"] } },
    });
    expect(book[0].spell.properties).toEqual([]);
  });

  it("halves the servant's self-destruct on a save and charms only from Ghost in the Machine", () => {
    const servant = named(ItemEnrichers.MightyServantOfLeuko, "Test Servant");
    const destruct = activity(servant.additionalActivities, "Self-Destruct");
    expect(destruct.overrides.data.damage.onSave).toBe("half");
    expect(destruct.build.damageParts.map((part: any) => part.types[0])).toEqual(["force", "lightning", "thunder"]);
    expect(destruct.overrides.noeffect).toBe(true);
    expect(servant.effects[0]).toMatchObject({ statuses: ["Charmed"], activityMatch: "Ghost in the Machine" });
  });

  it("spends the foci's daily uses and words the spellbook study by school", () => {
    expect(named(ItemEnrichers.BloodwellVial, "Test Vial").activity.additionalConsumptionTargets)
      .toEqual([{ type: "itemUses", target: "feat:sorcery-points", value: "-5" }]);
    expect(named(ItemEnrichers.HeartWeaversPrimer, "Test Book").additionalActivities[0].overrides.activationCondition)
      .toContain("with an enchantment spell");
    expect(named(ItemEnrichers.CrystallineChronicle, "Test Crystal").additionalActivities[0].overrides.activationCondition)
      .toContain("with another spell");
    const amulet: any = { name: "Test Amulet", system: { properties: ["mgc"] } };
    named(ItemEnrichers.AmuletOfTheDevout, "Test Amulet").override.func({ enricher: { data: amulet } });
    expect(amulet.system.properties).toEqual(["mgc", "foc"]);
  });
});

describe("Candlekeep Mysteries item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init.name === name);
  const shipped = (spell: string, targets: any[]) => ({
    cast: { type: "cast", name: `${spell} (Test)`, consumption: { targets: [...targets] }, uses: { spent: 0, max: "", recovery: [] } },
  });
  const run = async (Enricher: TEnricher, activities: any) => {
    const data: any = { name: "Test", system: { activities } };
    await build(Enricher, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
    return data.system.activities.cast;
  };

  it("re-times the casts: free at-will casts, and daily ones on the item's use as a bonus action", async () => {
    const globe = await run(ItemEnrichers.CrackedDriftglobe, shipped("Light", [{ type: "itemUses", target: "", value: "1" }]));
    expect(globe.consumption.targets).toEqual([]);
    expect(globe.range).toMatchObject({ value: "60", units: "ft", override: true });
    expect(globe.target.affects).toMatchObject({ type: "object", count: "1" });
    const ring = await run(ItemEnrichers.StonkysRing, shipped("Telekinesis", [{ type: "activityUses", target: "", value: "1" }]));
    expect(ring.consumption.targets).toEqual([]);
    expect(ring.target).toMatchObject({ affects: { type: "object", count: "1" }, override: true });
    expect(named(ItemEnrichers.CrackedDriftglobe, "Test Globe").effects[0]).toMatchObject({ options: { transfer: true, disabled: true } });
    const mirror = await run(ItemEnrichers.Radiance, shipped("Enhance Ability", []));
    expect(mirror.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
    expect(mirror.activation).toMatchObject({ type: "bonus", override: true });
    expect(mirror.target.affects.type).toBe("self");
    const helm = await run(ItemEnrichers.WatchfulHelm, shipped("See Invisibility", []));
    expect(helm.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
    expect(helm.activation).toMatchObject({ type: "bonus", override: true });
    expect(named(ItemEnrichers.WatchfulHelm, "Test Helm").effects).toMatchObject([{ name: "Watchful Helm: Sight", ac5eOnly: true }]);
    expect(named(ItemEnrichers.Radiance, "Test Mirror").override.uses).toMatchObject({ max: "1" });
    expect(named(ItemEnrichers.Radiance, "Test Mirror").effects[0].options).toMatchObject({ transfer: true, disabled: true });
  });

  it("splits the gloves' choice after the force damage into a heal and an Advantage effect", () => {
    const gloves = named(ItemEnrichers.GlovesOfSoulCatching, "Test Gloves");
    expect(gloves.activity.data.damage.parts).toMatchObject([{ number: 2, denomination: 10, types: ["force"] }]);
    expect(activity(gloves.additionalActivities, "Soul Catching: Regain Hit Points").build.healingPart.custom.formula).toBe("0");
    expect(gloves.activity.allowCritical).toBe(true);
    expect(gloves.effects[0]).toMatchObject({ ac5eOnly: true, activityMatch: "Soul Catching: Advantage" });
    expect(gloves.effects[0].ac5eChanges.map((change: any) => change.value)).toEqual(Array(3).fill("optin; once; name=Soul Catching"));
    const advantage = gloves.effects[1];
    expect(advantage).toMatchObject({ ac5eNever: true, activityMatch: "Soul Catching: Advantage", options: { transfer: false, expiry: "sourceEnd" } });
    expect(advantage.changes.map((change: any) => change.key)).toEqual(expect.arrayContaining([
      "system.rolls.attack.mode", "system.abilities.int.check.roll.mode", "system.abilities.dex.save.roll.mode",
    ]));
  });

  it("studies the nether scroll without using it up and applies its benefits once", () => {
    const scroll = named(ItemEnrichers.NetherScrollOfAzumar, "Test Scroll");
    expect(scroll.clearAutoEffects).toBe(true);
    expect(scroll.override.uses).toMatchObject({ max: "", autoDestroy: false });
    const check = activity(scroll.additionalActivities, "Understand the Scroll");
    expect(check.build.checkOverride).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "25" } });
    expect(check.build.activationOverride).toMatchObject({ type: "day", value: 30 });
    expect(scroll.effects[0]).toMatchObject({ activityMatch: "Gain Benefits", options: { transfer: false } });
    expect(scroll.effects[0].changes[0]).toMatchObject({ key: "system.abilities.int.max", type: "upgrade", value: "22" });
    expect(scroll.effects[0].changes[1]).toMatchObject({ key: "system.abilities.int.value", value: "2<=22", priority: 2 });
  });

  it("spends the staff's charges on Altered Outcome and gives 1d6 back after the last charge", () => {
    const staff = named(ItemEnrichers.StaffOfFate, "Test Staff");
    expect(activity(staff.additionalActivities, "Altered Outcome").overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", noeffect: false });
    expect(activity(staff.additionalActivities, "Altered Outcome").overrides.data.roll).toBeUndefined();
    expect(activity(staff.additionalActivities, "Regain Charges").overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-min(1d6, @item.uses.spent)" });
    expect(staff.activity.data.duration).toMatchObject({ units: "inst" });
    expect(staff.effects[0].ac5eChanges[1].value).toBe("bonus=1d4; once; optin; name=Altered Outcome");
    expect(staff.effects[0].options).toMatchObject({ expiry: "sourceStart" });
    expect(staff.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.bonus", value: "bonus=1d4; once; optin; name=Altered Outcome" });
    expect(named(ItemEnrichers.OrcusFigurine, "Test Figurine").activity).toMatchObject({ activationType: "hour", activationValue: 1 });
  });
});

describe("Van Richten's Guide and The Wild Beyond the Witchlight item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name || entry.overrides?.name === name);
  const names = (activities: any[]) => activities.map((entry) => entry.init?.name ?? entry.overrides?.name);

  it("types each chromatic rose by color and offers every type on the root", () => {
    const red = named(ItemEnrichers.ChromaticRose, "Red Test Rose");
    expect(red.type).toBe("save");
    expect(red.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 3, denomination: 10, types: ["fire"] }] });
    expect(red.activity.data.target.template).toMatchObject({ type: "cone", size: "20" });
    expect(red.override.uses).toMatchObject({ max: "1", autoDestroy: false });
    expect(named(ItemEnrichers.ChromaticRose, "Test Rose").activity.data.damage.parts[0].types).toEqual(["acid", "lightning", "poison", "fire", "cold"]);
    expect(red.clearAutoEffects).toBe(true);
    expect(red.effects[0].changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "fire", conditions: JSON.stringify({ k: "item.uses.spent", o: "exact", v: 0 }) });
    expect(named(ItemEnrichers.ChromaticRose, "Test Rose").effects).toEqual([]);
  });

  it("builds each cauldron form's properties on their own uses", () => {
    const gold = named(ItemEnrichers.IggwilvsCauldron, "Test Cauldron (Gold)");
    expect(names(gold.additionalActivities)).toEqual(["Hearty Stew", "Fortifying Elixir", "Scrying Focus", "Broom of Flying"]);
    expect(activity(gold.additionalActivities, "Fortifying Elixir").build.healingPart).toMatchObject({ bonus: "10", types: ["temphp"] });
    const iron = named(ItemEnrichers.IggwilvsCauldron, "Test Cauldron (Iron)");
    expect(names(iron.additionalActivities)).toEqual(["Scream for Bats", "Blood Sleep", "Wand of Polymorph", "Freeze Time"]);
    expect(activity(iron.additionalActivities, "Wand of Polymorph").overrides).toMatchObject({ activityConsumeValue: "8", data: { uses: { max: "8" } } });
    expect(named(ItemEnrichers.IggwilvsCauldron, "Test Cauldron").additionalActivities).toHaveLength(8);
    expect(iron.override.uses.max).toBe("");
    expect(iron.effects.map((effect: any) => effect.name)).toEqual(["Decrepit", "Blood Sleep: Unconscious", "Frozen in Time"]);
    expect(iron.effects[0].changes.filter((change: any) => change.key.includes("senses")).map((change: any) => [change.key.split(".").pop(), change.priority]))
      .toEqual([["blindsight", 50], ["darkvision", 50], ["truesight", 50]]);
    expect(iron.effects[2].changes).toEqual(expect.arrayContaining([expect.objectContaining({ key: "system.traits.di.value", value: "ALL" })]));
    expect(iron.effects[1].daeSpecialDurations).toEqual(["isDamaged"]);
    expect(iron.effects[0].tokenChanges.map((change: any) => change.key)).toEqual(["token.sight.range", "token.detectionModes.lightPerception.range", "token.detectionModes.basicSight.range",
      "token.detectionModes.seeInvisibility.range", "token.detectionModes.seeAll.range", "token.detectionModes.blindsight.range"]);
  });

  it("makes the necklace's curse a transform, Nepenthe a Holy Avenger aura, and the vorpal greatsword a Charisma attack", () => {
    expect(named(ItemEnrichers.HarkonsBite, "Test Necklace").type).toBe("transform");
    expect(named(ItemEnrichers.Nepenthe, "Test Sword").effects[0].name).toBe("Nepenthe Aura");
    expect(named(ItemEnrichers.HolyAvenger, "Test Sword").effects[0].name).toBe("Holy Avenger Aura");
    expect(named(ItemEnrichers.SnickerSnack, "Test Sword").additionalActivities[0]).toMatchObject({ duplicate: true, overrides: { data: { attack: { ability: "cha" }, visibility: { requireMagic: true } } } });
    expect(named(ItemEnrichers.HarkonsBite, "Test Necklace").activity.data.visibility).toEqual({ requireMagic: false });
    const necklace = named(ItemEnrichers.HarkonsBite, "Test Necklace");
    expect(necklace.clearAutoEffects).toBe(true);
    expect(necklace.effects[0]).toMatchObject({ activityMatch: "Wear the Necklace", options: { transfer: false } });
    expect(necklace.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: false });
    expect(Object.values(ItemEnrichers.HarkonsBite.FALLBACK_FORMS)).toEqual(["Compendium.dnd5e.monsters.Actor.7tRhrxuknTpHpYcA", "Compendium.dnd5e.actors24.Actor.mmWerewolf000000"]);
    const watch = named(ItemEnrichers.WitchlightWatch, "Test Watch");
    expect(watch.effects[0]).toMatchObject({ activityMatch: "Open the Watch", options: { transfer: false } });
    expect(activity(watch.additionalActivities, "Open the Watch").overrides.data.visibility).toEqual({ requireMagic: false });
    expect(necklace.effects[0].data).toEqual({ _id: "ddbHarkonsBiteFx" });
    expect(named(ItemEnrichers.Nepenthe, "Test Sword").effects[0].options.description).toContain("within Nepenthe's aura");
    expect(named(ItemEnrichers.Nepenthe, "Test Sword").ac5eSaveCondition).toBe("isSpell || isMagical");
    expect(named(ItemEnrichers.HolyAvenger, "Test Sword").ac5eSaveCondition).toBe("isSpell");
    const pad = named(ItemEnrichers.BobbingLilyPad, "Test Pad").effects[0];
    expect(pad.options.disabled).toBe(true);
    expect(pad.changes.filter((change: any) => change.type === "override").map((change: any) => change.key.split(".").pop()))
      .toEqual(["walk", "fly", "swim", "bonus", "multiplier", "hover"]);
    expect(named(ItemEnrichers.HolyAvenger, "Test Sword").effects[0].options.description).toContain("within the Holy Avenger's aura");
    expect(named(ItemEnrichers.WoodcuttersAxe, "Test Axe").activity.additionalDamageIncludeBase).toBe(true);
  });

  it("spends the potion's Advantage on one roll and keeps the roll modes as the fallback", () => {
    const potion = named(ItemEnrichers.PotionOfAdvantage, "Test Potion");
    expect(potion.clearAutoEffects).toBe(true);
    expect(potion.effects[0]).toMatchObject({ ac5eOnly: true, options: { durationSeconds: 3600 } });
    expect(potion.effects[1]).toMatchObject({ ac5eNever: true });
  });

  it("re-times the sword's and the watch's casts", async () => {
    const run = async (Enricher: TEnricher, activities: any) => {
      const data: any = { name: "Test", system: { activities } };
      await build(Enricher, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
      return Object.values(data.system.activities) as any[];
    };
    const cast = (spell: string) => ({ type: "cast", name: `${spell} (Test)`, consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] }, uses: { spent: 0, max: "", recovery: [] } });
    const [revivify] = await run(ItemEnrichers.Steel, { a: cast("Revivify") });
    expect(revivify.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
    expect(revivify.activation).toMatchObject({ type: "action", override: true });
    const watch = await run(ItemEnrichers.WitchlightWatch, { a: cast("Fire Bolt"), b: cast("Invisibility") });
    expect(watch.map((entry) => [entry.consumption.targets.length, entry.spell.ability])).toEqual([[0, "int"], [0, "int"]]);
  });
});

describe("Strixhaven: A Curriculum of Chaos item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);

  it("spends a primer charge on its two skills, with an AC5e opt-in scoped to them", () => {
    const primer = named(ItemEnrichers.PrismariPrimer, "Test Primer");
    expect(primer.clearAutoEffects).toBe(true);
    expect(primer.activity).toMatchObject({ addItemConsume: true, data: { roll: { formula: "1d4" } } });
    expect(primer.effects[0].ac5eChanges[0].value).toContain("(skill.acr && ability.dex) || (skill.prf && ability.cha)");
    expect(named(ItemEnrichers.LoreholdPrimer, "Test Primer").activity.activationCondition).toMatch(/^When you make an Intelligence/);
    expect(activity(primer.additionalActivities, "Study the Primer").build.activationOverride.type).toBe("longRest");
    expect(activity(primer.additionalActivities, "Cast the Studied Spell").overrides.data.uses.recovery[0].period).toBe("lr");
    expect(named(ItemEnrichers.QuandrixPrimer, "Test Primer").override).toEqual({ retainActivityUseSpent: ["Cast the Studied Spell"] });
  });

  it("fixes the thrown consumables' damage and areas", () => {
    const munition = named(ItemEnrichers.CatapultMunition, "Test Munition");
    expect(munition.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 10, denomination: 6, types: ["fire"] }] });
    expect(munition.activity.data.target.template).toMatchObject({ type: "sphere", size: "15" });
    expect(munition.override).toMatchObject({ spendOwnQuantity: true, trackingEffect: false });
    const doom = named(ItemEnrichers.AlchemistsDoom, "Test Flask");
    expect(doom.type).toBe("attack");
    const data: any = { system: { activities: { a: { type: "damage", damage: { parts: [{ number: 2 }, { number: 2 }] } } } } };
    doom.override.func({ enricher: { data } });
    expect(data.system.activities.a.damage.parts).toHaveLength(1);
    expect(data.system.activities.a.range).toMatchObject({ units: "spec" });
    expect(doom.activity.targetType).toBe("creatureOrObject");
    expect(doom.effects[0].midiChanges[0]).toMatchObject({
      key: "flags.midi-qol.OverTime",
      value: "turn=start,damageRoll=2d6,damageType=fire,label=Alchemist's Doom: Burning,actionSave=roll,rollType=check,saveAbility=dex,saveDC=10,allowIncapacitated=true,killAnim=true",
    });
  });

  it("re-times the charm's disguise to sunset and curses on the orb's touch", async () => {
    const data: any = { name: "Test", system: { activities: { cast: { type: "cast", name: "Disguise Self (Test)", consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.MasqueCharm, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
    expect(data.system.activities.cast.consumption.targets[0]).toMatchObject({ type: "itemUses", value: "1" });
    expect(named(ItemEnrichers.MasqueCharm, "Test Charm").override.uses.recovery).toEqual([{ period: "dusk", type: "recoverAll", formula: "" }]);
    expect(named(ItemEnrichers.CuddlyStrixhavenMascot, "Test Toy").override.uses).toMatchObject({ max: "1", recovery: [{ period: "lr" }] });
    expect(activity(named(ItemEnrichers.CuddlyStrixhavenMascot, "Test Toy").additionalActivities, "Fight Off Fear").overrides).toMatchObject({ addItemConsume: true });
    expect(named(ItemEnrichers.CuddlyStrixhavenMascot, "Test Toy").effects[0].ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value: "optin; riderStatuses.frightened || rollingActor.statuses.frightened; name=Fight Off Fear; description=A save to avoid or end the frightened condition",
    });
    expect(data.system.activities.cast.activation).toMatchObject({ type: "action", override: true });
    const sixHours: any = Object.values(data.system.activities).find((entry: any) => entry.name === "Disguise Self (6 Hours)");
    expect(sixHours).toMatchObject({ type: "cast", duration: { value: "6", units: "hour", override: true }, consumption: { targets: [{ type: "itemUses", value: "1" }] } });
    expect(sixHours.spell.spellbook).toBe(false);
    expect(sixHours.activation.condition).toMatch(/^Extend the Disguised effect to 6 hours by hand/);
    const elixir = named(ItemEnrichers.MurgaxorsElixirOfLife, "Test Elixir");
    expect(elixir.activity).toMatchObject({ name: "Drink", targetType: "self" });
    expect(elixir.additionalActivities[0]).toMatchObject({ duplicate: true, overrides: { name: "Administer", targetType: "creature" } });
    expect(named(ItemEnrichers.MurgaxorsOrb, "Test Orb").effects[0]).toMatchObject({ statuses: ["Cursed"], activityMatch: "Cursing Touch" });
    expect(named(ItemEnrichers.MurgaxorsElixirOfLife, "Test Elixir").effects[0].options.durationSeconds).toBe(86400);
    expect(named(ItemEnrichers.StrixhavenPennant, "Test Pennant").effects[0].tokenChanges.map((change: any) => change.value)).toEqual(["10", "20"]);
  });
});

describe("Fizban's Treasury of Dragons item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);

  it("makes the lodestone's flight an activity and drops DDB's carried flying speed", async () => {
    const stone = named(ItemEnrichers.AmethystLodestone, "Test Stone");
    expect(stone.activity).toMatchObject({ name: "Gravitational Thrust", activationType: "action" });
    expect(activity(stone.additionalActivities, "Reverse Gravity")).toBeUndefined();
    const { "Reverse Gravity": reverse } = await parsedCasts(ItemEnrichers.AmethystLodestone, ["Reverse Gravity"], { name: "Test Stone", ddbParser: { ...parser, originalName: "Test Stone" } });
    expect(reverse.consumption.targets).toMatchObject([{ type: "itemUses", value: "3" }]);
    expect(reverse.spell.challenge).toMatchObject({ save: "18", override: true });
    const data: any = { name: "Test Stone", effects: [{ name: "Test Stone", system: { changes: [{ key: "system.attributes.movement.speeds.fly" }, { key: "system.abilities.str.save.roll.mode" }] } }] };
    stone.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.abilities.str.save.roll.mode"]);
    expect(stone.effects[0]).toMatchObject({ activityMatch: "Flight", options: { durationSeconds: 600 } });
  });

  it("spends the belt's daily use and gives back ki by the Martial Arts die", () => {
    // a 2014 Monk's Ki; with no Monk the world's rules decide (the mock reads modern)
    const belt = build(ItemEnrichers.DragonhideBelt, {
      name: "Test Belt, +2", is2014: true, character: { classes: [{ definition: { name: "Monk", sources: [{ sourceId: 1, sourceType: 1 }] } }] },
      ddbParser: { ...parser, originalName: "Test Belt, +2" },
    });
    expect(belt.bonus).toBe("2");
    expect(belt.activity.name).toBe("Regain Ki");
    expect(belt.activity.additionalConsumptionTargets).toEqual([{ type: "itemUses", target: "feat:monks-focus", value: "-(@scale.monk.die)" }]);
    expect(belt.override).toMatchObject({ replaceActivityUses: true, uses: { max: "1" } });
    expect(belt.additionalActivities).toBeNull();
  });

  it("builds the scarf's three scales, the buckler's free retort and the crystal blade's light", () => {
    const scarf = named(ItemEnrichers.PlatinumScarf, "Test Scarf");
    expect(scarf.activity.data.healing).toMatchObject({ number: 10, denomination: 4 });
    expect(scarf.effects[0].changes.map((change: any) => change.key)).toEqual(["system.attributes.ac.bonus", "system.traits.di.value"]);
    expect(scarf.override.uses.max).toBe("3");
    const buckler = named(ItemEnrichers.SapphireBuckler, "Test Shield");
    expect(buckler.activity).toMatchObject({ activationType: "reaction", noConsumeTargets: true });
    const blade = build(ItemEnrichers.CrystalBlade, { name: "Test Sword", ddbParser: { ...parser, data: { type: "weapon", system: {} }, originalName: "Test Sword" } });
    expect(blade.effects.map((effect: any) => effect.activityMatch)).toEqual(["Shine", "Shine"]);
    expect(activity(blade.additionalActivities, "Crystal Vitality").build.healingPart.custom.formula).toBe("0");
  });

  it("strips the annihilator's ammunition and casts at DC 18, and the pen drops only the material", async () => {
    const gun = named(ItemEnrichers.TopazAnnihilator, "Test Gun");
    const data: any = { system: { properties: ["two", "amm", "mgc"], ammunition: { type: "firearmBullet" } } };
    gun.override.func({ enricher: { data } });
    expect(data.system).toMatchObject({ properties: ["two", "mgc"], ammunition: { type: "" } });
    const pen: any = { name: "Test", system: { activities: { cast: { type: "cast", name: "Illusory Script (Test)", consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.EmeraldPen, { name: "Test", data: pen, ddbParser: { ...parser, data: pen, originalName: "Test" } }).cleanup();
    expect(pen.system.activities.cast.spell.properties).toEqual(["material"]);
    expect(gun.additionalActivities).toBeNull();
    const { Disintegrate: disintegrate } = await parsedCasts(ItemEnrichers.TopazAnnihilator, ["Disintegrate"], { name: "Test Gun", ddbParser: { ...parser, originalName: "Test Gun" } });
    expect(disintegrate.spell.challenge).toMatchObject({ save: "18", override: true });
  });

  it("offers the potion a dragon picker, the hammer proficiency, and the belt the 2024 focus", () => {
    const potion = named(ItemEnrichers.PotionOfDragonsMajesty, "Test Potion");
    expect(potion.activity.data.profiles).toMatchObject([{ cr: "17", types: ["dragon"], sizes: ["huge"] }]);
    expect(potion.activity.data.settings.effects).toEqual(["origin", "otherOrigin", "spell"]);
    const scarf = named(ItemEnrichers.PlatinumScarf, "Test Scarf");
    expect(activity(scarf.additionalActivities, "Hammer Attack").overrides.data.attack.bonus).toBe("@attributes.prof");
    expect(activity(scarf.additionalActivities, "Hammer Throw").overrides.data).toMatchObject({ attack: { type: { value: "ranged" } }, range: { value: "20", special: "Long range 60 feet" } });
    expect(named(ItemEnrichers.GoldCanaryFigurineOfWondrousPower, "Test Figurine").override).toEqual({ retainActivityUseSpent: ["Gold Dragon Form"] });
    expect(activity(scarf.additionalActivities, "Hammer vs Chromatic Dragon").overrides.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 4, types: ["radiant"] });
    const root: any = build(ItemEnrichers.CrystalBlade, { name: "Test Root", ddbParser: { ...parser, data: { type: "consumable", system: {} }, originalName: "Test Root" } });
    expect([root.additionalActivities, root.effects]).toEqual([[], []]);
    const belt2024 = build(ItemEnrichers.DragonhideBelt, { name: "Test Belt, +1", is2014: false, ddbParser: { ...parser, originalName: "Test Belt, +1" } });
    // no Monk on the parse (a munch; the mock world reads modern): one activity, Ki and Focus share "monks-focus"
    expect(belt2024.activity).toMatchObject({ name: "Regain Focus Points", additionalConsumptionTargets: [{ target: "feat:monks-focus" }] });
    expect(belt2024.additionalActivities).toBeNull();
    const monk = (sourceId: number) => ({ classes: [{ definition: { name: "Monk", sources: [{ sourceId, sourceType: 1 }] } }] });
    expect(build(ItemEnrichers.DragonhideBelt, { name: "Test Belt, +1", is2014: true, character: monk(145), ddbParser: { ...parser, originalName: "Test Belt, +1" } }).forKi).toBe(false);
    expect(build(ItemEnrichers.DragonhideBelt, { name: "Test Belt, +1", is2014: false, character: monk(1), ddbParser: { ...parser, originalName: "Test Belt, +1" } }).forKi).toBe(true);
    const scarfData: any = { system: { proficient: null } };
    named(ItemEnrichers.PlatinumScarf, "Test Scarf").override.func({ enricher: { data: scarfData } });
    expect(scarfData.system.proficient).toBe(0);
    expect(named(ItemEnrichers.RubyWeaveGem, "Test Gem").activity).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "3" });
    expect(activity(named(ItemEnrichers.GoldCanaryFigurineOfWondrousPower, "Test Figurine").additionalActivities, "Gold Dragon Form").overrides).toMatchObject({ targetType: "space", data: { uses: { max: "1" } } });
  });
});

describe("Call of the Netherdeep item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const withType = (Enricher: TEnricher, name: string, type: string, system: any = {}) => build(Enricher, { name, ddbParser: { ...parser, data: { type, system }, originalName: name } });
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });

  it("gives every ruidium record its corruption save at the right DC and trigger", () => {
    const sword = withType(ItemEnrichers.Ruidium, "Test Ruidium Longsword", "weapon");
    expect(sword.type).toBeNull();
    expect(sword.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "20" } });
    const plate = withType(ItemEnrichers.Ruidium, "Test Ruidium Plate", "equipment", { type: { value: "heavy" } });
    expect(plate.activity).toMatchObject({ name: "Ruidium Corruption", data: { save: { dc: { formula: "15" } } } });
    expect(plate.additionalActivities).toEqual([]);
    const shield = withType(ItemEnrichers.Ruidium, "Test Ruidium Bulwark", "equipment", { type: { value: "shield" } });
    expect(shield.activity).toMatchObject({ name: "Psychic Reflection", activationType: "reaction" });
    expect(shield.effects[0]).toMatchObject({ statuses: ["Exhaustion"], activityMatch: "Ruidium Corruption" });
    // anything else the hints reach is left as parsed
    const trinket = withType(ItemEnrichers.Ruidium, "Ruidium Amulet", "equipment", { type: { value: "trinket" } });
    expect([trinket.type, trinket.activity, trinket.additionalActivities, trinket.effects]).toEqual([null, null, [], []]);
    for (const homebrew of ["Medal of Valor", "Medal of the Witch"]) {
      const medal = named(ItemEnrichers.NetherdeepMedal, homebrew);
      expect([medal.type, medal.clearAutoEffects, medal.override, medal.effects]).toEqual([null, false, {}, []]);
    }
    const rack = withType(ItemEnrichers.Ruidium, "Ruidium Weapon Rack", "equipment", { type: { value: "trinket" } });
    expect([rack.type, rack.activity]).toEqual([null, null]);
    // the root by its DDB id; a plate nicknamed "Ruidium Weapon" stays armor
    const root = build(ItemEnrichers.Ruidium, { name: "Test Root", ddbParser: { ...parser, data: { type: "consumable", system: { type: { value: "ammo" } } }, ddbDefinition: { id: 4698537 }, originalName: "Test Root" } });
    expect(root.activity.data.save.dc.formula).toBe("20");
    expect(withType(ItemEnrichers.Ruidium, "Ruidium Weapon", "equipment", { type: { value: "heavy" } }).activity.data.save.dc.formula).toBe("15");
  });

  it("spends each medal's one use on its hour-long or reaction effect", () => {
    const muscle = named(ItemEnrichers.NetherdeepMedal, "Medal of Muscle");
    expect(muscle.clearAutoEffects).toBe(true);
    expect(muscle.override.uses).toMatchObject({ max: "1", autoDestroy: false });
    expect(muscle.effects[0]).toMatchObject({ activityMatch: "Use Medal", options: { durationSeconds: 3600 } });
    expect(named(ItemEnrichers.NetherdeepMedal, "Medal of the Horizonback").effects[0].options.expiry).toBe("sourceStart");
    expect(named(ItemEnrichers.NetherdeepMedal, "Medal of the Meat Pie").activity.data.healing).toMatchObject({ number: 2, denomination: 4, bonus: "2", types: ["temphp"] });
  });

  it("makes the ring's rage a once-per-rest effect with its corruption save", () => {
    const ring = named(ItemEnrichers.RingOfRedFury, "Test Ring");
    expect(ring.activity).toMatchObject({ name: "Ruidium Rage", activationType: "bonus", addItemConsume: true });
    expect(ring.effects[0].changes.map((change: any) => change.key)).toEqual(expect.arrayContaining(["system.rolls.damage.mwak.bonus", "system.traits.ci.value"]));
    expect(ring.effects[1].options).toMatchObject({ durationSeconds: null, expiry: null });
    expect(named(ItemEnrichers.TeleportationTablet, "Test Tablet").override.uses).toMatchObject({ max: "1", autoDestroy: false });
    expect(named(ItemEnrichers.TeleportationTablet, "Test Tablet").activity.data.target.template).toMatchObject({ type: "circle", size: "5" });
    expect(ring.override.uses).toMatchObject({ max: "1", recovery: [{ period: "lr" }] });
    expect(named(ItemEnrichers.EarringOfMessage, "Test Earring").override.uses).toMatchObject({ max: "5", recovery: [{ period: "dawn", formula: "1d4 + 1" }] });
  });
});

describe("Journeys through the Radiant Citadel and Spelljammer item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);

  it("opens and closes the hammock's portal, with the lesser one's destination left to the DM", () => {
    const hammock = named(ItemEnrichers.HammockOfWorlds, "Test Hammock");
    expect(hammock.activity).toMatchObject({ name: "Open Portal", activationType: "action", data: { roll: { formula: "1d8" }, duration: { units: "spec" } } });
    expect(hammock.activity.activationCondition).toContain("Green Doctor");
    expect(activity(hammock.additionalActivities, "Close Portal")).toBeDefined();
    expect(named(ItemEnrichers.HammockOfWorlds, "Lesser Test Hammock").activity.activationCondition).toContain("the DM chooses");
  });

  it("rebuilds the inhaled poison as a repeating save and casts from the orchid seeds", async () => {
    const poison = named(ItemEnrichers.BizasBreathInhaled, "Test Poison");
    expect(poison.clearAutoEffects).toBe(true);
    expect(poison.effects[0]).toMatchObject({ statuses: ["Poisoned"], options: { durationSeconds: 60 } });
    expect(poison.effects[0].midiChanges[0]).toMatchObject({ key: "flags.midi-qol.OverTime" });
    expect(poison.effects[0].midiChanges[0].value).toContain("saveDC=16,saveAbility=con");
    const black = named(ItemEnrichers.BlackGhostOrchidSeed, "Test Seed");
    expect(black.activity).toMatchObject({ name: "Resist the Seed", activationType: "special" });
    expect(activity(black.additionalActivities, "Feign Death")).toBeDefined();
    const white = named(ItemEnrichers.WhiteGhostOrchidSeed, "Test Seed");
    expect(white.stopDefaultActivity).toBe(true);
    expect([black.override.uses, white.override.uses]).toMatchObject([{ autoDestroy: true }, { autoDestroy: true }]);
    const seed: any = { name: "Test Seed", system: { activities: { cast: { type: "cast", name: "Resurrection", consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.WhiteGhostOrchidSeed, { name: "Test Seed", data: seed, ddbParser: { ...parser, data: seed, originalName: "Test Seed" } }).cleanup();
    expect(seed.system.activities.cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(seed.system.activities.cast.activation).toMatchObject({ type: "special", override: true });
  });

  it("makes the suit's speeds toggles, the helm a concentration, and the talarith's force a weapon bonus", () => {
    const suit = named(ItemEnrichers.FishSuit, "Test Suit");
    expect(suit.clearAutoEffects).toBe(true);
    expect(suit.effects.map((effect: any) => [effect.options.disabled, effect.changes[0].key])).toEqual([
      [true, "system.attributes.movement.speeds.swim"],
      [true, "system.attributes.movement.speeds.fly"],
    ]);
    const helm = named(ItemEnrichers.SpelljammingHelm, "Test Helm");
    expect(helm.activity.data.duration).toMatchObject({ units: "spec", concentration: true });
    expect(activity(helm.additionalActivities, "Transfer Attunement")).toBeDefined();
    const talarith = named(ItemEnrichers.Talarith, "Test Jewel");
    expect(talarith.activity).toMatchObject({ name: "Summon Duplicate", addItemConsume: true });
    expect(talarith.override.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    expect(talarith.effects[0].options.disabled).toBe(true);
    expect(talarith.effects[0].changes).toMatchObject([{ key: "damage", type: "dnd5e.bonus", value: "1d6[force]", conditions: expect.stringContaining("roll.attack.classification") }]);
  });

  it("throws the keg as an attack and repeats the burn for free", () => {
    const keg = named(ItemEnrichers.KegOfAlchemistsFire, "Test Keg");
    expect(keg.override).toEqual({ spendOwnQuantity: true });
    expect(keg.type).toBe("attack");
    expect(keg.activity).toMatchObject({ name: "Throw Keg", addItemConsume: true, targetType: "creatureOrObject", data: { range: { units: "spec" }, attack: { ability: "dex" } } });
    expect(activity(keg.additionalActivities, "Ablaze (Start of Turn)")).toMatchObject({ init: { type: "damage" }, overrides: { noConsumeTargets: true, data: { duration: { units: "inst" }, damage: { parts: [{ number: 6, denomination: 6 }] } } } });
    expect(keg.effects[0].activityMatch).toBe("Throw Keg");
  });
});

describe("Keys from the Golden Vault and Shadow of the Dragon Queen item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string) => build(Enricher, { name, ddbParser: { ...parser, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);
  const castCharges = (enricher: any) => Object.fromEntries(enricher.additionalActivities
    .filter((entry: any) => entry.init?.type === "cast")
    .map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue]));

  it("names the book's saves and gives its casts their DCs, Dark Speech and Mark of Darkness", async () => {
    const book = named(ItemEnrichers.BookOfVileDarknessVariant, "Test Book");
    expect(book.addAutoAdditionalActivities).toBe(false);
    expect(book.activity).toMatchObject({ name: "Attunement Save", noConsumeTargets: true });
    expect(activity(book.additionalActivities, "Evil Presence Save").build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "20" } });
    expect(activity(book.additionalActivities, "Circle of Death")).toBeUndefined();
    expect(activity(book.additionalActivities, "Dominate Monster")).toBeUndefined();
    const { "Circle of Death": circle } = await parsedCasts(ItemEnrichers.BookOfVileDarknessVariant, ["Circle of Death"], { name: "Test Book", ddbParser: { ...parser, originalName: "Test Book" } });
    expect(circle.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(circle.spell.challenge).toMatchObject({ save: "20", override: true });
    expect(activity(book.additionalActivities, "Dark Speech").build.targetOverride.template).toMatchObject({ type: "radius", size: "15" });
    expect(book.effects.map((effect: any) => effect.name)).toEqual(expect.arrayContaining(["Mark of Darkness: Persuasion", "Mark of Darkness: Intimidation"]));
    const data: any = { name: "Test", system: { activities: { cast: { type: "cast", name: "Dominate Monster", consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.BookOfVileDarknessVariant, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
    expect(data.system.activities.cast.spell.challenge).toMatchObject({ save: "18", override: true });
    // DDB ships it spending the book's use; it gets its own once per dawn
    expect(data.system.activities.cast.consumption.targets).toMatchObject([{ type: "activityUses" }]);
    expect(data.system.activities.cast.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });

  it("gives each shard solitaire the common casts and its stone's, and Rift Step no cost", () => {
    const root = named(ItemEnrichers.ShardSolitaire, "Shard Solitaire");
    expect(root.activity).toMatchObject({ name: "Rift Step", activationType: "bonus", noConsumeTargets: true, data: { range: { value: "60" } } });
    expect(castCharges(root)).toEqual({ "Banishment": "3", "Mirror Image": "1" });
    expect(castCharges(named(ItemEnrichers.ShardSolitaire, "Shard Solitaire (Diamond)"))).toEqual({ "Banishment": "3", "Mirror Image": "1", "Ice Storm": "3", "Simulacrum": "6" });
    expect(activity(root.additionalActivities, "Unstable Rift").build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "16" } });
    // a character's renamed stone keeps DDB's name in ddbName
    const renamed = build(ItemEnrichers.ShardSolitaire, { name: "Ember Stone", ddbParser: { ...parser, originalName: "Shard Solitaire Ember", ddbName: "Shard Solitaire (Ruby)" } });
    expect(castCharges(renamed)).toEqual({ "Banishment": "3", "Mirror Image": "1", "Fly": "2", "Teleport": "6" });
  });

  it("splits the shard of Xeluan's misfortunes and clears the prone expiry", async () => {
    const shard = named(ItemEnrichers.ShardOfXeluan, "Test Shard");
    expect(shard.activity).toMatchObject({ name: "Ground Shakes", removeDamageParts: true });
    expect(activity(shard.additionalActivities, "Shard Misfortune").overrides.data.roll.formula).toBe("1d6");
    // the curse outlives attunement
    expect([shard.activity.data.visibility, ...shard.additionalActivities.map((entry: any) => entry.overrides.data.visibility)]).toEqual(Array(3).fill({ requireMagic: false }));
    expect(shard.effects.find((effect: any) => effect.name.endsWith("Vision")).options.expiry).toBe("sourceEnd");
    const data: any = { effects: [
      { statuses: ["prone"], duration: { expiry: "sourceEnd" } },
      { statuses: [], system: { changes: [{ key: "system.abilities.str.max", type: "add", value: "2" }, { key: "system.abilities.str.value", type: "add", value: "4<=22" }] } },
    ] };
    shard.override.func({ enricher: { data } });
    expect(data.effects[0].duration.expiry).toBeNull();
    expect(data.effects[1].system.changes).toMatchObject([{ type: "upgrade", value: "22" }, { type: "add", value: "4<=22" }]);
    const portrait = named(ItemEnrichers.ConstantorisPortrait, "Test Portrait");
    expect(portrait.activity.data.duration).toMatchObject({ concentration: true });
    expect(castCharges(portrait)).toEqual({});
    const { "Magic Missile": missile } = await parsedCasts(ItemEnrichers.ConstantorisPortrait, ["Magic Missile"], { name: "Test Portrait", ddbParser: { ...parser, originalName: "Test Portrait" } });
    expect(missile.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
  });

  it("builds the Dragonlance helm, shroud, mirror and packs", () => {
    const helm = named(ItemEnrichers.FlyingCitadelHelm, "Test Helm");
    expect(helm.activity).toMatchObject({ name: "Crash", data: { damage: { onSave: "half" } } });
    expect(activity(helm.additionalActivities, "Transfer Attunement")).toBeDefined();
    const shroud = named(ItemEnrichers.KagonestiForestShroud, "Test Cloak");
    expect(shroud.activity).toMatchObject({ name: "Forest Step", addItemConsume: true });
    expect(shroud.effects[0]).toMatchObject({ activityMatch: "Forest Step", daeSpecialDurations: ["1Attack"], options: { expiry: "turnEnd" } });
    const mirror = named(ItemEnrichers.MirrorOfReflectedPasts, "Test Mirror");
    expect(mirror.clearAutoEffects).toBe(true);
    expect(mirror.effects[0].midiChanges[0].value).toContain("saveDC=15,saveAbility=wis");
    // the lockout starts on deactivation
    expect(activity(mirror.additionalActivities, "Activate Mirror").overrides).toMatchObject({ addItemConsume: false });
    expect(activity(mirror.additionalActivities, "Deactivate Mirror").overrides).toMatchObject({ addItemConsume: true });
    expect(helm.activity.data.visibility).toEqual({ requireMagic: false });
    expect(named(ItemEnrichers.Fargab, "Test Radio").override.uses).toMatchObject({ max: "" });
    const pack = named(ItemEnrichers.Narycrash, "Test Pack");
    expect(pack.activity).toMatchObject({ activationType: "reaction", data: { roll: { formula: "1d20" } } });
    expect(pack.override).toEqual({ retainUseSpent: true });
  });
});

describe("The Book of Many Things item pass (2026-12-01)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string, type = "equipment") => build(Enricher, { name, data: { name, type, system: {} }, ddbParser: { ...parser, data: { name, type, system: {} }, originalName: name } });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);
  const castCharges = (enricher: any) => Object.fromEntries(enricher.additionalActivities
    .filter((entry: any) => entry.init?.type === "cast")
    .map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue ?? (entry.overrides.addActivityConsume ? "own" : "free")]));
  const cleanedCharges = async (Enricher: TEnricher, name: string, spells: string[]) => Object.fromEntries(
    Object.entries(await parsedCasts(Enricher, spells, { name, ddbParser: { ...parser, originalName: name } }))
      .map(([spell, cast]) => [spell, cast.consumption.targets[0]?.value]),
  );

  it("builds the armor families' wards, spores, casts and condition saves", async () => {
    const antimagic = named(ItemEnrichers.AntimagicArmor, "Test Armor, Plate");
    expect(antimagic.activity).toMatchObject({ name: "Spell Ward", activationType: "reaction" });
    expect(antimagic.effects[0]).toMatchObject({ daeSpecialDurations: ["isSave"], changes: [{ key: "save", type: "dnd5e.advantage" }] });
    expect(castCharges(antimagic)).toEqual({ "Antimagic Field": "own" });
    expect(named(ItemEnrichers.ArmorOfFungalSpores, "Test Armor").activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
    const fallen = named(ItemEnrichers.ArmorOfTheFallen, "Test Armor");
    expect(fallen.additionalActivities).toBeNull();
    expect(await cleanedCharges(ItemEnrichers.ArmorOfTheFallen, "Test Armor", ["Speak with Dead", "Animate Dead"])).toEqual({ "Speak with Dead": "1", "Animate Dead": "1" });
    expect(fallen.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(named(ItemEnrichers.ArmorOfWeightlessness, "Test Armor").additionalActivities).toBeNull();
    expect(await cleanedCharges(ItemEnrichers.ArmorOfWeightlessness, "Test Armor", ["Jump", "Levitate"])).toEqual({ "Jump": "1", "Levitate": "2" });
    const fey = named(ItemEnrichers.FeywroughtArmor, "Test Armor, Plate");
    expect(fey.effects[0]).toMatchObject({ name: "Test Armor: Charmed Saves", ac5eOnly: true });
    // automatic against a charming save; an opt-in to end the condition
    expect(fey.effects[0].ac5eChanges[0].value).toBe("riderStatuses.charmed");
    expect(fey.effects[0].ac5eChanges[1].value).toContain("optin; name=Test Armor: Charmed Saves");
    expect(fey.effects[0].ac5eChanges[1].value).toContain("rollingActor.statuses.charmed && !riderStatuses.charmed");
    expect(named(ItemEnrichers.GloomwroughtArmor, "Test Armor").additionalActivities).toBeNull();
    expect(await cleanedCharges(ItemEnrichers.GloomwroughtArmor, "Test Armor", ["Calm Emotions"])).toEqual({ "Calm Emotions": "1" });
    expect(named(ItemEnrichers.ClockworkArmor, "Test Armor").activity).toMatchObject({ name: "Orderly Roll", addItemConsume: true });
  });

  it("gives the weapon families their casts, feints, melodies and constellations", async () => {
    const throne = named(ItemEnrichers.ThronesCommand, "Test Weapon", "weapon");
    expect(throne.additionalActivities).toBeNull();
    expect(await cleanedCharges(ItemEnrichers.ThronesCommand, "Test Weapon", Object.keys(ItemEnrichers.ThronesCommand.SPELLS)))
      .toEqual({ "Command": "1", "Zone of Truth": "2", "Compulsion": "4", "Banishment": "4", "Dominate Person": "5" });
    expect(throne.override.uses).toMatchObject({ max: "5", recovery: [{ formula: "1d4" }] });
    const fool = named(ItemEnrichers.FoolsBlade, "Test Sword", "weapon");
    expect([fool.addAutoAdditionalActivities, fool.stopDefaultActivity]).toEqual([false, false]);
    expect(named(ItemEnrichers.FoolsBlade, "Test Root", "consumable").stopDefaultActivity).toBe(true);
    expect(activity(fool.additionalActivities, "Misdirect").overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const melodies = named(ItemEnrichers.BowOfMelodies, "Test Bow", "weapon");
    expect(melodies.additionalActivities.map((entry: any) => entry.overrides.name)).toEqual(["Melody of Precision", "Melody of Reverberation"]);
    expect(named(ItemEnrichers.BowOfMelodies, "Test Root", "consumable").additionalActivities).toEqual([]);
    const starshot = named(ItemEnrichers.StarshotCrossbow, "Test Crossbow", "weapon");
    expect(starshot.effects.map((effect: any) => effect.options.expiry)).toEqual(["sourceEnd", "sourceEnd", "sourceEnd"]);
    const data: any = { system: { properties: ["amm", "lod", "mgc"], activities: { flames: { name: "Restriction: Constellation: Flames", damage: { includeBase: false } } } } };
    starshot.override.func({ enricher: { data } });
    expect(data.system.properties).toEqual(["amm", "mgc"]);
    expect(data.system.activities.flames).toMatchObject({ name: "Flames Attack", damage: { includeBase: true } });
    expect(named(ItemEnrichers.GlimmeringMoonbow, "Test Bow", "weapon").effects[0].options.expiry).toBe("sourceStart");
  });

  it("reads signets and deck bonuses from DDB's own name", () => {
    const signet = build(ItemEnrichers.SagesSignet, { name: "My Ring", ddbParser: { ...parser, originalName: "My Ring", ddbName: "Sage's Signet (Lion)" } });
    expect(castCharges(signet)).toEqual({ "Augury": "own", "Destructive Wave": "own", "Fireball": "own" });
    const deck = build(ItemEnrichers.FateDealersDeck, { name: "Test Deck, +2", ddbParser: { ...parser, originalName: "Test Deck, +2" } });
    expect(activity(deck.additionalActivities, "Deal Fate: Harm").overrides.data.damage.parts[0].custom.formula).toBe("@consumed.hd + 2");
    expect(activity(deck.additionalActivities, "Deal Fate: Mend").overrides.additionalConsumptionTargets).toMatchObject([{ type: "hitDice", target: "largest" }]);
  });

  it("builds the singletons' rebuilt saves, curses and charges", async () => {
    const tortoise = named(ItemEnrichers.ShieldOfTheTortoise, "Test Shield");
    expect(tortoise.effects[0].changes.map((change: any) => [change.key, change.value])).toEqual([["system.attributes.movement.multiplier", "0.5"], ["system.attributes.init.roll.max", "1"]]);
    const greaves = named(ItemEnrichers.ShriekingGreaves, "Test Greaves");
    expect(greaves.override.uses).toMatchObject({ max: "3", recovery: [{ formula: "1d3" }] });
    expect(activity(greaves.additionalActivities, "Scream").build.saveOverride.dc.formula).toBe("15");
    const ring = named(ItemEnrichers.RingOfPuzzlersWit, "Test Ring");
    expect(ring.override.uses.recovery).toMatchObject([{ formula: "1d4 - 1" }]);
    expect(ring.effects[0].ac5eChanges[0].value).toContain("usesCount=Item.");
    expect(named(ItemEnrichers.FoolsBlade, "Test Root", "consumable").additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Misdirect"]);
    const sphere = named(ItemEnrichers.DonjonsSunderingSphere, "Test Sphere");
    expect(sphere.activity).toMatchObject({ name: "Attach the Sphere", noConsumeTargets: true });
    expect(activity(sphere.additionalActivities, "Isolating Smite").overrides).toMatchObject({ addItemConsume: true, addActivityConsume: false });
    expect(activity(named(ItemEnrichers.StonemakerWarPick, "Test Pick", "weapon").additionalActivities, "Petrification").overrides.noConsumeTargets).toBe(true);
    expect(activity(named(ItemEnrichers.VoidwalkerArmor, "Test Armor").additionalActivities, "Soul Drawn Away").build.activationOverride.type).toBe("longRest");
    expect(named(ItemEnrichers.CrownOfWhirlingComets, "Test Crown").activity).toMatchObject({ addConsumptionScalingMax: "6" });
    expect(named(ItemEnrichers.DeckOfMiscellany, "Test Deck").override.uses).toMatchObject({ max: "32" });
    // the cast takes its own dawn use and the item's, now spent by nothing, is retired with its count
    const oracles: any = { name: "Test", system: { uses: { spent: 1, max: "1", recovery: [{ period: "dawn" }] }, activities: { cast: { type: "cast", name: "Divination (Test)", consumption: { targets: [{ type: "itemUses", value: "1" }] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    const oracle = build(ItemEnrichers.DeckOfOracles, { name: "Test", data: oracles, ddbParser: { ...parser, data: oracles, originalName: "Test" } });
    expect(oracle.activity).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "lr" }] } } });
    await oracle.cleanup();
    expect(oracles.system.activities.cast.consumption.targets).toMatchObject([{ type: "activityUses" }]);
    expect(oracles.system.activities.cast.uses).toMatchObject({ spent: 1, max: "1" });
    expect(oracles.system.uses).toMatchObject({ max: "" });
    // the item-spell path cleared the item's count on an import: DDB's numberUsed is read instead
    const cleared: any = { name: "Test", system: { uses: { spent: null, max: "", recovery: [] }, activities: { cast: { type: "cast", name: "Meld into Stone (Test)", consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.StonemakerWarPick, { name: "Test", data: cleared, ddbParser: { ...parser, ddbItem: { limitedUse: { numberUsed: 1 } }, data: cleared, originalName: "Test" } }).cleanup();
    expect(cleared.system.activities.cast.uses).toMatchObject({ spent: 1, max: "1" });
    expect(named(ItemEnrichers.StonemakerWarPick, "Test Pick", "weapon").override).toEqual({ retainActivityUseSpent: true });
  });
});

describe("Bigby Presents: Glory of the Giants item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string, type = "equipment", system: Record<string, any> = {}) => build(Enricher, {
    name,
    data: { name, type, system },
    ddbParser: { ...parser, data: { name, type, system }, originalName: name },
  });
  const activity = (activities: any[], name: string) => activities.find((entry) => entry.init?.name === name);

  it("builds once-per-dawn and at-will casts, and settles shipped ones", async () => {
    for (const [Enricher, name, type] of [
      [ItemEnrichers.LucentDestroyer, "Test Musket", "weapon"],
      [ItemEnrichers.AdzeOfAnnam, "Test Adze", "weapon"],
      [ItemEnrichers.HelmOfPerfectPotential, "Test Helm", "equipment"],
    ] as const) {
      expect(named(Enricher, name, type).additionalActivities).toBeNull();
    }
    const charges = async (Enricher: TEnricher, name: string, spells: string[]) => Object.fromEntries(
      Object.entries(await parsedCasts(Enricher, spells, { name, ddbParser: { ...parser, originalName: name } }))
        .map(([spell, entry]) => [spell, entry.consumption.targets[0]?.value]),
    );
    expect(await charges(ItemEnrichers.AdzeOfAnnam, "Test Adze", ["Move Earth", "Fabricate"])).toEqual({ "Move Earth": "1", "Fabricate": "1" });
    expect(await charges(ItemEnrichers.HelmOfPerfectPotential, "Test Helm", ["Elemental Weapon", "Call Lightning", "Wall of Fire", "Conjure Elemental", "Tsunami"])).toEqual({
      "Elemental Weapon": "1", "Call Lightning": "2", "Wall of Fire": "3", "Conjure Elemental": "4", "Tsunami": "5",
    });
    // a shipped cast spending the item's dawn use moves onto its own use, at the item's DC, with its count
    const shipped: any = {
      name: "Test",
      system: {
        uses: { spent: 1, max: "1", recovery: [{ period: "dawn" }] },
        activities: {
          sun: { type: "cast", name: "Sunbeam (Test)", spell: { uuid: "Compendium.test.spells.Item.sunbeam" }, consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } },
          lights: { type: "cast", name: "Dancing Lights (Test)", consumption: { targets: [{ type: "itemUses", value: "1" }] }, uses: { spent: 0, max: "", recovery: [] } },
          // DDB's live record can spend the dawn use from the parsed activity describing the invocation
          use: { type: "utility", name: "Use", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
        },
      },
    };
    await build(ItemEnrichers.LucentDestroyer, { name: "Test", data: shipped, ddbParser: { ...parser, data: shipped, originalName: "Test" } }).cleanup();
    expect(shipped.system.activities.sun).toMatchObject({ uses: { spent: 1, max: "1" }, consumption: { targets: [{ type: "activityUses" }] }, spell: { challenge: { save: "17" } } });
    expect(shipped.system.activities.lights.consumption.targets).toEqual([]);
    expect(shipped.system.activities.use.consumption.targets).toEqual([]);
    expect(shipped.system.uses).toMatchObject({ spent: 0, max: "" });
    // only a cast that exists takes the dawn use: an unresolved spell leaves the item's use and its spend
    const unresolved: any = { name: "Test", system: { uses: { spent: 1, max: "1", recovery: [{ period: "dawn" }] }, activities: {
      use: { type: "utility", name: "Use", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      // a cast whose spell did not resolve
      wall: { type: "cast", name: "Wind Wall", spell: {}, consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } },
    } } };
    await build(ItemEnrichers.ZephyrArmor, { name: "Test", data: unresolved, ddbParser: { ...parser, data: unresolved, originalName: "Test" } }).cleanup();
    expect(unresolved.system.uses).toMatchObject({ spent: 1, max: "1" });
    expect(unresolved.system.activities.use.consumption.targets).toMatchObject([{ type: "itemUses" }]);
    // a cast without concentration lasting a minute
    const crown: any = { name: "Test", system: { activities: { fear: { type: "cast", name: "Fear (Test)", spell: { uuid: "Compendium.test.spells.Item.fear" }, consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] } } } } };
    await build(ItemEnrichers.CrownOfTheWrathBringer, { name: "Test", data: crown, ddbParser: { ...parser, data: crown, originalName: "Test" } }).cleanup();
    expect(crown.system.activities.fear.spell.properties).toContain("concentration");
    expect(crown.system.activities.fear.duration).toMatchObject({ value: "1", units: "minute", override: true });
  });

  it("drops ammunition and loading, and reshapes the parsed weapon activities", () => {
    const data: any = { system: { properties: ["amm", "lod", "two", "mgc"], ammunition: { type: "firearmBullet" }, activities: {
      save: { type: "save", name: "Save", damage: { parts: [] } },
    } } };
    named(ItemEnrichers.Thunderbuss, "Test Pistol", "weapon").override.func({ enricher: { data } });
    expect(data.system.properties).toEqual(["two", "mgc"]);
    expect(data.system.activities.save).toMatchObject({
      name: "Invoke the Rune",
      target: { template: { type: "sphere", size: "10" } },
      consumption: { targets: [{ type: "itemUses", value: "1" }] },
      damage: { onSave: "half" },
    });
    const spear: any = { system: { properties: ["thr"], damage: { base: { types: ["piercing"] } }, activities: {
      giant: { type: "attack", name: "Restriction: On hit with a ranged attack against Giants", damage: { includeBase: false, parts: [{ number: 2, denomination: 8, types: [] }] } },
    } } };
    named(ItemEnrichers.ElvenThrower, "Test Spear", "weapon").override.func({ enricher: { data: spear } });
    expect(spear.system.properties).toEqual(["thr", "ret"]);
    expect(spear.system.activities.giant).toMatchObject({
      name: "Thrown at a Giant",
      attack: { type: { value: "ranged" } },
      damage: { includeBase: true, parts: [{ types: ["piercing"] }] },
      visibility: { requireMagic: true },
    });
    const whip: any = { system: { activities: { invoke: { name: "Restriction: When you use your reaction to invoke the rune" }, attack: { name: "" } } } };
    named(ItemEnrichers.LashOfImmolation, "Test Whip", "weapon").override.func({ enricher: { data: whip } });
    expect(Object.keys(whip.system.activities)).toEqual(["attack"]);
  });

  it("spends Hit Dice for the blood rune, the claws and the crown", () => {
    expect(named(ItemEnrichers.BloodshedBlade, "Test Root", "consumable").additionalActivities).toEqual([]);
    const sword = named(ItemEnrichers.BloodshedBlade, "Test Sword", "weapon", { damage: { base: { types: ["slashing"] } } });
    expect(sword.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(activity(sword.additionalActivities, "Invoke the Rune").overrides).toMatchObject({
      addItemConsume: true,
      additionalConsumptionTargets: [{ type: "hitDice", target: "largest", scaling: { mode: "" } }],
      data: { roll: { formula: "@consumed.hd" } },
    });
    expect(activity(sword.additionalActivities, "Bloodthirsty Damage").overrides).toMatchObject({
      addConsumptionScalingMax: "",
      additionalConsumptionTargets: [{ scaling: { mode: "amount" } }],
      data: { damage: { parts: [{ custom: { formula: "@consumed.hd" }, types: ["slashing"] }] } },
    });
    expect(sword.effects[0].changes[0]).toMatchObject({ key: "damage", value: "max(@abilities.con.mod, 1)" });
    const claws = named(ItemEnrichers.DelversClaws, "Test Glove");
    expect(claws.documentStub).toMatchObject({ documentType: "weapon", systemType: { value: "simpleM" } });
    expect(activity(claws.additionalActivities, "Invoke the Rune").overrides.addConsumptionScalingMax).toBe("@prof");
  });

  it("builds the worn items' runes, songs, resistances and checks", () => {
    const harp = named(ItemEnrichers.HarpOfGildedPlenty, "Test Harp");
    const checks = harp.additionalActivities.filter((entry: any) => entry.init.type === "check");
    // made before attuning, so visible on an unattuned harp
    expect(checks.map((entry: any) => entry.overrides.data.visibility.requireMagic)).toEqual([false, false]);
    // distinct names, so the two checks get distinct activity ids
    expect(new Set(checks.map((entry: any) => entry.init.id)).size).toBe(2);
    expect(harp.effects[0].changes[0]).toMatchObject({ key: "system.abilities.cha.check.roll.min", value: "10" });
    const gauntlets = named(ItemEnrichers.WyrmreaverGauntlets, "Test Gauntlets");
    expect(JSON.parse(gauntlets.effects[0].changes[0].conditions)).toEqual([{ o: "OR", v: [
      { k: "item.identifier", o: "exact", v: "unarmed-strike" },
      { k: "roll.attack.classification", o: "in", v: ["unarmed", "natural"] },
    ] }]);
    expect(gauntlets.effects.filter((effect: any) => effect.options.expiry === "longRest")).toHaveLength(5);
    expect(activity(gauntlets.additionalActivities, "Choose Resistance").build.activationOverride.type).toBe("longRest");
    const horn = named(ItemEnrichers.WarHornOfValor, "Test Horn");
    expect(horn.effects.map((effect: any) => effect.options.expiry)).toEqual(["sourceStart", "sourceStart"]);
    expect(activity(horn.additionalActivities, "Invoke the Rune").overrides.noTemplate).toBe(false);
    const glowrune = named(ItemEnrichers.GlowrunePigment, "Test Paint");
    expect(glowrune.effects.map((effect: any) => effect.activityMatch)).toEqual(["Paint a Rune", "Paint a Rune", "Paint a Rune", "Paint a Rune", "Paint a Rune: Life"]);
    expect(named(ItemEnrichers.ArmorOfSafeguarding, "Test Armor").effects[0].changes[0]).toMatchObject({ key: "system.attributes.hp.bonuses.overall", value: "10 + @details.level" });
    expect(named(ItemEnrichers.StaffOfTheRootedHills, "Test Staff", "weapon").effects[0]).toMatchObject({ activityMatch: "Spectral Vines", options: { expiry: "sourceStart" } });
  });

  it("summons the prehistoric figurines' SRD creatures with their reuse days", async () => {
    const rex = findSRDItemSummon("Test Figurine (Jasper Tyrannosaurus Rex)");
    expect(rex).toMatchObject({ activityName: "Become Tyrannosaurus Rex", reuseDays: 14, duration: { value: "1", units: "hour" }, activationType: "action" });
    expect(rex?.profiles).toEqual([{ creature: "Tyrannosaurus Rex", count: "1" }]);
    expect(findSRDItemSummon("Test Figurine (Pyrite Plesiosaurus)")).toMatchObject({ reuseDays: 4, range: { value: 60 } });
    const plesiosaurus = named(ItemEnrichers.SRDSummonItem, "Test Figurine (Pyrite Plesiosaurus)");
    expect(plesiosaurus.additionalActivities).toBeNull();
    const { "Water Breathing": breathing } = await parsedCasts(ItemEnrichers.SRDSummonItem, ["Water Breathing"], {
      name: "Test Figurine (Pyrite Plesiosaurus)",
      ddbParser: { ...parser, originalName: "Test Figurine (Pyrite Plesiosaurus)" },
    });
    expect(breathing.consumption.targets).toEqual([]);
  });
});

describe("Legendary Magic Items, Shattered Obelisk, Planescape and Minecraft item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string, type = "equipment", system: Record<string, any> = {}) => build(Enricher, {
    name,
    data: { name, type, system },
    ddbParser: { ...parser, data: { name, type, system }, originalName: name },
  });
  const settle = async (Enricher: TEnricher, data: any) =>
    build(Enricher, { name: "Test", data, ddbParser: { ...parser, data, originalName: "Test" } }).cleanup();
  const cast = (name: string, uuid?: string) => ({
    type: "cast", name, spell: uuid ? { uuid } : {}, consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] },
  });

  it("keeps a fallback utility until the item's cast resolves", async () => {
    const tablet = named(ItemEnrichers.TabletOfReawakening, "Test Tablet");
    expect(tablet.activity).toMatchObject({ name: "Use the Tablet", addItemConsume: true });
    expect(tablet.override.uses).toMatchObject({ max: "1", recovery: [] });
    const resolved: any = { name: "Test", system: { activities: {
      use: { type: "utility", name: "Use the Tablet", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: cast("True Resurrection", "Compendium.test.spells.Item.true"),
    } } };
    await settle(ItemEnrichers.TabletOfReawakening, resolved);
    expect(Object.keys(resolved.system.activities)).toEqual(["cast"]);
    expect(resolved.system.activities.cast).toMatchObject({
      activation: { type: "action", value: 1, override: true },
      consumption: { targets: [{ type: "itemUses", value: "1" }] },
    });
    const unresolved: any = { name: "Test", system: { activities: {
      use: { type: "utility", name: "Ask a Question", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: cast("Augury"),
    } } };
    await settle(ItemEnrichers.StatuetteOfAugury, unresolved);
    // the unlinked cast would throw when used, so only the fallback stays
    expect(Object.keys(unresolved.system.activities)).toEqual(["use"]);
    // the mimir's legend lore takes the item's dawn use; its fallback spends that use until the spell resolves
    const mimir = named(ItemEnrichers.Mimir, "Test Skull");
    expect(mimir.activity.noConsumeTargets).toBe(true);
    const lore = (uuid?: string): any => ({ name: "Test", system: { uses: { spent: 1, max: "1", recovery: [{ period: "dawn" }] }, activities: {
      toss: { type: "utility", name: "Toss the Mimir", consumption: { targets: [] } },
      fallback: { type: "utility", name: "Esoteric Knowledge", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: cast("Legend Lore", uuid),
    } } });
    const linked = lore("Compendium.test.spells.Item.lore");
    await settle(ItemEnrichers.Mimir, linked);
    expect(Object.keys(linked.system.activities)).toEqual(["toss", "cast"]);
    expect(linked.system.activities.cast).toMatchObject({ uses: { spent: 1, max: "1" }, consumption: { targets: [{ type: "activityUses" }] } });
    const unlinked = lore();
    await settle(ItemEnrichers.Mimir, unlinked);
    expect(unlinked.system.activities.fallback.consumption.targets).toMatchObject([{ type: "itemUses" }]);
    expect(Object.keys(unlinked.system.activities)).toEqual(["toss", "fallback"]);
    expect(unlinked.system.uses).toMatchObject({ spent: 1, max: "1" });
    // the fallback's spend of the item's dawn use is kept across a re-import
    expect(mimir.override).toMatchObject({ retainUseSpent: true, retainActivityUseSpent: true, uses: { max: "1" } });
    const pick = named(ItemEnrichers.LuminousWarPick, "Test Pick", "weapon");
    expect(pick.additionalActivities.map((entry: any) => [entry.init.name, entry.init.type])).toEqual([["Cast Daylight", "utility"]]);
    const daylight: any = { name: "Test", system: { uses: { spent: 0, max: "1", recovery: [{ period: "dawn" }] }, activities: {
      fallback: { type: "utility", name: "Cast Daylight", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: cast("Daylight", "Compendium.test.spells.Item.daylight"),
    } } };
    await settle(ItemEnrichers.LuminousWarPick, daylight);
    expect(Object.keys(daylight.system.activities)).toEqual(["cast"]);
    // a linked and an unlinked cast of the same spell: the unlinked one goes with the fallback
    const mixed: any = { name: "Test", system: { activities: {
      use: { type: "utility", name: "Use the Tablet", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      shipped: cast("True Resurrection (Test) (Legacy)", "Compendium.test.spells.Item.true"),
      built: cast("True Resurrection"),
    } } };
    await settle(ItemEnrichers.TabletOfReawakening, mixed);
    expect(Object.keys(mixed.system.activities)).toEqual(["shipped"]);
  });

  it("reshapes the parsed weapon activities", async () => {
    // the attack modes are the item's, so the extra dice are a rule on this dagger's melee rolls
    const dagger: any = { system: { activities: {
      attack: { type: "attack", name: "", attack: { type: { value: "melee" } } },
      melee: { type: "attack", name: "Restriction: When you hit a creature with a melee attack using this magic dagger", attack: { type: { value: "melee" } } },
    } } };
    const blade = named(ItemEnrichers.RedWizardBlade, "Test Dagger", "weapon");
    blade.override.func({ enricher: { data: dagger } });
    expect(Object.keys(dagger.system.activities)).toEqual(["attack"]);
    // on an enchantment of the dagger itself, so a second dagger does not add its dice to both
    expect(blade.effects[0]).toMatchObject({ type: "enchant", options: { transfer: true } });
    expect(blade.effects[0].changes[0]).toMatchObject({ key: "damage", value: "3d12[necrotic]" });
    expect(JSON.parse(blade.effects[0].changes[0].conditions)).toContainEqual({ k: "roll.attack.type", o: "exact", v: "melee" });
    const axe: any = { system: { activities: {
      bonus: { type: "attack", name: "Restriction: Against Aberrations" },
      save: { type: "save", name: "Save", damage: { parts: [] } },
    } } };
    named(ItemEnrichers.FlayerSlayer, "Test Axe", "weapon").override.func({ enricher: { data: axe } });
    expect(axe.system.activities.bonus.visibility.requireMagic).toBe(true);
    expect(axe.system.activities.save).toMatchObject({
      name: "Release Grapple",
      range: { units: "spec" },
      activation: { type: "special" },
      target: { affects: { count: "1", type: "creature" } },
      damage: { onSave: "none" },
      visibility: { requireMagic: true },
    });
    const staff = named(ItemEnrichers.HitherThitherStaff, "Test Staff", "weapon");
    expect(staff.activity).toMatchObject({ primaryOnly: true, data: { duration: { units: "inst" } } });
    expect(staff.additionalActivities.map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue ?? null])).toEqual([
      ["Create Portals", "1"], ["Relocate Portals", "1"], ["Close or Suppress Portals", null],
    ]);
    const { Daylight: daylight } = await parsedCasts(ItemEnrichers.LuminousWarPick, ["Daylight"], { name: "Test Pick", ddbParser: { ...parser, originalName: "Test Pick" } });
    expect(daylight).toMatchObject({ uses: { max: "1" }, consumption: { targets: [{ type: "activityUses" }] } });
    const cap = named(ItemEnrichers.MindblastingCap, "Test Cap");
    expect(cap.activity.data).toEqual({ damage: { onSave: "half" }, visibility: { requireMagic: true } });
    expect(cap.clearAutoStatusEffect).toBe(true);
    expect(cap.effects[0]).toMatchObject({ statuses: ["Stunned"], options: { durationSeconds: 60 } });
    expect(cap.override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [{ period: "dawn" }] } });
  });

  it("builds the worn items' effects and areas", () => {
    const bracers = named(ItemEnrichers.BracersOfCelerity, "Test Bracers");
    expect(bracers.clearAutoEffects).toBe(true);
    expect(bracers.effects[0].changes).toEqual([expect.objectContaining({ key: "system.attributes.movement.bonus", value: "10" })]);
    expect(bracers.effects[0].ac5eChanges.map((change: any) => change.value.split(";")[0])).toEqual(["riderStatuses.paralyzed || riderStatuses.restrained", "optin"]);
    expect(named(ItemEnrichers.PotionOfPsionicFortitude, "Test Potion", "consumable").effects[0]).toMatchObject({ options: { durationSeconds: 3600, transfer: false } });
    const cape = named(ItemEnrichers.CapeOfEnlargement, "Test Cape");
    expect(cape.effects[0].changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.traits.size", "1"],
      ["system.abilities.str.check.roll.mode", "1"],
      ["system.abilities.str.save.roll.mode", "1"],
      ["system.rolls.damage.mwak.bonus", "@prof"],
      ["system.rolls.damage.rwak.bonus", "@prof"],
    ]);
    expect(cape.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", formula: "1d3" }] });
    // the save bonus joins DDB's AC effect once, so a second pass adds nothing
    const ring: any = { name: "Test Ring", effects: [{ name: "Test Ring", system: { changes: [{ key: "system.attributes.ac.bonus", value: "1" }] } }] };
    const ringEnricher = named(ItemEnrichers.NethereseRingOfProtection, "Test Ring");
    ringEnricher.override.func({ enricher: { data: ring } });
    ringEnricher.override.func({ enricher: { data: ring } });
    expect(ring.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.attributes.ac.bonus", "system.rolls.ability.save.bonus"]);
    const helm = named(ItemEnrichers.HelmOfDisjunction, "Test Helm");
    expect(helm.clearAutoStatusEffect).toBe(true);
    expect(helm.activity.data.target.template).toMatchObject({ type: "radius", size: "30" });
    expect(helm.effects[0]).toMatchObject({ statuses: ["Prone"], options: { durationSeconds: null } });
    expect(named(ItemEnrichers.HornOfBeckoningDeath, "Test Horn").activity.data.duration).toMatchObject({ units: "minute", concentration: true });
    expect(named(ItemEnrichers.MudslickTower, "Test Sphere").activity.data).toMatchObject({ damage: { onSave: "half" }, target: { template: { type: "cube", size: "20" } } });
    expect(named(ItemEnrichers.EndCrystal, "Test Crystal").activity.data).toMatchObject({ damage: { onSave: "half" }, target: { template: { type: "sphere", size: "20" } } });
    expect(named(ItemEnrichers.EnderPearl, "Test Pearl").type).toBe("teleport");
    const stone = named(ItemEnrichers.SensoryStone, "Test Stone");
    expect(stone.additionalActivities.map((entry: any) => [entry.init.name, entry.build.activationOverride.type, entry.overrides.addItemConsume])).toEqual([
      ["Record Sensation", "reaction", false], ["Siphon Sensation", "bonus", true],
    ]);
  });

  it("gives each mind crystal its own casting change on a special activation", () => {
    const quick = named(ItemEnrichers.MindCrystal, "Test Crystal (Quickened)");
    expect(quick.activity).toMatchObject({ name: "Quickened Crystal", activationType: "special", addItemConsume: true });
    expect(quick.activity.activationCondition).toContain("bonus action");
    expect(named(ItemEnrichers.MindCrystal, "Test Crystal").activity.name).toBe("Use the Crystal");
    // DDB's own name decides, not a postfixed or renamed document name
    const postfixed = build(ItemEnrichers.MindCrystal, {
      name: "Test Crystal (Subtle) (Legacy)",
      data: { name: "Test Crystal (Subtle) (Legacy)", type: "equipment", system: {} },
      ddbParser: { ...parser, ddbDefinition: { name: "Test Crystal (Subtle)" }, originalName: "Test Crystal (Subtle)" },
    });
    expect(postfixed.activity.name).toBe("Subtle Crystal");
    expect(Object.keys(ItemEnrichers.MindCrystal.EFFECTS)).toHaveLength(7);
  });
});

describe("Tal'Dorei Campaign Setting Reborn item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string, type = "equipment", system: Record<string, any> = {}) => build(Enricher, {
    name,
    data: { name, type, system },
    ddbParser: { ...parser, data: { name, type, system }, originalName: name },
  });
  const settle = async (Enricher: TEnricher, name: string, data: any) =>
    build(Enricher, { name, data, ddbParser: { ...parser, data, originalName: name } }).cleanup();
  const cast = (name: string, uuid?: string) => ({
    type: "cast", name, spell: uuid ? { uuid } : {}, consumption: { targets: [] }, uses: { spent: 0, max: "", recovery: [] },
  });

  it("builds each vestige stage from its record name, the unsuffixed record as exalted", () => {
    const keys = (effect: any) => effect.changes.map((change: any) => [change.key, change.value]);
    expect(keys(named(ItemEnrichers.KissOfTheChangebringer, "Test Amulet (Dormant)").effects[0])).toEqual([
      ["system.rolls.ability.save.bonus", "1"], ["system.traits.ci.value", "grappled"],
    ]);
    const kiss = named(ItemEnrichers.KissOfTheChangebringer, "Test Amulet");
    expect(keys(kiss.effects[0])[0]).toEqual(["system.rolls.ability.save.bonus", "3"]);
    expect(kiss.override.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    expect(named(ItemEnrichers.KissOfTheChangebringer, "Test Amulet (Awakened)").override.uses).toMatchObject({ recovery: [{ period: "lr" }] });
    expect(named(ItemEnrichers.CircletOfBarbedVision, "Test Circlet (Awakened)").override.uses).toMatchObject({ max: "2", recovery: [{ period: "sr" }] });
    expect(keys(named(ItemEnrichers.TitanstoneKnuckles, "Test Gauntlets (Awakened)").effects[0])).toEqual([["system.abilities.str.value", "24"]]);
    const dormant = named(ItemEnrichers.Agony, "Test Flail (Dormant)", "weapon");
    expect(dormant.effects.map((effect: any) => effect.name)).toEqual(["Agony: Marked"]);
    expect(dormant.effects[0].changes).toEqual([]);
    const exalted = named(ItemEnrichers.Agony, "Test Flail (Exalted)", "weapon");
    expect(exalted.additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Mark Creature", "Follow-Up Attack", "Dreadful Critical"]);
    expect(keys(exalted.effects[0]).map(([key]: string[]) => key)).toEqual([
      "system.abilities.con.check.roll.mode", "system.abilities.con.save.roll.mode", "system.attributes.concentration.roll.mode",
    ]);
    // the sword's bonus only while it glows: the enchantment sets it, the rider carries the resistance
    const razor = named(ItemEnrichers.StarRazor, "Test Sword (Awakened)", "weapon");
    expect(razor.effects[0].changes[0]).toMatchObject({ key: "system.magicalBonus", value: "2" });
    expect(razor.effects[1].changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "radiant" });
    const sword: any = { system: { magicalBonus: 2, activities: { burst: { type: "attack", name: "Restriction: as a reaction when hit" }, attack: { type: "attack", name: "" } } } };
    razor.override.func({ enricher: { data: sword } });
    expect(sword.system.magicalBonus).toBeNull();
    expect(Object.keys(sword.system.activities)).toEqual(["attack"]);
  });

  it("gives the unsuffixed record the exalted bonuses DDB leaves off", () => {
    const fill = (Enricher: TEnricher, name: string, type: string, system: any) => {
      const data: any = { name, type, system };
      build(Enricher, { name, data, ddbParser: { ...parser, data, originalName: name } }).override.func({ enricher: build(Enricher, { name, data, ddbParser: { ...parser, data, originalName: name } }) });
      return data.system;
    };
    expect(fill(ItemEnrichers.Mythcarver, "Test Sword", "weapon", { magicalBonus: null }).magicalBonus).toBe(3);
    expect(fill(ItemEnrichers.Mythcarver, "Test Sword (Awakened)", "weapon", { magicalBonus: 2 }).magicalBonus).toBe(2);
    expect(fill(ItemEnrichers.HonorsLastStand, "Test Shield", "equipment", { armor: { magicalBonus: "" } }).armor.magicalBonus).toBe(3);
    const condemner = fill(ItemEnrichers.Condemner, "Test Crossbow", "weapon", { magicalBonus: null, activities: { attack: { type: "attack", damage: { parts: [] } } } });
    expect(condemner.magicalBonus).toBe(3);
    expect(condemner.activities.attack.damage.parts).toMatchObject([{ number: 1, denomination: 8, types: ["poison"] }]);
    expect(named(ItemEnrichers.Agony, "Test Flail", "weapon").additionalActivities.map((entry: any) => entry.init.name)[1]).toBe("Against a Marked Creature");
    // DDB's own marked attack replaces the built one
    const flail: any = { name: "Test Flail", type: "weapon", system: { magicalBonus: 3, activities: {
      built: { type: "attack", name: "Against a Marked Creature" },
      ddb: { type: "attack", name: "Restriction: When you hit a creature marked by this weapon" },
    } } };
    named(ItemEnrichers.Agony, "Test Flail", "weapon").override.func({ enricher: build(ItemEnrichers.Agony, { name: "Test Flail", data: flail, ddbParser: { ...parser, data: flail, originalName: "Test Flail" } }) });
    expect(Object.keys(flail.system.activities)).toEqual(["ddb"]);
    const pact = fill(ItemEnrichers.Condemner, "Test Crossbow", "weapon", { magicalBonus: 3, activities: { attack: { type: "attack", damage: { parts: [{ number: 1, denomination: 6, types: ["necrotic"] }] } } } });
    expect(pact.activities.attack.damage.parts.map((part: any) => part.types[0])).toEqual(["necrotic", "poison"]);
    expect(named(ItemEnrichers.Agony, "Test Flail (Exalted)", "weapon").additionalActivities.map((entry: any) => entry.init.name)).not.toContain("Against a Marked Creature");
  });

  it("hands a shared spent use to one cast, and keeps a fallback per spell until it links", async () => {
    const shared: any = { name: "Test", system: { uses: { spent: 1, max: "1", recovery: [{ period: "sr" }] }, activities: {
      fog: cast("Fog Cloud", "Compendium.test.spells.Item.fog"),
      silence: cast("Silence", "Compendium.test.spells.Item.silence"),
      fogFallback: { type: "utility", name: "Cast Fog Cloud", consumption: { targets: [] } },
      silenceFallback: { type: "utility", name: "Cast Silence", consumption: { targets: [] } },
    } } };
    await settle(ItemEnrichers.Condemner, "Test Crossbow (Dormant)", shared);
    expect(Object.keys(shared.system.activities)).toEqual(["fog", "silence"]);
    expect([shared.system.activities.fog.uses.spent, shared.system.activities.silence.uses.spent]).toEqual([1, 0]);
    const condemner = named(ItemEnrichers.Condemner, "Test Crossbow (Dormant)", "weapon");
    expect(condemner.additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Cast Fog Cloud", "Cast Silence", "Fog Cloud", "Silence"]);
    expect(condemner.additionalActivities[0].overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    // no spell resolved: the item's spent count moves to the fallbacks, and the item's use goes
    const missing: any = { name: "Test", system: { uses: { spent: 1, max: "1", recovery: [{ period: "sr" }] }, activities: {
      fog: cast("Fog Cloud"),
      fogFallback: { type: "utility", name: "Cast Fog Cloud", consumption: { targets: [] }, uses: { spent: 0, max: "1", recovery: [{ period: "sr" }] } },
      silenceFallback: { type: "utility", name: "Cast Silence", consumption: { targets: [] }, uses: { spent: 0, max: "1", recovery: [{ period: "sr" }] } },
    } } };
    await settle(ItemEnrichers.Condemner, "Test Crossbow (Dormant)", missing);
    expect(Object.keys(missing.system.activities)).toEqual(["fogFallback", "silenceFallback"]);
    expect([missing.system.activities.fogFallback.uses.spent, missing.system.activities.silenceFallback.uses.spent]).toEqual([1, 0]);
    expect(missing.system.uses.max).toBe("");
    expect(named(ItemEnrichers.KissOfTheChangebringer, "Test Amulet (Exalted)").additionalActivities[0]).toMatchObject({
      init: { name: "Cast Blink" },
      overrides: { data: { uses: { recovery: [{ period: "lr" }] } } },
    });
  });

  it("gives own-use casts the recovery period they name", async () => {
    const condemner = named(ItemEnrichers.Condemner, "Test Crossbow (Exalted)", "weapon");
    expect(condemner.additionalActivities
      .filter((entry: any) => entry.init.type === "cast")
      .map((entry: any) => [entry.init.name, entry.overrides.data.uses.recovery[0].period])).toEqual([
      ["Fog Cloud", "sr"], ["Silence", "sr"], ["Hold Person", "sr"], ["Blight", "sr"],
    ]);
    const data: any = { name: "Test", system: { uses: { spent: 0, max: "1", recovery: [{ period: "lr" }] }, activities: {
      command: cast("Command", "Compendium.test.spells.Item.command"),
    } } };
    await settle(ItemEnrichers.ArmorOfTheValiantSoul, "Test Armor (Awakened)", data);
    expect(data.system.activities.command).toMatchObject({
      uses: { max: "1", recovery: [{ period: "lr" }] },
      target: { affects: { count: "3" }, override: true },
      spell: { challenge: { save: "16" } },
    });
    // the awakened amulet's fallback spends the item's use until blink links
    const blink = (uuid?: string): any => ({ name: "Test", system: { uses: { spent: 0, max: "1", recovery: [{ period: "lr" }] }, activities: {
      fallback: { type: "utility", name: "Cast Blink", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: cast("Blink", uuid),
    } } });
    const linked = blink("Compendium.test.spells.Item.blink");
    await settle(ItemEnrichers.KissOfTheChangebringer, "Test Amulet (Awakened)", linked);
    expect(Object.keys(linked.system.activities)).toEqual(["cast"]);
    expect(linked.system.uses.max).toBe("");
    const unlinked = blink();
    await settle(ItemEnrichers.KissOfTheChangebringer, "Test Amulet (Awakened)", unlinked);
    expect(Object.keys(unlinked.system.activities)).toEqual(["fallback"]);
    expect(unlinked.system.uses.max).toBe("1");
  });

  it("reshapes the parsed weapon and explosive activities", () => {
    // the Hit Die is spent by a damage rider after the hit, not by an attack rolled before it
    const corecut = named(ItemEnrichers.CorecutDagger, "Test Dagger", "weapon");
    expect(corecut.additionalActivities[0]).toMatchObject({
      init: { name: "Spend a Hit Die", type: "damage" },
      overrides: { additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "1" }] },
    });
    const dagger: any = { system: { activities: {
      attack: { type: "attack", name: "" },
      die: { type: "attack", name: "Restriction: When you hit with an attack using this weapon, if you spend 1 Hit Die", damage: { includeBase: false, parts: [] } },
    } } };
    corecut.override.func({ enricher: { data: dagger } });
    expect(Object.keys(dagger.system.activities)).toEqual(["attack"]);
    const greatsword: any = { system: { activities: {
      attack: { type: "attack", name: "", duration: { value: "1", units: "hour" } },
      save: { type: "save", name: "Corrosive Submission", damage: { parts: [{ number: 3, denomination: 6 }] } },
    } } };
    named(ItemEnrichers.GraztcharTheDecadentEnd, "Test Greatsword", "weapon").override.func({ enricher: { data: greatsword } });
    expect(greatsword.system.activities.attack.duration.units).toBe("inst");
    expect(greatsword.system.activities.attack.visibility).toBeUndefined();
    expect(greatsword.system.activities.save).toMatchObject({ damage: { parts: [] }, duration: { value: "1", units: "hour" }, visibility: { requireMagic: true } });
    // the escape check is a parsed activity of its own: only the throw takes the sphere and the spend
    expect(named(ItemEnrichers.Gluebomb, "Test Bomb", "consumable").activity.primaryOnly).toBe(true);
    expect(named(ItemEnrichers.StinkBomb, "Test Bomb", "consumable").override).toMatchObject({ spendOwnQuantity: true });
    expect(named(ItemEnrichers.CoatOfTheCrest, "Test Coat").effects).toHaveLength(ItemEnrichers.CoatOfTheCrest.allDamageTypes().length);
    expect(named(ItemEnrichers.StormriderBoots, "Test Boots").effects[0].options.expiry).toBe("turnEnd");
    expect(named(ItemEnrichers.OceanicWeapon, "Test Weapon", "weapon").additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Cast Water Breathing"]);
    const bolt = named(ItemEnrichers.TinkertopBoltblaster1000, "Test Crossbow", "weapon").additionalActivities[0];
    expect(bolt.overrides.data.visibility.requireMagic).toBe(true);
    expect(bolt.build.rangeOverride).toMatchObject({ override: true, units: "ft" });
    expect(named(ItemEnrichers.DynamiteExandria, "Test Bomb", "consumable").activity.data.target.affects.type).toBe("creatureOrObject");
  });
});

describe("Vecna, Tsojcanth and Infinite Staircase item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: ["mgc"] } } };
  const named = (Enricher: TEnricher, name: string, type = "equipment", system: Record<string, any> = {}) => build(Enricher, {
    name,
    data: { name, type, system },
    ddbParser: { ...parser, data: { name, type, system }, originalName: name },
  });

  it("casts each rod piece's spell on its own use and the whole rod's on charges", async () => {
    const third = named(ItemEnrichers.RodOfSevenParts, "Test Rod (Third Piece)");
    expect(third.additionalActivities.map((entry: any) => [entry.init.name, entry.init.type])).toEqual([
      ["Cast Reverse Gravity", "utility"], ["Reverse Gravity", "cast"],
    ]);
    expect(third.additionalActivities[1].build.spellOverride.challenge.save).toBe("18");
    const rod = named(ItemEnrichers.RodOfSevenParts, "Test Rod", "weapon");
    expect(rod.additionalActivities.filter((entry: any) => entry.init.type === "cast").map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue ?? "free"])).toEqual([
      ["Commune", "1"], ["Arcane Gate", "1"], ["Reverse Gravity", "1"], ["Regenerate", "1"],
      ["Find the Path", "1"], ["Mirage Arcane", "1"], ["Simulacrum", "1"], ["Detect Evil and Good", "free"],
    ]);
    expect(rod.override.uses).toMatchObject({ max: "7", recovery: [{ period: "dawn", formula: "1d4 + 3" }] });
    // a fallback per spell on the same cost, for a spell missing from the compendium
    expect(rod.additionalActivities.filter((entry: any) => entry.init.type === "utility").map((entry: any) => entry.overrides.itemConsumeValue ?? "free")).toEqual(["1", "1", "1", "1", "1", "1", "1", "free"]);
    expect(named(ItemEnrichers.IggwilvsHorn, "Test Horn").additionalActivities.filter((entry: any) => entry.init.type === "cast")).toEqual([]);
    const horn = await parsedCasts(ItemEnrichers.IggwilvsHorn, ItemEnrichers.IggwilvsHorn.CASTS.map((cast) => cast.spell), { name: "Test Horn", ddbParser: { ...parser, originalName: "Test Horn" } });
    expect(Object.values(horn).map((entry: any) => entry.spell.challenge.save)).toEqual(["13", "13", "13", "13"]);
  });

  it("builds the staff's three dawn effects beside the summon table's snake", () => {
    expect(findSRDItemSummon("Staff of Ruling")).toMatchObject({ activityName: "Staff to Snake", range: { value: 10 }, profiles: [{ creature: "Giant Poisonous Snake" }] });
    const staff = named(ItemEnrichers.StaffOfRuling, "Staff of Ruling", "weapon");
    // each effect's own dawn use; the orb's blast is free and aimed where it bursts
    expect(staff.additionalActivities.map((entry: any) => [entry.init.name, entry.overrides.addActivityConsume])).toEqual([
      ["Orb of Lightning", true], ["Orb Detonation", false], ["Staff to Snake", true], ["Thunderclap", true],
    ]);
    expect(staff.additionalActivities[0].overrides.data.duration.concentration).toBe(true);
    expect(staff.override.retainActivityUseSpent).toBe(true);
    expect(staff.effects[0]).toMatchObject({ statuses: ["Deafened", "Frightened"], options: { expiry: "sourceEnd" } });
    const heretic = named(ItemEnrichers.Heretic, "Test Sword", "weapon");
    expect(heretic.additionalActivities.map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue])).toEqual([
      ["Destroy Devotion", "1"], ["Cast Detect Evil and Good", "1"], ["Cast Fly", "2"], ["Cast True Seeing", "3"],
    ]);
    expect(heretic.effects[0].ac5eChanges[0].value).toContain("rollingActor.creatureType.includes('celestial')");
  });

  it("gives the charged devices their cells and the grenades their spheres", () => {
    expect(named(ItemEnrichers.AntigravityBelt, "Test Belt", "consumable").override.uses).toMatchObject({ max: "10", recovery: [] });
    expect(named(ItemEnrichers.RobotController, "Test Controller", "consumable").override.uses.max).toBe("3");
    const controller: any = { system: { activities: {
      control: { type: "save", name: "Control", consumption: { targets: [{ type: "itemUses", value: 1 }] } },
      disrupt: { type: "save", name: "Disrupt", consumption: { targets: [] } },
    } } };
    named(ItemEnrichers.RobotController, "Test Controller", "consumable").override.func({ enricher: { data: controller } });
    expect(controller.system.activities.control.target.affects).toMatchObject({ count: "1" });
    expect(controller.system.activities.disrupt).toMatchObject({ target: { affects: { choice: true }, template: { type: "radius", size: "30" } }, consumption: { targets: [{ type: "itemUses" }] } });
    for (const Enricher of [ItemEnrichers.ConcussionGrenade, ItemEnrichers.SleepGrenade]) {
      const grenade = named(Enricher, "Test Grenade", "consumable");
      expect(grenade.activity).toMatchObject({ primaryOnly: true, data: { range: { value: "60" }, target: { template: { type: "sphere", size: "20" } } } });
      expect(grenade.override.spendOwnQuantity).toBe(true);
    }
    expect(named(ItemEnrichers.DaoudsWondrousLanthorn, "Test Lantern").effects.map((effect: any) => effect.options.transfer)).toEqual([true, false]);
    // DDB's spent charges on a first import
    expect(named(ItemEnrichers.ParalysisPistol, "Test Pistol", "consumable").override).toMatchObject({ retainUseSpent: true, uses: { max: "6" } });
    expect(named(ItemEnrichers.SleepGrenade, "Test Grenade", "consumable").effects[0].daeSpecialDurations).toEqual(["isDamaged"]);
    const potion = named(ItemEnrichers.PotionOfPolychromy, "Test Potion", "consumable");
    // the last dose is deleted on drinking, so the Advantage is applied from the Drink card
    expect(potion.effects.map((effect: any) => [effect.name, effect.activityMatch, effect.options.durationSeconds])).toEqual([
      ["Polychromy", "Drink", 3600], ["Polychromy: Blending In", "Drink", 3600],
    ]);
    expect(named(ItemEnrichers.StaffOfRuling, "Staff of Ruling", "weapon").additionalActivities[0].build.targetOverride.affects.type).toBe("space");
    expect(named(ItemEnrichers.IggwilvsHorn, "Test Horn").additionalActivities[0]).toMatchObject({
      init: { name: "Cast Arms of Hadar" },
      overrides: { data: { visibility: { requireMagic: true } } },
    });
    expect(named(ItemEnrichers.IggwilvsHorn, "Test Horn").additionalActivities[0].build.activationOverride.condition).toContain("DC 13");
  });
});

describe("Player's Handbook (2024) gear pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, type = "consumable") => build(Enricher, {
    name,
    data: { name, type, system: {} },
    ddbParser: { ...parser, data: { name, type, system: {} }, originalName: name },
  });

  it("throws the vials at one creature or object, nothing on a success", () => {
    for (const Enricher of [ItemEnrichers.Acid, ItemEnrichers.HolyWater]) {
      const vial = named(Enricher, "Test Vial");
      expect(vial.activity).toMatchObject({ noTemplate: true, data: { damage: { onSave: "none" } } });
    }
    expect(named(ItemEnrichers.Acid, "Test Vial").activity.data).toMatchObject({
      range: { value: "20", units: "ft" },
      target: { affects: { count: "1", type: "creatureOrObject" } },
    });
    expect(named(ItemEnrichers.AlchemistsFire, "Test Flask").activity.data).toMatchObject({
      target: { affects: { type: "creatureOrObject", special: "You can see" } },
      damage: { onSave: "none" },
      // stamps no expiry on Burning
      duration: { units: "inst" },
    });
  });

  it("gives the rope and chain the official checks", () => {
    const rope = named(ItemEnrichers.Rope, "Test Rope");
    expect(rope.stopDefaultActivity).toBe(true);
    expect(rope.additionalActivities.map((entry: any) => [entry.init.name, entry.build.checkOverride.associated[0], entry.build.checkOverride.dc.formula])).toEqual([
      ["Tie Knot", "slt", "10"], ["Burst Rope", "ath", "20"], ["Escape Check", "acr", "15"],
    ]);
    const chain = named(ItemEnrichers.Chain, "Test Chain");
    expect(chain.additionalActivities.map((entry: any) => [entry.init.name, entry.build.checkOverride.dc.formula])).toEqual([
      ["Wrap Chain Check", "13"], ["Escape Check", "18"], ["Burst Chain Check", "20"],
    ]);
    expect(chain.additionalActivities[0].overrides.data.range).toMatchObject({ value: "5", units: "ft" });
    // the wrap is aimed at the bound creature; the chain keeps no use, as the official item
    expect(chain.additionalActivities[0].build.targetOverride.affects).toMatchObject({ count: "1", type: "creature" });
    expect(chain.override.uses).toMatchObject({ max: "" });
    expect(chain.additionalActivities[0].build.targetOverride.affects.special).toContain("Grappled");
    // the bound creature rolls the escape from its own sheet
    for (const item of [rope, chain]) {
      const escape = item.additionalActivities.find((entry: any) => entry.init.name === "Escape Check");
      expect(escape.build.targetOverride.affects.type).toBe("self");
    }
  });

  it("recovers the 2024 ball bearings in 10 minutes", () => {
    const bearings = named(ItemEnrichers.BallBearings, "Ball Bearings");
    const recover = bearings.additionalActivities.find((entry: any) => entry.init.name === "Recover Ball Bearings");
    expect(recover.build.activationOverride).toMatchObject({ type: "minute", value: 10 });
    expect(recover.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-1" });
    expect(recover.build.activationOverride.condition).toContain("delete the spilled area");
    expect(build(ItemEnrichers.BallBearings, { is2014: true }).additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Ball Bearings Save"]);
  });
});

describe("Dungeon Master's Guide (2024) item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (
    Enricher: TEnricher,
    name: string,
    data: Record<string, any> = { name, type: "equipment", system: {} },
    ddbDefinition: Record<string, any> = {},
  ) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: ddbDefinition.ddbName ?? name, ddbDefinition },
  });

  it("rolls the slaying ammunition's extra damage, of DDB's type, on its save", () => {
    const ammo = (subType: string) => ({ type: "Ammunition", grantedModifiers: [{ type: "damage", subType }] });
    const slaying = named(ItemEnrichers.AmmunitionOfSlaying, "Bolt of Slaying", undefined, ammo("force"));
    expect(slaying.activity).toMatchObject({ name: "Slaying Save", activationType: "special", removeDamageParts: true, data: { damage: { onSave: "half" } } });
    expect(slaying.activity.damageParts[0]).toMatchObject({ number: 6, denomination: 10, types: ["force"] });
    // the 2014 Arrow of Slaying's modifier is piercing
    expect(named(ItemEnrichers.AmmunitionOfSlaying, "Arrow of Slaying", undefined, ammo("piercing")).activity.damageParts[0].types).toEqual(["piercing"]);
    // a character's weapon renamed "... of Slaying" keeps its parsed attack
    expect(named(ItemEnrichers.AmmunitionOfSlaying, "Blade of Slaying", undefined, { type: "Longsword" }).activity).toBeNull();
  });

  it("spends the cube's use on each summon cast at level 5, DC 17, +9, without Concentration", async () => {
    const cast = { type: "cast", name: "Summon Fey (Cube of Summoning)", consumption: { targets: [] }, spell: { uuid: "Compendium.x.spells.Item.fey", properties: ["vocal", "somatic", "material"] } };
    const unlinked = { type: "cast", name: "Summon Beast (Cube of Summoning)", spell: {} };
    const fallback = { type: "utility", name: "Cast Summon Fey" };
    const beastFallback = { type: "utility", name: "Cast Summon Beast" };
    const data: any = { name: "Cube of Summoning", type: "equipment", system: { activities: { cast, unlinked, fallback, beastFallback } } };
    const cube = named(ItemEnrichers.CubeOfSummoning, "Cube of Summoning", data);
    expect(cube.stopDefaultActivity).toBe(true);
    await cube.cleanup();
    expect(cast.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
    expect(cast).toMatchObject({ spell: { level: 5, challenge: { save: "17", attack: "9", override: true } }, activation: { type: "action" } });
    expect(cast.spell.properties).toContain("concentration");
    // a linked cast drops its fallback; an unlinked cast goes and its fallback stays
    expect(Object.keys(data.system.activities)).toEqual(["cast", "beastFallback"]);
  });

  it("checks Arcana against 10 plus the picked spell level for the hat's unknown spell", () => {
    const hat = named(ItemEnrichers.HatOfManySpells, "Hat of Many Spells");
    const check = hat.additionalActivities.find((entry: any) => entry.init.name === "Unknown Spell Check");
    expect(check.build.checkOverride).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "10 + @scaling" } });
    expect(check.overrides.data.consumption.scaling).toEqual({ allowed: true, max: "9" });
    expect(hat.additionalActivities.filter((entry: any) => entry.init.type === "cast").map((entry: any) => entry.init.name)).toHaveLength(9);
  });

  it("gives the 2024 Mariner's armor its once-per-dawn recovery and the 2014 armor none", () => {
    const armor = { filterType: "Armor" };
    const data = { name: "Mariner's Hide Armor", type: "equipment", system: { uses: { max: "1" } } };
    const heal = named(ItemEnrichers.MarinersArmor, "Mariner's Hide Armor", data, armor).additionalActivities[0];
    expect(heal.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", addActivityConsume: false });
    // the root reads no item use from its text, so the heal has its own
    const root = named(ItemEnrichers.MarinersArmor, "Mariner's Armor", undefined, armor).additionalActivities[0];
    expect(root.overrides).toMatchObject({ addItemConsume: false, addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(build(ItemEnrichers.MarinersArmor, { is2014: true }).additionalActivities).toEqual([]);
    // a renamed weapon is not armor, and a plain breastplate nicknamed "Mariner's" is not the magic armor
    expect(named(ItemEnrichers.MarinersArmor, "Mariner's Cutlass", undefined, { filterType: "Weapon" }).additionalActivities).toEqual([]);
    expect(named(ItemEnrichers.MarinersArmor, "Mariner's Breastplate", undefined, { filterType: "Armor", ddbName: "Breastplate" }).additionalActivities).toEqual([]);
  });

  it("keeps a Holy Avenger firearm's magazine and adds the aura", () => {
    const Composed = ItemEnrichers.HolyAvenger.withFirearm(ItemEnrichers.Revolver as any);
    const revolver = named(Composed as any, "Holy Avenger Revolver", { name: "Holy Avenger Revolver", type: "weapon", system: {} }, {
      sources: [{ sourceId: 146, sourceType: 1 }],
      properties: [{ name: "Reload", notes: "6" }],
      description: "<p>Reload (6 shots)</p>",
    });
    const names = revolver.additionalActivities.map((activity: any) => activity.init?.name ?? activity.name);
    expect(names).toEqual(expect.arrayContaining(["Holy Avenger Aura", expect.stringContaining("Reload")]));
    expect(revolver.effects.map((effect: any) => effect.name)).toContain("Holy Avenger Aura");
    // the Fiend or Undead attack keeps the weapon damage, so it is a shot as well
    const fiend = { type: "attack", name: "Restriction: When you hit a Fiend or an Undead", damage: { includeBase: true, parts: [] }, consumption: { targets: [] } };
    const data = { name: "Holy Avenger Revolver", type: "weapon", system: { uses: { max: "6" }, activities: { fiend } } };
    revolver.override.func({ enricher: { data } });
    expect(fiend.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("names the Demon Armor unarmed effect for the armor", () => {
    const armor = named(ItemEnrichers.DemonArmor, "Demon Studded Leather");
    expect(armor.effects[0].name).toBe("Demon Studded Leather: Unarmed Strikes");
  });

  it("animates Baba Yaga's broom from the summon table and can render it inanimate", () => {
    const entry = findSRDItemSummon("Baba Yaga's Dancing Broom");
    expect(entry).toMatchObject({ activityName: "Animate", placement: "primary", profiles: [{ creature: "Animated Broom" }] });
    const broom = named(ItemEnrichers.SRDSummonItem, "Baba Yaga's Dancing Broom");
    expect(broom.additionalActivities.map((activity: any) => [activity.init.name, activity.build.activationOverride.type])).toEqual([["Render Broom Inanimate", "bonus"]]);
  });

  it("drops the Vorpal weapon's duplicated flat bonus damage", () => {
    const attack = { type: "attack", damage: { parts: [{ custom: { enabled: true, formula: "+ 3" }, types: [] }, { custom: { enabled: false }, types: ["slashing"], bonus: "30" }] } };
    const data = { name: "Vorpal Glaive", type: "weapon", system: { magicalBonus: 3, activities: { attack } } };
    const vorpal = named(ItemEnrichers.VorpalSword, "Vorpal Glaive", data);
    vorpal.override.func({ enricher: vorpal });
    expect(attack.damage.parts).toHaveLength(1);
    expect(attack.damage.parts[0]).toMatchObject({ bonus: "30" });
  });

  it("keeps the Hag Eye and Spirit Board description utilities free, with charged fallbacks for missing spells", () => {
    expect(named(ItemEnrichers.HagEye, "Hag Eye").activity).toEqual({ noConsumeTargets: true });
    const board = named(ItemEnrichers.SpiritBoard, "Spirit Board");
    expect(board.activity).toEqual({ noConsumeTargets: true });
    expect(board.additionalActivities.map((entry: any) => [entry.init.name, entry.overrides.itemConsumeValue])).toEqual([["Cast Augury", "1"], ["Cast Commune", "3"]]);
  });

  it("gives Niko's Mace's summon cast the printed +9 attack", async () => {
    const cast = { type: "cast", name: "Summon Celestial (Niko's Mace)", spell: { uuid: "Compendium.x.spells.Item.celestial", challenge: { save: null } } };
    await named(ItemEnrichers.NikosMace, "Niko's Mace", { name: "Niko's Mace", type: "weapon", system: { activities: { cast } } }).cleanup();
    expect(cast.spell.challenge).toEqual({ attack: "9", save: null, override: true });
  });
});

describe("Eberron: Forge of the Artificer item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, data: Record<string, any>) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition: {} },
  });

  it("drops Loading from the Repeating Shot weapons and gives the Returning weapons Returning", () => {
    const crossbow = { name: "Repeating Shot Hand Crossbow", type: "weapon", system: { properties: ["amm", "lgt", "lod", "mgc"] } };
    const repeating = named(ItemEnrichers.RepeatingShot, crossbow.name, crossbow);
    repeating.override.func({ enricher: repeating });
    expect(crossbow.system.properties).toEqual(["amm", "lgt", "mgc"]);
    const dagger = { name: "Returning Dagger", type: "weapon", system: { properties: ["fin", "lgt", "thr", "mgc"] } };
    const returning = named(ItemEnrichers.ReturningWeapon, dagger.name, dagger);
    returning.override.func({ enricher: returning });
    expect(dagger.system.properties).toContain("ret");
    // a plain dagger a character nicknamed "Returning Dagger" is left alone
    const plain = { name: "Returning Dagger", type: "weapon", system: { properties: ["fin", "lgt", "thr"] } };
    const nicknamed = build(ItemEnrichers.ReturningWeapon, { name: plain.name, data: plain, ddbParser: { ...parser, data: plain, originalName: plain.name, ddbName: "Dagger" } });
    nicknamed.override.func({ enricher: nicknamed });
    expect(plain.system.properties).not.toContain("ret");
  });

  it("lights the Dazzling weapons but not the family root", () => {
    const sword = named(ItemEnrichers.DazzlingWeapon, "Dazzling Longsword", { name: "Dazzling Longsword", type: "weapon", system: {} });
    expect(sword.additionalActivities.map((entry: any) => [entry.init.name, entry.build.activationOverride.type])).toEqual([["Shed Light", "bonus"]]);
    expect(sword.effects.length).toBeGreaterThan(0);
    expect(sword.keepParsedActivities).toBe(true);
    // the parsed reaction save: hidden until attuned, aimed at the attacker
    const save = { type: "save", range: {}, target: {}, activation: { type: "reaction", value: 1 } };
    const swordData = { name: "Dazzling Longsword", type: "weapon", system: { activities: { save } } };
    sword.override.func({ enricher: { data: swordData } });
    expect(save).toMatchObject({
      visibility: { requireMagic: true },
      range: { units: "self" },
      target: { affects: { count: "1", type: "creature" } },
      activation: { type: "reaction", condition: expect.stringContaining("hit by an attack roll") },
    });
    const root = named(ItemEnrichers.DazzlingWeapon, "Dazzling Weapon", { name: "Dazzling Weapon", type: "consumable", system: {} });
    expect(root.additionalActivities).toEqual([]);
  });

  it("recovers a spell slot of level 1 to 3 with the Spell-Refueling Ring", () => {
    const ring = named(ItemEnrichers.SpellRefuelingRing, "Spell-Refueling Ring", { name: "Spell-Refueling Ring", type: "equipment", system: {} });
    // the dialog offers scaling values 1 to 3, the first being no increase: levels 1 to 3
    expect(ring.activity.data.consumption).toMatchObject({
      scaling: { allowed: true, max: "3" },
      targets: [{ type: "itemUses", value: "1" }, { type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level" } }],
    });
    // a Mind Sharpener a character nicknamed "Spell-Refueling Ring" gains no slot recovery
    const nicknamed = build(ItemEnrichers.SpellRefuelingRing, { name: "Spell-Refueling Ring", data: {}, ddbParser: { ...parser, originalName: "Spell-Refueling Ring", ddbName: "Mind Sharpener" } });
    expect(nicknamed.activity).toBeNull();
  });

  it("aims the Repulsion Shield's reaction at the attacker", () => {
    const shield = named(ItemEnrichers.RepulsionShield, "Repulsion Shield", { name: "Repulsion Shield", type: "equipment", system: {} });
    expect(shield.activity).toMatchObject({ name: "Repulse", activationType: "reaction", data: { target: { affects: { count: "1", type: "creature" } } } });
  });
});

describe("Heroes of the Borderlands, Hellfire Club and Faerûn item pass (2026-12-02)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, data: Record<string, any> = { name, type: "equipment", system: {} }) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition: {} },
  });

  it("splits the Spiked Shield into Spike Salvo and Shield Bash", () => {
    const shield = named(ItemEnrichers.SpikedShield, "Spiked Shield");
    expect(shield.activity).toMatchObject({ name: "Spike Salvo", removeDamageParts: true, data: { damage: { onSave: "half" }, target: { template: { type: "cone", size: "30" } } } });
    expect(shield.activity.damageParts[0]).toMatchObject({ number: 3, denomination: 6, types: ["piercing"] });
    const bash = shield.additionalActivities[0];
    expect(bash.init).toMatchObject({ name: "Shield Bash", type: "attack" });
    expect(bash.overrides.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 6, bonus: "@mod" });
  });

  it("coats the kukri once per dawn, the poison save riding the coat", () => {
    const kukri = named(ItemEnrichers.PoisonSoakedKukri, "Poison Soaked Kukri", { name: "Poison Soaked Kukri", type: "weapon", system: {} });
    expect(kukri.addAutoAdditionalActivities).toBe(false);
    const [coat, save] = kukri.additionalActivities;
    expect(coat).toMatchObject({ init: { name: "Coat the Blade", type: "enchant" }, overrides: { activationType: "bonus", addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } } });
    expect(save.build.saveOverride.dc.formula).toBe("13");
    expect(save.overrides.data.damage.onSave).toBe("none");
    const coatEffect = kukri.effects.find((effect: any) => effect.type === "enchant");
    expect(coatEffect.data.flags.ddbimporter).toMatchObject({ activityRiders: [ItemEnrichers.PoisonSoakedKukri.SAVE_ID] });
    // a live record carries DDB's daily use, which the coating spends
    const live = named(ItemEnrichers.PoisonSoakedKukri, "Poison Soaked Kukri", { name: "Poison Soaked Kukri", type: "weapon", system: { uses: { max: "1" } } });
    expect(live.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", addActivityConsume: false });
  });

  it("winds the Mobility Wonder for 24 hours of Speed 30 and sets the poisons' save outcomes", () => {
    const wonder = named(ItemEnrichers.MobilityWonder, "Mobility Wonder");
    expect(wonder.clearAutoEffects).toBe(true);
    expect(wonder.effects[0]).toMatchObject({ activityMatch: "Wind Up", options: { durationSeconds: 86400 } });
    expect(named(ItemEnrichers.Prespra, "Prespra").activity.data.damage.onSave).toBe("none");
    expect(named(ItemEnrichers.Ulcrun, "Ulcrun").activity.data.damage.onSave).toBe("none");
    expect(named(ItemEnrichers.YellowDeath, "Yellow Death").activity.data.damage.onSave).toBe("half");
  });

  it("keeps the Crown of Horns saves, unlinks Frightened from the cone and limits its cast fallbacks to once per dawn or 7 days", () => {
    const crown = named(ItemEnrichers.CrownOfHorns, "Crown of Horns");
    expect(crown.keepParsedActivities).toBe(true);
    const cone = { type: "save", name: "Cone of Undeath", effects: [{ _id: "x" }], duration: { units: "day", value: "365" } };
    const aura = { type: "save", name: "Fear Aura", effects: [{ _id: "x" }], activation: { type: "action" } };
    crown.override.func({ enricher: { data: { system: { activities: { cone, aura } } } } });
    expect(cone).toMatchObject({ effects: [], duration: { units: "inst" } });
    expect(aura).toMatchObject({ effects: [{ _id: "x" }], activation: { type: "special" } });
    expect(crown.additionalActivities.map((entry: any) => entry.init.name)).toEqual(["Cast Power Word Kill", "Cast Teleport"]);
    // the fallbacks for a missing spell keep the casts' limits
    const fallbacks = Object.fromEntries(crown.additionalActivities.filter((entry: any) => entry.init.name.startsWith("Cast ")).map((entry: any) => [entry.init.name, entry.overrides.data.uses]));
    expect(fallbacks["Cast Power Word Kill"]).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(fallbacks["Cast Teleport"]).toEqual({ spent: 0, max: "1", recovery: [] });
  });

  it("gives the Crown of Horns casts the same limits", async () => {
    const teleport = { type: "cast", name: "Teleport (Crown of Horns)", spell: { uuid: "Compendium.x.spells.Item.teleport" }, consumption: { targets: [] } };
    const kill = { type: "cast", name: "Power Word Kill (Crown of Horns)", spell: { uuid: "Compendium.x.spells.Item.pwk" }, consumption: { targets: [] } };
    const crown = named(ItemEnrichers.CrownOfHorns, "Crown of Horns", { name: "Crown of Horns", type: "equipment", system: { activities: { teleport, kill } } });
    await crown.cleanup();
    expect(teleport).toMatchObject({ uses: { max: "1", recovery: [] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } });
    expect(kill).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] } });
    expect(crown.override.retainActivityUseSpent).toBe(true);
  });

  it("makes the Cap of Vanishing's charge apply Invisible for 10 minutes", () => {
    const cap = named(ItemEnrichers.CapOfVanishing, "Cap of Vanishing");
    expect(cap.effects[0]).toMatchObject({ statuses: ["Invisible"], activityMatch: "Vanish", options: { durationSeconds: 600 } });
  });
});

describe("Blossom Rods (2026-12-02)", () => {
  it("puts the sleep pollen in a 30-foot emanation and keeps the rejuvenation at will", () => {
    const rod = build(ItemEnrichers.SomniferousBlossomRod, { name: "Somniferous Blossom Rod" });
    expect(rod.type).toBeNull();
    expect(rod.activity).toMatchObject({
      name: "Sleep Pollen",
      data: { range: { units: "self" }, target: { template: { type: "radius", size: "30" }, affects: { choice: true } } },
    });
    const rejuvenate = rod.additionalActivities[0];
    expect(rejuvenate.init.name).toBe("Rejuvenate Plants");
    expect(rejuvenate.overrides).toMatchObject({ noConsumeTargets: true, data: { target: { template: { type: "cube", size: "5" } } } });
    expect(build(ItemEnrichers.BlossomRod, { name: "Blossom Rod" }).activity.name).toBe("Sleep Pollen");
  });

  it("moves the Budding rod's daily use onto Plant Growth and makes Druidcraft free", async () => {
    const druidcraft = { type: "cast", name: "Druidcraft (Budding Blossom Rod)", consumption: { targets: [{ type: "itemUses" }] } };
    const plantGrowth = { type: "cast", name: "Plant Growth (Budding Blossom Rod)", consumption: { targets: [{ type: "itemUses" }] } } as any;
    const data: any = { name: "Budding Blossom Rod", type: "equipment", system: { uses: { spent: 1, max: "1" }, activities: { druidcraft, plantGrowth } } };
    await build(ItemEnrichers.BuddingBlossomRod, { name: "Budding Blossom Rod", data }).cleanup();
    expect(druidcraft.consumption.targets).toEqual([]);
    expect(plantGrowth.uses).toMatchObject({ max: "1", spent: 1 });
    expect(data.system.uses.max).toBe("");
  });
});


describe("Netheril's Fall, Lorwyn, Drops and play-along item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, data: Record<string, any> = { name, type: "equipment", system: {} }, ddbDefinition: Record<string, any> = {}) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition },
  });

  it("counts the bracelet's three beads and applies the Athletics Advantage from a pluck", () => {
    const bracelet = named(ItemEnrichers.MythallarBracelet, "Mythallar Bracelet");
    expect(bracelet.clearAutoEffects).toBe(true);
    expect(bracelet.activity).toMatchObject({ name: "Pluck a Bead", addItemConsume: true, data: { duration: { value: "1", units: "minute" } } });
    expect(bracelet.override.uses).toMatchObject({ max: "3", recovery: [] });
    expect(bracelet.effects[0]).toMatchObject({ activityMatch: "Pluck a Bead", options: { transfer: false, durationSeconds: 60 } });
  });

  it("flies from the cloak's activation, with the radiant damage its own roll", () => {
    const cloak = named(ItemEnrichers.MythallarCloak, "Mythallar Cloak");
    expect(cloak.type).toBe("utility");
    expect(cloak.activity).toMatchObject({ name: "Activate the Cloak", activationType: "bonus" });
    const [strike] = cloak.additionalActivities;
    expect(strike).toMatchObject({ init: { name: "Radiant Strike", type: "damage" }, overrides: { noConsumeTargets: true } });
    expect(strike.build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["radiant"] });
    const keys = cloak.effects[0].changes.map((change: any) => change.key);
    expect(keys).toEqual(["system.attributes.movement.speeds.fly", "system.attributes.movement.hover"]);
  });

  it("summons the magen within 30 feet on a use restored by hand, with the control check", () => {
    const bell = named(ItemEnrichers.MagenHandbell, "Magen Handbell");
    expect(bell.activity).toMatchObject({ noTemplate: true, addActivityConsume: true, data: { range: { value: "30" }, duration: { value: "1", units: "hour" }, uses: { max: "1", recovery: [] }, roll: { formula: "1d6" } } });
    expect(bell.additionalActivities[0].build.checkOverride).toMatchObject({ ability: "cha", associated: ["per"], dc: { formula: "15" } });
    expect(bell.override.retainActivityUseSpent).toBe(true);
    // a live record carries DDB's one use, which the summon spends instead
    const live = named(ItemEnrichers.MagenHandbell, "Magen Handbell", { name: "Magen Handbell", type: "equipment", system: { uses: { max: "1", recovery: [] } } });
    expect(live.activity).toMatchObject({ noConsumeTargets: true, addItemConsume: true, addActivityConsume: false });
    expect(live.activity.data.uses).toBeUndefined();
  });

  it("rolls the battery's charges and heals the amulet's wearer by an entered amount", () => {
    expect(named(ItemEnrichers.ArcaneBattery, "Arcane Battery").activity.data.roll).toMatchObject({ formula: "1d4 + 1", visible: true });
    const amulet = named(ItemEnrichers.AmuletOfRetributiveHealing, "Amulet of Retributive Healing");
    expect(amulet.type).toBe("heal");
    expect(amulet.activity.data.healing).toMatchObject({ custom: { enabled: true, formula: "0" } });
  });

  it("adds the Salubrious tint only to armor records", () => {
    const plate = named(ItemEnrichers.SalubriousArmor, "Salubrious Plate Armor", { name: "Salubrious Plate Armor", type: "equipment", system: { armor: { value: 18 } } }, { filterType: "Armor" });
    expect(plate.additionalActivities[0].init.name).toBe("Reddish Tint");
    expect(plate.effects[0]).toMatchObject({ options: { expiry: "targetEnd" } });
    const root = named(ItemEnrichers.SalubriousArmor, "Salubrious Armor", { name: "Salubrious Armor", type: "equipment", system: { armor: { value: null } } }, { filterType: "Armor" });
    expect(root.additionalActivities).toEqual([]);
    expect(root.effects).toEqual([]);
  });

  it("changes the climber's ammunition only, not the longbow-typed root", () => {
    expect(named(ItemEnrichers.ClimbersAmmunition, "Climber's Arrow", { name: "Climber's Arrow", type: "consumable", system: {} }).activity).toMatchObject({ activationType: "special" });
    expect(named(ItemEnrichers.ClimbersAmmunition, "Climber's Ammunition", { name: "Climber's Ammunition", type: "weapon", system: {} }).activity).toBeNull();
  });

  it("rebukes with the cloak's lightning or thunder as a save, dropping DDB's cast", async () => {
    const cloak = named(ItemEnrichers.StormwalkersCloak, "Stormwalker's Cloak");
    expect(cloak.stopDefaultActivity).toBe(true);
    const [feedback] = cloak.additionalActivities;
    expect(feedback).toMatchObject({ init: { name: "Shocking Feedback", type: "save" }, overrides: { addItemConsume: true, data: { damage: { onSave: "half" } } } });
    expect(feedback.build).toMatchObject({ saveOverride: { ability: ["dex"], dc: { formula: "13" } }, activationOverride: { type: "reaction" } });
    expect(feedback.build.damageParts[0]).toMatchObject({ number: 2, denomination: 10, types: ["lightning", "thunder"] });
    const cast = { type: "cast", name: "Hellish Rebuke (Stormwalker's Cloak)", spell: { uuid: "Compendium.x.spells.Item.rebuke" } };
    const shipped = named(ItemEnrichers.StormwalkersCloak, "Stormwalker's Cloak", { name: "Stormwalker's Cloak", type: "equipment", system: { activities: { cast, feedback: { type: "save", name: "Shocking Feedback" } } } });
    await shipped.cleanup();
    expect(Object.keys(shipped.data.system.activities)).toEqual(["feedback"]);
  });

  it("spends the pearl's dawn item use on its cast, as the official pearl, and keeps the battery spent", async () => {
    const cast = { type: "cast", name: "Teleport (Traveler's Pearl)", spell: { uuid: "Compendium.x.spells.Item.teleport" }, uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } };
    const pearl = named(ItemEnrichers.TravelersPearl, "Traveler's Pearl", { name: "Traveler's Pearl", type: "equipment", system: { activities: { cast } } });
    expect(pearl.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(pearl.stopDefaultActivity).toBe(true);
    await pearl.cleanup();
    expect(cast).toMatchObject({ uses: { max: "" }, consumption: { targets: [{ type: "itemUses", value: "1" }] } });
    expect(named(ItemEnrichers.EnsorcelledMissive, "Ensorcelled Missive").activity).toMatchObject({ name: "Use Scroll", activationType: "action", data: { duration: { units: "inst" } } });
    expect(named(ItemEnrichers.ArcaneBattery, "Arcane Battery").override.retainUseSpent).toBe(true);
  });

  it("silences the satchel's target and zeroes the climber's ammunition damage", () => {
    expect(named(ItemEnrichers.SilencingSatchel, "Silencing Satchel").effects[0]).toMatchObject({ statuses: ["Cursed", "Silenced"], options: { durationSeconds: 60 } });
    const arrow = named(ItemEnrichers.ClimbersAmmunition, "Climber's Arrow", { name: "Climber's Arrow", type: "consumable", system: {} });
    expect(arrow.override.data.system.damage).toMatchObject({ replace: true, base: { custom: { enabled: true, formula: "0" } } });
  });

  it("gives the golden idol's casts their own dawn uses and leaves the transformation free", async () => {
    const augury = { type: "cast", name: "Augury (Golden Idol of Good Fortunes (DMLS))", spell: { uuid: "Compendium.x.spells.Item.augury" }, consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    const globe = { type: "cast", name: "Globe of Invulnerability (Golden Idol of Good Fortunes (DMLS))", spell: { uuid: "Compendium.x.spells.Item.globe" }, consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    const idol = named(ItemEnrichers.GoldenIdolOfGoodFortunes, "Golden Idol of Good Fortunes (DMLS)", {
      name: "Golden Idol of Good Fortunes (DMLS)",
      type: "equipment",
      system: { uses: { spent: 1, max: "2", recovery: [{ period: "dawn", type: "recoverAll" }] }, activities: { augury, globe } },
    });
    expect(idol.activity).toMatchObject({ name: "Transform Valuables", noConsumeTargets: true });
    await idol.cleanup();
    expect(augury).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(globe).toMatchObject({ uses: { max: "1" }, activation: { type: "action", condition: "While holding the idol" } });
    expect(idol.data.system.uses.max).toBe("");
    // DDB's one spent use goes to the first cast
    expect(augury).toMatchObject({ uses: { spent: 1 } });
    expect(globe).toMatchObject({ uses: { spent: 0 } });
  });

  it("shares the idol's spent count with the fallback of a spell missing from the compendium", async () => {
    const augury = { type: "cast", name: "Augury (Golden Idol of Good Fortunes)", consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    const fallback = { type: "utility", name: "Cast Augury", uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } };
    const globe = { type: "cast", name: "Globe of Invulnerability (Golden Idol of Good Fortunes)", spell: { uuid: "Compendium.x.spells.Item.globe" }, consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    const idol = named(ItemEnrichers.GoldenIdolOfGoodFortunes, "Golden Idol of Good Fortunes", {
      name: "Golden Idol of Good Fortunes",
      type: "equipment",
      system: { uses: { spent: 2, max: "2", recovery: [{ period: "dawn", type: "recoverAll" }] }, activities: { augury, fallback, globe } },
    });
    await idol.cleanup();
    expect(Object.keys(idol.data.system.activities)).toEqual(["fallback", "globe"]);
    expect(fallback.uses.spent).toBe(1);
    expect(globe).toMatchObject({ uses: { spent: 1 } });
    expect(idol.data.system.uses.max).toBe("");
  });
});

describe("Arcana Unleashed item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, data: Record<string, any> = { name, type: "equipment", system: {} }) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition: {} },
  });

  it("triggers the dispelling ammunition on damage rather than as an action", () => {
    const arrow = named(ItemEnrichers.DispellingAmmunition, "Dispelling Arrows", { name: "Dispelling Arrows", type: "consumable", system: {} });
    expect(arrow.activity).toMatchObject({
      name: "Dispelling Effect",
      targetType: "creature",
      targetCount: 1,
      noConsumeTargets: true,
      data: { activation: { type: "special", value: null, override: true }, duration: { units: "inst" } },
    });
  });

  it("gives each of the Dissuader's properties its own dawn use, the aura's save in its region", () => {
    const staff = named(ItemEnrichers.Dissuader, "Dissuader", { name: "Dissuader", type: "weapon", system: {} });
    expect(staff.addAutoAdditionalActivities).toBe(false);
    expect(staff.activity).toMatchObject({ data: { duration: { units: "inst" } } });
    const [aura, save, repel] = staff.additionalActivities;
    expect(aura).toMatchObject({ init: { name: "Dissuading Aura" }, build: { targetOverride: { template: { type: "radius", size: "30" } } }, overrides: { data: { uses: { max: "1" } } } });
    expect(aura.overrides.data.behaviors[0].name).toBe("Dissuading Aura Save");
    expect(JSON.stringify(aura.overrides.data.behaviors[0])).toContain("tokenTurnEnd");
    expect(JSON.stringify(aura.overrides.data.behaviors[0])).toContain("\"oncePerTurn\":false");
    expect(save).toMatchObject({ init: { name: "Dissuading Aura Save", type: "save" }, build: { saveOverride: { ability: ["wis"], dc: { formula: "15" } } } });
    expect(repel).toMatchObject({ init: { name: "Repel", type: "save" }, build: { activationOverride: { type: "reaction" }, saveOverride: { ability: ["str"], dc: { formula: "15" } } }, overrides: { addActivityConsume: true, data: { target: { affects: { choice: true } } } } });
    expect(staff.effects[0]).toMatchObject({ activityMatch: "Dissuading Aura Save", statuses: ["Frightened"], options: { expiry: "targetStart" } });
  });

  it("moves the Dissuader's spent item use onto the Calm Emotions cast", async () => {
    const calm = { type: "cast", name: "Calm Emotions (Dissuader)", spell: { uuid: "Compendium.x.spells.Item.calm" }, consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    const staff = named(ItemEnrichers.Dissuader, "Dissuader", {
      name: "Dissuader",
      type: "weapon",
      system: { uses: { spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, activities: { calm } },
    });
    await staff.cleanup();
    expect(calm).toMatchObject({ uses: { spent: 1, max: "1" }, consumption: { targets: [{ type: "activityUses" }] }, spell: { challenge: { save: "15", override: true } } });
    expect(staff.data.system.uses.max).toBe("");
  });

  it("frees the trophy's Mage Hand and spends the item's dawn use on Dispel Magic on a hit", async () => {
    const hand = { type: "cast", name: "Mage Hand (Spell Duelist's Trophy)", spell: { uuid: "Compendium.x.spells.Item.hand" }, uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } };
    const dispel = { type: "cast", name: "Dispel Magic (Spell Duelist's Trophy)", spell: { uuid: "Compendium.x.spells.Item.dispel" }, uses: { spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } };
    const trophy = named(ItemEnrichers.SpellDuelistsTrophy, "Spell Duelist's Trophy", { name: "Spell Duelist's Trophy", type: "equipment", system: { uses: { spent: 0, max: "1", recovery: [] }, activities: { hand, dispel } } });
    expect(trophy.stopDefaultActivity).toBe(true);
    const fallback = trophy.additionalActivities.find((activity: any) => activity.init.name === "Cast Dispel Magic");
    expect(fallback.build).toMatchObject({ activationOverride: { type: "special" }, targetOverride: { affects: { count: "1", type: "creature" } } });
    expect(trophy.override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [{ period: "dawn" }] } });
    await trophy.cleanup();
    expect(hand).toMatchObject({ uses: { max: "" }, consumption: { targets: [] } });
    expect(dispel).toMatchObject({ uses: { max: "" }, consumption: { targets: [{ type: "itemUses", value: "1" }] }, activation: { type: "special", override: true }, range: { units: "spec", special: "The creature hit by the triggering melee spell attack", override: true }, target: { affects: { count: "1", type: "creature" } } });
    // the munched record's spent cast use becomes the item's
    expect(trophy.data.system.uses.spent).toBe(1);
  });

  it("rolls the wand of slumber's last-charge d20 and builds its Sleep and Catnap casts", () => {
    const activities = named(ItemEnrichers.WandOfSlumber, "Wand of Slumber").additionalActivities;
    expect(activities.map((entry: any) => entry.init.name)).toEqual(["Sleep", "Catnap", "Last Charge Check"]);
    expect(activities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(activities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "3" });
    const check = activities[2];
    expect(check).toMatchObject({ init: { name: "Last Charge Check" }, overrides: { data: { roll: { formula: "1d20" } } } });
    expect(named(ItemEnrichers.WandOfSlumber, "Wand of Slumber").override).toMatchObject({ retainUseSpent: true, uses: { max: "7" } });
  });

  it("builds the nightingale's casts DDB does not ship, at DC 18", () => {
    const bird = named(ItemEnrichers.QueenEhlissasMarvelousNightingale, "Queen Ehlissa's Marvelous Nightingale");
    const names = bird.additionalActivities.map((entry: any) => entry.init.name);
    expect(names).toEqual(ItemEnrichers.QueenEhlissasMarvelousNightingale.SPELLS);
    expect(names).toEqual(expect.arrayContaining(["Slow", "Zone of Truth", "Counterspell"]));
    expect(bird.additionalActivities[0].build.spellOverride.challenge).toMatchObject({ save: "18", override: true });
  });

  it("casts the nightingale's ensemble spells as a Bonus Action, leaving Counterspell a Reaction", async () => {
    const casts = await parsedCasts(ItemEnrichers.QueenEhlissasMarvelousNightingale, ["Slow", "Counterspell"], {
      name: "Queen Ehlissa's Marvelous Nightingale",
      ddbParser: { ...parser, originalName: "Queen Ehlissa's Marvelous Nightingale" },
    });
    expect(casts.Slow).toMatchObject({ activation: { type: "bonus", override: true }, consumption: { targets: [{ type: "itemUses", value: "2" }] } });
    expect(casts.Counterspell.activation).toMatchObject({ type: "reaction", override: true });
    expect(casts.Counterspell).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(casts.Counterspell.activation.condition).toMatch(/Verbal, Somatic, or Material components, while the nightingale sings$/);
    const counter2014: any = { activation: {}, consumption: { targets: [] } };
    ItemEnrichers.QueenEhlissasMarvelousNightingale.reshape("Counterspell", counter2014, true);
    expect(counter2014.activation.condition).toBe("When you see a creature within 60 feet casting a spell, while the nightingale sings");
  });

  it("makes the nightingale's Zone of Truth a free aura that takes no action", () => {
    const zone: any = { activation: { type: "action", value: 1 }, range: { value: "60", units: "ft" }, consumption: { targets: [] } };
    ItemEnrichers.QueenEhlissasMarvelousNightingale.reshape("Zone of Truth", zone);
    expect(zone).toMatchObject({
      activation: { type: "special", value: null, override: true },
      range: { units: "spec", override: true },
      uses: { max: "" },
      consumption: { targets: [] },
    });
  });
});

describe("Arcana Unleashed: Deadfall item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, data: Record<string, any> = { name, type: "equipment", system: {} }) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition: {} },
  });
  const castNames = (enricher: any) => enricher.additionalActivities
    .filter((activity: any) => activity.init.type === "cast")
    .map((activity: any) => activity.init.name);

  it("casts the ominous crystal ball's Hex and Scrying at will at DC 17 and names its Reaction", async () => {
    const ball = named(ItemEnrichers.CrystalBallOfOminousPortent, "Crystal Ball of Ominous Portent");
    expect(ball.activity).toMatchObject({
      name: "Ominous Portent",
      activationType: "reaction",
      noConsumeTargets: true,
      addActivityConsume: true,
      data: { uses: { max: "1", recovery: [{ period: "dawn" }] }, duration: { units: "inst" } },
    });
    expect(ball.override).toMatchObject({ retainActivityUseSpent: true });
    expect(castNames(ball)).toEqual([]);
    const fallback = (name: string) => ball.additionalActivities.find((activity: any) => activity.init.name === name).build.activationOverride;
    expect(fallback("Cast Hex")).toMatchObject({ type: "bonus" });
    expect(fallback("Cast Scrying")).toMatchObject({ type: "minute", value: 10 });
    const casts = await parsedCasts(ItemEnrichers.CrystalBallOfOminousPortent, ["Hex", "Scrying"], {
      name: "Crystal Ball of Ominous Portent",
      ddbParser: { ...parser, originalName: "Crystal Ball of Ominous Portent", ddbName: "Crystal Ball of Ominous Portent", ddbDefinition: {} },
    });
    expect(casts.Hex).toMatchObject({ uses: { max: "" }, consumption: { targets: [] } });
    // Hex has no save; Scrying carries the orb's DC
    expect(casts.Hex.spell.challenge).toEqual({});
    expect(casts.Scrying.spell.challenge).toMatchObject({ save: "17", override: true });
    // the munch's text-built item use is spent by nothing once the Reaction has its own
    ball.data.system.uses = { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] };
    await ball.cleanup();
    expect(ball.data.system.uses).toMatchObject({ max: "", recovery: [] });
  });

  it("casts the masquerader's Alter Self at will without Concentration", async () => {
    const alter = { type: "cast", name: "Alter Self", spell: { uuid: "Compendium.x.spells.Item.alter", properties: ["vocal", "somatic", "material"] }, uses: { max: "", recovery: [] }, consumption: { targets: [] } };
    const brooch = named(ItemEnrichers.MasqueradersBrooch, "Masquerader's Brooch", { name: "Masquerader's Brooch", type: "equipment", system: { activities: { alter } } });
    expect(brooch.activity).toMatchObject({ name: "Illusory Fashion", activationType: "bonus", targetType: "self", data: { duration: { value: "1", units: "hour" } } });
    await brooch.cleanup();
    expect(alter.spell.properties).toContain("concentration");
    expect(alter).toMatchObject({ activation: { type: "action", override: true }, uses: { max: "" }, consumption: { targets: [] } });
  });

  it("casts the ring of candor's Zone of Truth once per dawn at DC 13", async () => {
    const ring = named(ItemEnrichers.RingOfCandor, "Ring of Candor");
    expect(ring.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Cast Zone of Truth"]);
    const { "Zone of Truth": cast } = await parsedCasts(ItemEnrichers.RingOfCandor, ["Zone of Truth"], {
      name: "Ring of Candor",
      ddbParser: { ...parser, originalName: "Ring of Candor", ddbName: "Ring of Candor", ddbDefinition: {} },
    });
    expect(cast).toMatchObject({ uses: { max: "1" }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(cast.spell.challenge).toMatchObject({ save: "13" });
    expect(ring.override).toMatchObject({ retainActivityUseSpent: true });
  });

  it("transforms the bracelet and trick weapons with a self enchant that renames them, makes them improvised and hides their attacks", () => {
    for (const [Enricher, name, form] of [[ItemEnrichers.SnipersBracelet, "Sniper's Bracelet Longbow", "Bracelet"], [ItemEnrichers.TrickWeaponDisguise, "Trick Dagger", "Mundane Item"]] as const) {
      const enricher = named(Enricher, name, { name, type: "weapon", system: {} });
      const [transform] = enricher.additionalActivities;
      expect(transform).toMatchObject({
        init: { name: "Transform", type: "enchant" },
        overrides: { activationType: "action", noeffect: false, data: { enchant: { self: true }, restrictions: { type: "weapon", allowMagical: true } } },
      });
      const [effect] = enricher.effects;
      expect(effect).toMatchObject({ name: `${form} Form`, type: "enchant", activityMatch: "Transform" });
      expect(effect.data._id).toHaveLength(16);
      const changes = Object.fromEntries(effect.changes.map((change: any) => [change.key, change.value]));
      expect(changes).toMatchObject({ "name": `{} (${form})`, "system.type.value": "improv", "activities[enchant].name": "Revert to Weapon", "activities[attack].visibility.level.min": "1", "activities[attack].visibility.level.max": "0" });
    }
    // DDB's family root is ammunition, which the weapon-only enchant cannot apply to
    const root = named(ItemEnrichers.SnipersBracelet, "Sniper's Bracelet", { name: "Sniper's Bracelet", type: "consumable", system: {} });
    expect(root.additionalActivities).toEqual([]);
    expect(root.effects).toEqual([]);
  });

  it("spends the censer's charges on its spells and its own dawn use on Protective Incense", () => {
    const censer = named(ItemEnrichers.SpiritBindingCenser, "Spirit-Binding Censer");
    expect(censer.activity).toMatchObject({
      name: "Protective Incense",
      noConsumeTargets: true,
      addActivityConsume: true,
      data: { uses: { max: "1" }, target: { affects: { choice: true }, template: { type: "radius", size: "30" } }, duration: { value: "1", units: "hour" } },
    });
    expect(castNames(censer)).toEqual(["Bless", "Circle of Power", "Dispel Magic", "Remove Curse"]);
    const circle = censer.additionalActivities.find((activity: any) => activity.init.name === "Circle of Power");
    expect(circle.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "5" });
    expect(censer.effects[0]).toMatchObject({ name: "Protective Incense", activityMatch: "Protective Incense" });
    expect(censer.override).toMatchObject({ retainUseSpent: true, retainActivityUseSpent: true, uses: { max: "10" } });
  });

  it("spends a Thayan sword charge per smite and gives Resurgent Warrior its own dawn use", async () => {
    const sword = named(ItemEnrichers.ThayanSword, "Thayan Longsword", { name: "Thayan Longsword", type: "weapon", system: {} });
    expect(castNames(sword)).toEqual([]);
    const smites = await parsedCasts(ItemEnrichers.ThayanSword, ["Searing Smite", "Thunderous Smite", "Wrathful Smite"], {
      name: "Thayan Longsword",
      ddbParser: { ...parser, originalName: "Thayan Longsword", ddbName: "Thayan Longsword", ddbDefinition: {} },
    });
    expect(Object.values(smites).map((cast: any) => cast.consumption.targets[0].value)).toEqual(["1", "1", "1"]);
    const resurgent = sword.additionalActivities.find((activity: any) => activity.init.name === "Resurgent Warrior");
    expect(resurgent).toMatchObject({ overrides: { addActivityConsume: true, data: { uses: { max: "1" } } } });
    expect(sword.override).toMatchObject({ retainUseSpent: true, uses: { max: "4", recovery: [{ formula: "1d4" }] } });
  });
});

describe("Lairs of Etharis item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  // `description` is a stand-in for the rules text, not the book's wording
  const named = (Enricher: TEnricher, name: string, { description = "", data = { name, type: "equipment", system: {} } }: { description?: string; data?: Record<string, any> } = {}) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, originalName: name, ddbName: name, ddbDefinition: { description } },
  });

  it("marks the oiled weapon magical so the +2 applies, for 1 minute, with the action from the text", () => {
    const oil = named(ItemEnrichers.ArcaneOil, "Arcane Oil", { description: "As an action, coat one weapon." });
    expect(oil.activity).toMatchObject({ name: "Coat Weapon", activationType: "action", data: { duration: { value: "1", units: "minute" }, restrictions: { type: "weapon", allowMagical: false } } });
    // one restriction cannot take a weapon and ammunition, so the ammunition has its own activity
    const [ammunition] = oil.additionalActivities;
    expect(ammunition).toMatchObject({
      init: { name: "Coat Ammunition", type: "enchant" },
      overrides: { addItemConsume: true, activationType: "action", data: { restrictions: { type: "consumable", categories: ["ammo"], allowMagical: false } } },
    });
    const bonusOil = named(ItemEnrichers.ArcaneOil, "Arcane Oil", { description: "Take a Bonus Action to coat one weapon." });
    expect(bonusOil.activity.activationType).toBe("bonus");
    expect(bonusOil.additionalActivities[0].overrides.activationType).toBe("bonus");
    const [effect] = oil.effects;
    expect(effect.activitiesMatch).toEqual(["Coat Weapon", "Coat Ammunition"]);
    expect(effect.magicalBonus).toMatchObject({ bonus: "2" });
    // makeMagical defaults on: without the Magical property dnd5e ignores the bonus
    expect(effect.magicalBonus.makeMagical).toBeUndefined();
  });

  it("spends the coat's three uses on Enhance Spell, by the day or back at dawn as the text says", () => {
    const daily = named(ItemEnrichers.CoatOfLies, "Coat of Lies", { description: "Three times per day you can activate it." });
    expect(daily.activity).toMatchObject({ name: "Enhance Spell", activationType: "bonus", targetType: "self", addItemConsume: true, itemConsumeValue: "1" });
    expect(daily.override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [{ period: "day", type: "recoverAll" }] } });
    const charged = named(ItemEnrichers.CoatOfLies, "Coat of Lies", { description: "It has 3 charges and regains all expended charges daily at dawn." });
    expect(charged.override.uses.recovery).toEqual([{ period: "dawn", type: "recoverAll" }]);
    expect(daily.effects[0]).toMatchObject({ activityMatch: "Enhance Spell", options: { transfer: false, expiry: "turnStart" }, daeSpecialDurations: ["1Spell"] });
    // a modifier granting Advantage on every Charisma check is narrowed to Deception
    const data = {
      name: "Coat of Lies",
      effects: [{ name: "Coat of Lies", system: { changes: [{ key: "system.abilities.cha.check.roll.mode", value: "1" }, { key: "system.attributes.ac.bonus", value: "1" }] } }],
    };
    daily.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change) => change.key)).toEqual(["system.skills.dec.roll.mode", "system.attributes.ac.bonus"]);
  });

  it("names the glass shards, the slow fall and the gunk's summon", () => {
    expect(named(ItemEnrichers.GlassStuddedArmor, "Glass-Studded Armor").activity).toMatchObject({
      name: "Glass Shards",
      activationType: "special",
      targetType: "creature",
      data: { range: { units: "spec" }, damage: { parts: [{ bonus: "3", types: ["piercing"] }] } },
    });
    expect(named(ItemEnrichers.KnifewingCape, "Knifewing Cape").activity).toMatchObject({ name: "Slow Fall", activationType: "special" });
    const gunk = named(ItemEnrichers.ReadyGunk, "Ready Gunk");
    expect(gunk.activity).toMatchObject({ name: "Summon Item", activationType: "bonus", targetType: "object", targetCount: "1", noTemplate: true, addItemConsume: true, data: { range: { value: "30", units: "ft" } } });
    expect(gunk.override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [] } });
  });

  it("poisons with Disadvantage on Strength and Dexterity saves in one effect", () => {
    const venom = named(ItemEnrichers.LindwyrmVenom, "Lindwyrm Venom", { data: { name: "Lindwyrm Venom", type: "consumable", system: {} } });
    expect(venom.clearAutoStatusEffect).toBe(true);
    // the parse leaves onSave blank; the consumable spends its own quantity
    expect(venom.activity).toMatchObject({ activationType: "action", targetType: "creature", targetCount: "1", data: { range: { units: "touch" }, damage: { onSave: "none" } } });
    expect(venom.activity.addItemConsume).toBeUndefined();
    expect(venom.override).toEqual({});
    // the wondrous printing gets one kept-spent use to spend
    const wondrous = named(ItemEnrichers.LindwyrmVenom, "Lindwyrm Venom");
    expect(wondrous.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(wondrous.override).toMatchObject({ retainUseSpent: true, uses: { max: "1" } });
    const [effect] = venom.effects;
    expect(effect).toMatchObject({ statuses: ["Poisoned"], options: { transfer: false, durationSeconds: 60 } });
    // suppressed on a creature immune to Poisoned
    expect(JSON.stringify(effect.data.system.conditions)).toContain("traits.ci.value");
    expect(effect.changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.abilities.str.save.roll.mode", "-1"],
      ["system.abilities.dex.save.roll.mode", "-1"],
    ]);
  });

  it("forces a lycanthrope's humanoid form on a hit from any lycan weapon, and gives the root nothing", () => {
    const sword = named(ItemEnrichers.LycanWeapon, "Lycan Longsword", { data: { name: "Lycan Longsword", type: "weapon", system: {} } });
    const [save] = sword.additionalActivities;
    expect(save).toMatchObject({ init: { name: "Force Humanoid Form", type: "save" } });
    expect(save.build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "10" } });
    expect(save.build.activationOverride).toMatchObject({ type: "special" });
    expect(named(ItemEnrichers.LycanWeapon, "Lycan Weapon", { data: { name: "Lycan Weapon", type: "consumable", system: {} } }).additionalActivities).toEqual([]);
  });

  it("casts the wand's Silence at DC 15 for a charge and checks the last charge", async () => {
    const wand = named(ItemEnrichers.WandOfSilence, "Wand of Silence");
    const names = wand.additionalActivities.map((activity: any) => activity.init.name);
    expect(names).toEqual(["Cast Silence", "Last Charge Check"]);
    const { Silence: cast } = await parsedCasts(ItemEnrichers.WandOfSilence, ["Silence"], {
      name: "Wand of Silence",
      ddbParser: { ...parser, originalName: "Wand of Silence", ddbName: "Wand of Silence", ddbDefinition: { description: "" } },
    });
    expect(cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(cast.spell.challenge).toMatchObject({ save: "15", override: true });
    expect(wand.override).toMatchObject({ retainUseSpent: true, uses: { max: "7", recovery: [{ period: "dawn", formula: "1d6 + 1" }] } });
  });
});

describe("Dungeons of Drakkenheim item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous" }: { data?: Record<string, any>; parsingType?: string } = {}) => build(Enricher, {
    name,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "" } },
  });
  const weapon = (Enricher: TEnricher, name: string) => named(Enricher, name, { data: { name, type: "weapon", system: {} }, parsingType: "weapon" });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init.name);

  it("gives every seal the guardians' rebuke, replacing the parsed utility unless the seal is a weapon", () => {
    const crest = named(ItemEnrichers.ChancellorsCrest, "Chancellor's Crest");
    expect(crest.stopDefaultActivity).toBe(true);
    const rebuke = crest.additionalActivities.find((activity: any) => activity.init.name === "Rebuke Guardians");
    expect(rebuke.build.activationOverride).toMatchObject({ type: "action" });
    expect(rebuke.build.rangeOverride).toMatchObject({ value: "30", units: "ft" });
    expect(rebuke.overrides.data.roll).toMatchObject({ formula: "1d20 + @abilities.cha.mod" });
    const rebuked = crest.effects.find((effect: any) => effect.name === "Rebuked");
    expect(rebuked).toMatchObject({ activityMatch: "Rebuke Guardians", statuses: ["Incapacitated"], daeSpecialDurations: ["isDamaged"], options: { durationSeconds: 60 } });
    expect(rebuked.changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0" });
    // the staff keeps its quarterstaff attack
    expect(weapon(ItemEnrichers.InscrutableStaff, "Inscrutable Staff").stopDefaultActivity).toBe(false);
  });

  it("casts the seals' spells on their own dawn uses or at will", async () => {
    expect(names(named(ItemEnrichers.ChancellorsCrest, "Chancellor's Crest"))).toEqual([
      "Cast Detect Thoughts", "Cast Sending", "Cast Rary's Telepathic Bond", "Rebuke Guardians",
    ]);
    const seal = named(ItemEnrichers.StewardsSeal, "Steward's Seal");
    expect(names(seal)).not.toContain("Mage Hand");
    const sealCasts = await parsedCasts(ItemEnrichers.StewardsSeal, ["Mage Hand", "Telekinesis"], {
      name: "Steward's Seal",
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Steward's Seal", ddbName: "Steward's Seal", ddbDefinition: { description: "" } },
    });
    expect(sealCasts["Mage Hand"]).toMatchObject({ uses: { max: "" }, consumption: { targets: [] } });
    expect(sealCasts.Telekinesis).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(names(seal)).toContain("Cast Mage Hand");
    expect(seal.override).toEqual({ retainActivityUseSpent: true });
    const signet = named(ItemEnrichers.SpymastersSignet, "Spymaster's Signet");
    expect(names(signet)).toEqual(["Cast Disguise Self", "Turn Invisible", "Rebuke Guardians"]);
    // an at-will fallback spends nothing; Turn Invisible holds its own dawn use on either spell path
    expect(signet.additionalActivities[0].overrides).toMatchObject({ noConsumeTargets: true, data: { visibility: { requireMagic: true } } });
    expect(signet.additionalActivities[1].overrides).toMatchObject({ addActivityConsume: true, addItemConsume: false, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(signet.override).toEqual({ retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } });
    expect(signet.effects[0]).toMatchObject({ activityMatch: "Turn Invisible", statuses: ["Invisible"], options: { durationSeconds: 60 } });
    // DDB's count of the dawn use seeds Turn Invisible's own
    const data = { name: "Spymaster's Signet", type: "equipment", system: { uses: { max: "" }, activities: { i: { type: "utility", name: "Turn Invisible", uses: { spent: 0, max: "1" } } } } };
    const shipped = build(ItemEnrichers.SpymastersSignet, {
      name: "Spymaster's Signet",
      data,
      ddbParser: { ...parser, ddbItem: { limitedUse: { numberUsed: 1 } }, data, parsingType: "wondrous", originalName: "Spymaster's Signet", ddbName: "Spymaster's Signet", ddbDefinition: { description: "" } },
    });
    return shipped.cleanup().then(() => {
      expect(data.system.activities.i.uses.spent).toBe(1);
    });
  });

  it("gives the badge's allies 20 temporary hit points and Advantage on attacks and saves", () => {
    const badge = named(ItemEnrichers.LordCommandersBadge, "Lord Commander's Badge");
    const [command] = badge.additionalActivities;
    expect(command).toMatchObject({ init: { name: "Bellowing Command", type: "heal" }, overrides: { addItemConsume: true, data: { healing: { custom: { formula: "20" }, types: ["temphp"] } } } });
    expect(command.build.targetOverride.affects).toMatchObject({ count: "12", type: "ally" });
    expect(badge.effects[0].changes.map((change: any) => change.key)).toEqual(["attack", "save"]);
  });

  it("spends staff charges on casts, keeps the free casts free and regains charges by hand", async () => {
    const staff = weapon(ItemEnrichers.InscrutableStaff, "Inscrutable Staff");
    expect(names(staff)).not.toContain("Maze");
    const staffCasts = await parsedCasts(ItemEnrichers.InscrutableStaff, ["Maze", "Mending"], {
      name: "Inscrutable Staff",
      ddbParser: { ...parser, parsingType: "weapon", originalName: "Inscrutable Staff", ddbName: "Inscrutable Staff", ddbDefinition: { description: "" } },
    });
    expect(staffCasts.Maze.consumption.targets).toMatchObject([{ type: "itemUses", value: "8" }]);
    expect(staffCasts.Mending.consumption.targets).toEqual([]);
    const regain = staff.additionalActivities.find((activity: any) => activity.init.name === "Regain Charges");
    expect(regain.overrides.itemConsumeValue).toBe("-min(1d10, @item.uses.spent)");
    const contaminated = weapon(ItemEnrichers.StaffOfContaminatedPower, "Staff of Contaminated Power");
    expect(names(contaminated)).toContain("Recharge With Crystal");
    expect(contaminated.additionalActivities.find((activity: any) => activity.init.name === "Cast Ray of Contamination").overrides.itemConsumeValue).toBe("6");
    expect(staff.override).toMatchObject({ retainUseSpent: true, uses: { max: "20", recovery: [{ period: "dawn", formula: "2d10" }] } });
    expect(contaminated.override).toMatchObject({ retainUseSpent: true, uses: { max: "20" } });
    const orbData = { name: "Staff of Contaminated Power", type: "weapon", system: { activities: { o: { type: "cast", name: "Delerium Orb", spell: { uuid: "x" } } } } };
    const focusData = { name: "Delerium Crystal Focus", type: "equipment", system: { activities: { d: { type: "utility", name: "Draw on the Crystal", uses: { spent: 0, max: "1" } } } } };
    const focus = build(ItemEnrichers.DeleriumCrystalFocus, {
      name: "Delerium Crystal Focus",
      data: focusData,
      ddbParser: { ...parser, ddbItem: { limitedUse: { numberUsed: 1 } }, data: focusData, parsingType: "wondrous", originalName: "Delerium Crystal Focus", ddbName: "Delerium Crystal Focus", ddbDefinition: { description: "" } },
    });
    // DDB's dawn pool on the item goes; its spent count seeds the draw's own use
    expect(focus.override).toEqual({ retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } });
    const linkedOrb = named(ItemEnrichers.StaffOfContaminatedPower, "Staff of Contaminated Power", { data: orbData, parsingType: "weapon" });
    await Promise.all([focus.cleanup(), linkedOrb.cleanup()]);
    expect(focusData.system.activities.d.uses.spent).toBe(1);
    expect(orbData.system.activities.o).toMatchObject({ activation: { type: "action", condition: expect.stringContaining("no contamination") } });
    const data = { name: "Inscrutable Staff", type: "weapon", system: { activities: { a: { type: "cast", name: "Misty Step", spell: { uuid: "x" }, activation: { type: "bonus" } } } } };
    const built = named(ItemEnrichers.InscrutableStaff, "Inscrutable Staff", { data, parsingType: "weapon" });
    return built.cleanup().then(() => {
      expect(data.system.activities.a).toMatchObject({ activation: { type: "action", override: true }, consumption: { targets: [] } });
    });
  });

  it("scales the lance's burning hands by the charges spent and refills the tank once a day", () => {
    const lance = weapon(ItemEnrichers.FlameLance, "Flame Lance");
    const refill = lance.additionalActivities.find((activity: any) => activity.init.name === "Refill the Tank");
    expect(refill.overrides).toMatchObject({ itemConsumeValue: "-@item.uses.spent", addActivityConsume: true, data: { uses: { recovery: [{ period: "day" }] } } });
    expect(lance.override).toMatchObject({ retainUseSpent: true, retainActivityUseSpent: true, uses: { max: "5" } });
    const data = { name: "Flame Lance", type: "weapon", system: { activities: { a: { type: "cast", name: "Burning Hands", spell: { uuid: "x" } } } } };
    const built = named(ItemEnrichers.FlameLance, "Flame Lance", { data, parsingType: "weapon" });
    // without the spell the fallback stays, and spends charges the way the cast would
    const fallbackData = { name: "Flame Lance", type: "weapon", system: { activities: { f: { type: "utility", name: "Cast Burning Hands" } } } };
    const fallback = named(ItemEnrichers.FlameLance, "Flame Lance", { data: fallbackData, parsingType: "weapon" });
    return Promise.all([built.cleanup(), fallback.cleanup()]).then(() => {
      expect(data.system.activities.a).toMatchObject({
        consumption: { targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount" } }], scaling: { allowed: true, max: "@item.uses.value" } },
        spell: { challenge: { save: "15", override: true } },
      });
      expect(fallbackData.system.activities.f).toMatchObject({
        consumption: { targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount" } }], scaling: { allowed: true, max: "@item.uses.value" } },
      });
    });
  });

  it("starts the skymetal shield empty, gains charges by reaction and blasts with all of them", () => {
    const shield = named(ItemEnrichers.SkymetalShield, "Skymetal Shield");
    expect(shield.activity).toMatchObject({ name: "Absorb Energy", activationType: "reaction", addItemConsume: true, itemConsumeValue: "-min(1, @item.uses.spent)" });
    expect(shield.override).toMatchObject({ retainUseSpent: true, uses: { max: "5", spent: 5, recovery: [{ period: "dawn", type: "loseAll" }] } });
    const [blast] = shield.additionalActivities;
    expect(blast.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value" });
    expect(blast.build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, scaling: { mode: "whole", number: 1 } });
    expect(shield.effects[0]).toMatchObject({ activityMatch: "Forceful Blast", statuses: ["Prone"] });
  });

  it("gives the delerium-forged weapons a spellcasting attack and a contaminating critical", () => {
    const sword = weapon(ItemEnrichers.DeleriumForgedWeapon, "Delerium-Forged Longsword");
    expect(names(sword)).toEqual(["Spellcasting Attack", "Contaminating Critical"]);
    const [attack, save] = sword.additionalActivities;
    expect(attack.build.attackData).toEqual({ ability: "spellcasting" });
    expect(attack.overrides.data.damage).toEqual({ includeBase: true, parts: [] });
    expect(save.build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "15" } });
    expect(sword.clearAutoEffects).toBe(false);
    // the any-sword record carries a +2 to spell attacks its weapons do not
    const root = named(ItemEnrichers.DeleriumForgedWeapon, "Delerium-Forged Blade", { data: { name: "Delerium-Forged Blade", type: "consumable", system: {} }, parsingType: "ammunition" });
    expect(root.additionalActivities).toEqual([]);
    expect(root.clearAutoEffects).toBe(true);
  });

  it("sets Ignacious ablaze for 4d6 radiant and casts zone of truth when drawn", () => {
    const sword = weapon(ItemEnrichers.IgnaciousTheSwordOfBurningTruth, "Ignacious, the Sword of Burning Truth");
    expect(names(sword)).toEqual(["Ablaze", "Cast Zone of Truth", "Zone of Truth"]);
    const [ablaze, light] = sword.effects;
    expect(ablaze.changes[0]).toMatchObject({ key: "damage", value: "4d6[radiant]" });
    expect(light.tokenChanges.map((change: any) => [change.key, change.value])).toContainEqual(["token.light.dim", "80"]);
    const data = { name: "Ignacious", type: "weapon", system: { activities: { z: { type: "cast", name: "Zone of Truth", spell: { uuid: "x" } } } } };
    const built = named(ItemEnrichers.IgnaciousTheSwordOfBurningTruth, "Ignacious, the Sword of Burning Truth", { data, parsingType: "weapon" });
    return built.cleanup().then(() => {
      // the zone moves with the blade: an emanation from the wielder, not a placed sphere
      expect(data.system.activities.z).toMatchObject({
        range: { units: "self", override: true },
        target: { template: { type: "radius", size: "15" }, override: true },
        activation: { type: "special" },
      });
    });
  });

  it("makes the potions' self damage, Hit Point maximum loss and protection their own activities", () => {
    const deleriumData = { name: "Aqua Delerium", type: "consumable", system: {} };
    const deleriumParser = { ...parser, data: deleriumData, parsingType: "potion", originalName: "Aqua Delerium", ddbName: "Aqua Delerium", ddbDefinition: { description: "" } };
    const delerium = build(ItemEnrichers.AquaDelerium, { name: "Aqua Delerium", is2014: true, data: deleriumData, ddbParser: deleriumParser });
    expect(delerium.activity).toMatchObject({ name: "Drink", activationType: "action", targetSelf: true, data: { roll: { formula: "1d6" }, duration: { value: "1", units: "hour" } } });
    expect(names(delerium)).toEqual(["Second Dose", "Reduce Hit Point Maximum", "Drink (No Spell Slots)"]);
    const [second, maximum, noSlots] = delerium.additionalActivities;
    expect(second.overrides.data.consumption.scaling).toEqual({ allowed: true, max: "6" });
    expect(maximum.overrides.data.damage.parts[0]).toMatchObject({ types: ["maximum"], custom: { enabled: true, formula: "0" } });
    expect(noSlots.overrides).toMatchObject({ addItemConsume: true, activationType: "action" });
    // the stack stays at quantity 0 so the follow-ups outlive the last dose
    expect(delerium.override).toEqual({ spendOwnQuantity: true });
    // the 2024 Monsters of Drakkenheim printing drinks as a bonus action
    const delerium2024 = build(ItemEnrichers.AquaDelerium, { name: "Aqua Delerium", data: deleriumData, ddbParser: deleriumParser });
    expect([delerium2024.activity.activationType, delerium2024.additionalActivities[2].overrides.activationType]).toEqual(["bonus", "bonus"]);
    const expurgo = named(ItemEnrichers.AquaExpurgo, "Aqua Expurgo", { data: { name: "Aqua Expurgo", type: "consumable", system: {} } });
    expect(expurgo.effects.map((effect: any) => [effect.activityMatch, effect.options.durationSeconds])).toEqual([["Administer", 21600], ["Protection Expires", 60]]);
    // the expiry lands on the protected creature, who may not be the one that administered it
    for (const followUp of expurgo.additionalActivities) {
      expect(followUp.build.targetOverride).toMatchObject({ override: true, affects: { type: "creature", count: "1" } });
    }
    expect(expurgo.additionalActivities[0].overrides.activationCondition).toContain("can't be reduced or prevented");
    expect(noSlots.overrides.activationCondition).not.toContain("can't be reduced or prevented");
    const dust = named(ItemEnrichers.RefinedDeleriumDust, "Refined Delerium Dust");
    expect(dust.clearAutoEffects).toBe(true);
    expect(dust.effects[0]).toMatchObject({ options: { transfer: false, durationSeconds: 60 } });
    expect(dust.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.advantage", value: "isSpell" });
    const arrows = named(ItemEnrichers.HardenedDeleriumTippedArrows, "Hardened Delerium-tipped Arrows", { data: { name: "Hardened Delerium-tipped Arrows", type: "consumable", system: {} }, parsingType: "ammunition" });
    // the ammunition's own damage carries the 3d6, so the tip is the save alone
    expect(arrows.activity).toMatchObject({ name: "Delerium Tip", removeDamageParts: true });
    expect(named(ItemEnrichers.BottledComet, "Bottled Comet").activity).toMatchObject({ data: { damage: { onSave: "none" }, target: { template: { type: "sphere", size: "20" } } } });
  });

  it("drops DDB's poison damage immunity from the hazewalker plate", () => {
    const plate = named(ItemEnrichers.HazewalkerPlate, "Hazewalker Plate");
    const data = {
      name: "Hazewalker Plate",
      effects: [{ name: "Hazewalker Plate", system: { changes: [{ key: "system.traits.di.value", value: "poison" }, { key: "system.traits.dr.value", value: "poison" }] } }],
    };
    plate.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change) => change.key)).toEqual(["system.traits.dr.value"]);
  });

  it("brings the shield's counterspell charges and the starcrossed charges back at dawn", () => {
    const shield = named(ItemEnrichers.TheShieldOfSacredFlame, "The Shield of Sacred Flame");
    expect(shield.override).toMatchObject({ uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] } });
    expect(names(shield)).toEqual(["Cast Counterspell", "Counterspell"]);
    const starcrossed = weapon(ItemEnrichers.StarcrossedWeapon, "Starcrossed Longbow");
    expect(starcrossed.override).toMatchObject({ uses: { max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] } });
    expect(starcrossed.additionalActivities[0].build.targetOverride.template).toMatchObject({ type: "sphere", size: "10" });
    const generic = named(ItemEnrichers.StarcrossedWeapon, "Starcrossed Bow", { data: { name: "Starcrossed Bow", type: "consumable", system: {} }, parsingType: "ammunition" });
    expect(generic.additionalActivities[0].build.rangeOverride).toMatchObject({ value: "150", units: "ft" });
    const system = { properties: ["amm", "lod", "two", "mgc"], ammunition: { type: "crossbowBolt" } };
    starcrossed.override.func({ enricher: { data: { type: "weapon", system } } });
    expect(system).toEqual({ properties: ["two", "mgc"], ammunition: { type: "" } });
  });
});

describe("Humblewood Campaign Setting item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous" }: { data?: Record<string, any>; parsingType?: string } = {}) => build(Enricher, {
    name,
    is2014: true,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "" } },
  });
  const weapon = (Enricher: TEnricher, name: string) => named(Enricher, name, { data: { name, type: "weapon", system: {} }, parsingType: "weapon" });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init.name);

  it("casts spike growth on a charge, centred on the wielder, with two charges regaining one at dawn", async () => {
    const blade = weapon(ItemEnrichers.BladeOfTheWood, "Longsword of the Wood");
    expect(names(blade)).toEqual(["Cast Spike Growth"]);
    expect(blade.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(blade.additionalActivities[0].overrides.data.visibility.requireMagic).toBe(true);
    expect(blade.override).toMatchObject({ retainUseSpent: true, uses: { max: "2", recovery: [{ period: "dawn", type: "formula", formula: "1" }] } });
    const data = { name: "Longsword of the Wood", type: "weapon", system: { activities: {
      c: { type: "cast", name: "Spike Growth", spell: { uuid: "x" } },
      f: { type: "utility", name: "Cast Spike Growth" },
    } } };
    const built = named(ItemEnrichers.BladeOfTheWood, "Longsword of the Wood", { data, parsingType: "weapon" });
    await built.cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["c"]);
    expect((data.system.activities as any).c).toMatchObject({
      range: { units: "self", override: true },
      activation: { type: "action", condition: expect.stringContaining("pass through the terrain unaffected"), override: true },
      spell: { challenge: { save: "16", override: true } },
      consumption: { targets: [{ type: "itemUses", value: "1" }] },
    });
  });

  it("gives each feather its two spells at one and two charges, and the unsuffixed helm all of them", () => {
    const corvum = named(ItemEnrichers.FeatheredHelm, "Corvum Feathered Helm");
    expect(corvum.casts).toEqual([
      { spell: "Tasha's Hideous Laughter", save: true, charges: 1, dc: 16 },
      { spell: "Detect Thoughts", save: true, charges: 2, dc: 16 },
    ]);
    // DDB's parsed charge use stays, hidden until attuned
    expect(corvum.activity).toEqual({ data: { visibility: { requireMagic: true } } });
    // a bonus-action spell's fallback keeps its casting time
    const raptor = named(ItemEnrichers.FeatheredHelm, "Raptor Feathered Helm");
    const mark = raptor.additionalActivities.find((activity: any) => activity.init.name === "Cast Hunter's Mark");
    expect(mark.build.activationOverride).toMatchObject({ type: "bonus" });
    // only a spell with a save names the helm's DC on its fallback
    expect(mark.build.activationOverride.condition).not.toContain("DC");
    const laughter = corvum.additionalActivities.find((activity: any) => activity.init.name === "Cast Tasha's Hideous Laughter");
    expect(laughter.build.activationOverride.condition).toContain("save DC 16");
    expect(names(corvum)).not.toContain("Random Sorcerer Spell");
    const root = named(ItemEnrichers.FeatheredHelm, "Feathered Helm");
    expect(root.casts.map((cast: any) => cast.spell)).toEqual([
      "Tasha's Hideous Laughter", "Detect Thoughts", "Bless", "Aid", "Hunter's Mark", "Magic Weapon", "Divine Favor", "Pass without Trace",
    ]);
    expect(names(root)).toEqual(expect.arrayContaining(["Random Sorcerer Spell", "Rolled a 20: Regain the Charge"]));
    expect(root.override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [{ period: "dawn", formula: "1d3" }] } });
  });

  it("makes the casts DDB ships for a feather spend its charges at DC 16", async () => {
    const data = { name: "Gallus Feathered Helm", type: "equipment", system: { activities: {
      a: { type: "cast", name: "Aid (Gallus Feathered Helm) (Legacy)", spell: { uuid: "a" }, uses: { spent: 0, max: "1" } },
      b: { type: "cast", name: "Bless (Gallus Feathered Helm) (Legacy)", spell: { uuid: "b" } },
      f: { type: "utility", name: "Cast Aid" },
    } } };
    await named(ItemEnrichers.FeatheredHelm, "Gallus Feathered Helm", { data }).cleanup();
    const activities = data.system.activities as Record<string, any>;
    expect(Object.keys(activities)).toEqual(["a", "b"]);
    expect(activities.a).toMatchObject({ uses: { max: "" }, consumption: { targets: [{ type: "itemUses", value: "2" }] }, spell: { challenge: { save: "16" } } });
    expect(activities.b.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
  });

  it("turns the Luma helm's parsed charge use into the random spell with its d20, and refunds the charge on a 20", () => {
    const luma = named(ItemEnrichers.FeatheredHelm, "Luma Feathered Helm");
    expect(luma.casts).toEqual([]);
    expect(luma.activity).toMatchObject({
      name: "Random Sorcerer Spell", activationType: "action", noConsumeTargets: true, addItemConsume: true, itemConsumeValue: "1", data: { roll: { formula: "1d20" } },
    });
    expect(names(luma)).toEqual(["Rolled a 20: Regain the Charge"]);
    // a negative spend never refills past the maximum
    expect(luma.additionalActivities[0].overrides.itemConsumeValue).toBe("-min(1, @item.uses.spent)");
  });

  it("sees through the arrow on a bonus action and a charge, and makes the bow's attack instantaneous", () => {
    const bow = weapon(ItemEnrichers.RedFeatherBow, "Red-Feather Longbow");
    expect(bow.activity).toMatchObject({ primaryOnly: true, data: { duration: { units: "inst", override: true } } });
    const [see] = bow.additionalActivities;
    expect(see.init.name).toBe("See Through the Arrow");
    expect(see.build.activationOverride).toMatchObject({ type: "bonus" });
    expect(see.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { duration: { value: "1", units: "minute" } } });
    expect(bow.override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [{ formula: "1d3" }] } });
    // DDB's unsuffixed bow record is an arrow stub with no attack to fix
    expect(named(ItemEnrichers.RedFeatherBow, "Red-Feather Bow", { data: { name: "Red-Feather Bow", type: "consumable", system: {} } }).activity).toBeNull();
  });

  it("fixes the necronomicon's curse to the reader and adds the weekly shadows and the blood scribing", () => {
    const book = named(ItemEnrichers.NecronomiconExCorvis, "Necronomicon Ex Corvis");
    expect(book.noDescriptionSpells).toBe(true);
    // the curse is the save after a copy, not the weekly use DDB's live record puts on the item
    expect(book.activity).toMatchObject({ name: "Corvum's Curse", primaryOnly: true, targetSelf: true, rangeSelf: true, noConsumeTargets: true, data: { duration: { units: "spec" } } });
    const [grasp, scribe] = book.additionalActivities;
    expect(grasp.init.name).toBe("Grasp of Shadows");
    expect(grasp.build.activationOverride).toMatchObject({ type: "minute", value: 1 });
    expect(grasp.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { roll: { formula: "1d4 + 2" } } });
    // once a week, with no recovery period dnd5e can express
    expect(book.override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [] } });
    expect(scribe.init).toMatchObject({ name: "Scribe in Blood", type: "damage" });
    expect(scribe.overrides.data.damage.parts[0]).toMatchObject({ bonus: "1", types: [] });
    expect(scribe.overrides.data.duration).toMatchObject({ units: "inst" });
  });

  it("names the nest charm's perch an action at touch range and keeps its spent dawn use", () => {
    const charm = named(ItemEnrichers.NestCharm, "Nest Charm");
    expect(charm.activity).toMatchObject({
      name: "Grow the Perch", activationType: "action", overrideActivation: true, data: { range: { units: "touch" } },
    });
    expect(charm.override).toEqual({ retainUseSpent: true });
  });

  it("puts the curse's 2d4-day duration on the applied Cursed effect", async () => {
    const data = { name: "Necronomicon Ex Corvis", type: "equipment", system: { activities: { b: { type: "damage", name: "Scribe in Blood", consumption: { targets: [] } } } }, effects: [
      { name: "Necronomicon Ex Corvis", statuses: [], transfer: true },
      { name: "Status: Cursed", statuses: ["cursed"], transfer: false },
    ] };
    await named(ItemEnrichers.NecronomiconExCorvis, "Necronomicon Ex Corvis", { data }).cleanup();
    expect((data.effects[1] as any).description).toContain("2d4 days");
    expect((data.effects[0] as any).description).toBeUndefined();
    // scribing in blood adds the level of exhaustion
    expect((data.system.activities.b as any).consumption.targets).toEqual([
      { type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "", formula: "" } },
    ]);
  });

  it("leaves no parsed activity spending the shield's dawn use once its fallback takes it", async () => {
    // a live munch that ships gust of wind, with the spell missing from the compendium
    const data = { name: "Wing Crest Shield", type: "equipment", system: {
      uses: { spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
      activities: {
        u: { type: "utility", name: "", consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] } },
        f: { type: "utility", name: "Cast Gust of Wind", uses: { spent: 0, max: "1" }, consumption: { targets: [{ type: "activityUses", target: "", value: "1" }] } },
      },
    } };
    await named(ItemEnrichers.WingCrestShield, "Wing Crest Shield", { data }).cleanup();
    expect(data.system.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(data.system.activities.u.consumption.targets).toEqual([]);
    expect(data.system.activities.f).toMatchObject({ uses: { spent: 1 }, consumption: { targets: [{ type: "activityUses" }] } });
  });

  it("casts the shield's gust of wind once per dawn on its own use", async () => {
    const shield = named(ItemEnrichers.WingCrestShield, "Wing Crest Shield");
    expect(names(shield)).toEqual(["Cast Gust of Wind"]);
    expect(shield.additionalActivities[0].overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    const { "Gust of Wind": gust } = await parsedCasts(ItemEnrichers.WingCrestShield, ["Gust of Wind"], {
      name: "Wing Crest Shield",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Wing Crest Shield", ddbName: "Wing Crest Shield", ddbDefinition: { description: "" } },
    });
    expect(gust).toMatchObject({ uses: { max: "1", recovery: [{ period: "dawn" }] }, consumption: { targets: [{ type: "activityUses" }] } });
    expect(shield.override).toEqual({ retainActivityUseSpent: true });
  });

  it("gives the Borealus its breath on the dawn use, ray of frost at will and the prison on a use restored by hand", async () => {
    const staff = weapon(ItemEnrichers.TheBorealus, "The Borealus");
    expect(names(staff)).toEqual(["Cast Ray of Frost", "Ray of Frost", "Cast Wall of Ice", "Wall of Ice"]);
    expect(staff.additionalActivities[2].overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] }, visibility: { requireMagic: true } } });
    expect(staff.activity).toMatchObject({ data: { duration: { units: "inst", override: true } } });
    expect(staff.override).toMatchObject({ retainUseSpent: true, retainActivityUseSpent: true, uses: { max: "1", recovery: [{ period: "dawn" }] } });
    const data = { name: "The Borealus", type: "weapon", system: { activities: {
      a: { type: "attack", name: "" },
      // a parse with no item pool yet leaves the breath spending nothing
      s: { type: "save", name: "Save", consumption: { targets: [] } },
      r: { type: "cast", name: "Ray of Frost", spell: { uuid: "r" } },
      w: { type: "cast", name: "Wall of Ice (Item)", spell: { uuid: "w" }, uses: { spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] } },
      rf: { type: "utility", name: "Cast Ray of Frost" },
      wf: { type: "utility", name: "Cast Wall of Ice" },
    } } };
    const built = named(ItemEnrichers.TheBorealus, "The Borealus", { data, parsingType: "weapon" });
    await built.cleanup();
    const activities = data.system.activities as Record<string, any>;
    expect(Object.keys(activities)).toEqual(["a", "s", "r", "w"]);
    // the breath keeps spending the item's dawn use
    expect(activities.s).toMatchObject({ name: "Breath of Winter", range: { units: "self", override: true } });
    expect(activities.s.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(activities.r.consumption.targets).toEqual([]);
    expect(activities.w).toMatchObject({
      uses: { spent: 1, max: "1", recovery: [] },
      consumption: { targets: [{ type: "activityUses", value: "1" }] },
      range: { value: "200", units: "ft" },
      spell: { level: 6, challenge: { save: "18", override: true } },
    });
  });
});

describe("Tome of Beasts 1 item pass (2026-12-03)", () => {
  it("makes donning the cursed mask a save on the wearer that deals its damage either way", () => {
    const mask = build(ItemEnrichers.DissimortuumsCursedMask, { is2014: true });
    expect(mask.activity).toMatchObject({
      name: "Don the Mask",
      primaryOnly: true,
      activationType: "special",
      targetSelf: true,
      rangeSelf: true,
      data: { duration: { value: "7", units: "day", override: true }, damage: { onSave: "full" } },
    });
  });
});

describe("Flee, Mortals! item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous" }: { data?: Record<string, any>; parsingType?: string } = {}) => build(Enricher, {
    name,
    is2014: true,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "" } },
  });
  const weapon = (Enricher: TEnricher, name: string) => named(Enricher, name, { data: { name, type: "weapon", system: {} }, parsingType: "weapon" });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init.name);

  it("gives every soulbinder item its curse as a self save spending nothing, draining a point of Wisdom", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.BracersOfTheSpellbreaker, "Bracers of the Spellbreaker"],
      [ItemEnrichers.CrownOfMajesty, "Crown of Majesty"],
      [ItemEnrichers.PathfindersBoots, "Pathfinder's Boots"],
      [ItemEnrichers.RingOfScarletShadows, "Ring of Scarlet Shadows"],
      [ItemEnrichers.VisionarysCloak, "Visionary's Cloak"],
    ] as [TEnricher, string][]) {
      const item = named(Enricher, name);
      expect(item.activity).toMatchObject({ name: "Soulbinder Curse", primaryOnly: true, targetSelf: true, noConsumeTargets: true });
      // one effect per failure, as dnd5e refreshes rather than stacks a re-applied effect
      const drains = item.effects.slice(0, 3);
      expect(drains.map((effect: any) => effect.name)).toEqual([
        "Soulbinder Curse: Wisdom Drain (1st Failure)",
        "Soulbinder Curse: Wisdom Drain (2nd Failure)",
        "Soulbinder Curse: Wisdom Drain (3rd Failure)",
      ]);
      for (const drain of drains) {
        expect(drain).toMatchObject({ activityMatch: "Soulbinder Curse", options: { transfer: false } });
        expect(drain.changes).toEqual([expect.objectContaining({ key: "system.abilities.wis.value", value: "-1" })]);
      }
    }
  });

  it("lets the bracers' spell attacks ignore every resistance on dnd5e 6.1", () => {
    const rule = () => named(ItemEnrichers.BracersOfTheSpellbreaker, "Bracers of the Spellbreaker").effects
      .find((effect: any) => effect.name === "Bracers of the Spellbreaker: Spell Attacks");
    // dnd5e 6.0 has no damage application rules
    expect(rule()).toBeUndefined();
    setDnd5e61Features(true);
    try {
      expect(rule()).toMatchObject({ options: { transfer: true } });
      expect(rule().changes).toEqual([expect.objectContaining({ type: "dnd5e.damage.ignore.resistance", value: "ALL" })]);
    } finally {
      setDnd5e61Features(false);
    }
  });

  it("casts the crown's and the boots' spells on charges", async () => {
    const crown = named(ItemEnrichers.CrownOfMajesty, "Crown of Majesty");
    expect(names(crown)).toEqual(["Cast Command", "Cast Charm Person"]);
    expect(crown.override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [{ period: "dawn", formula: "1d3" }] } });
    const crownCasts = await parsedCasts(ItemEnrichers.CrownOfMajesty, ["Command", "Charm Person"], {
      name: "Crown of Majesty",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Crown of Majesty", ddbName: "Crown of Majesty", ddbDefinition: { description: "" } },
    });
    expect(Object.values(crownCasts).map((cast: any) => [cast.consumption.targets[0].value, cast.spell.challenge.save])).toEqual([["1", "18"], ["1", "18"]]);
    const boots = named(ItemEnrichers.PathfindersBoots, "Pathfinder's Boots");
    expect(names(boots)).toEqual(["Cast Feather Fall", "Cast Jump", "Cast Shield"]);
    expect(boots.override).toMatchObject({ uses: { max: "7", recovery: [{ period: "dawn", formula: "1d6 + 1" }] } });
  });

  it("drops the crown's fallback for a spell it casts, keeping the fallback for the rest", async () => {
    const data = { name: "Crown of Majesty", type: "equipment", system: { activities: {
      command: { type: "cast", name: "Command (Crown of Majesty)", spell: { uuid: "Compendium.test.spells.Item.command" }, consumption: { targets: [] } },
      commandFallback: { type: "utility", name: "Cast Command", consumption: { targets: [] } },
      charmFallback: { type: "utility", name: "Cast Charm Person", consumption: { targets: [] } },
    } } };
    await named(ItemEnrichers.CrownOfMajesty, "Crown of Majesty", { data }).cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["command", "charmFallback"]);
  });

  it("gives the visionary's cloak truesight only through raising the hood", () => {
    const cloak = named(ItemEnrichers.VisionarysCloak, "Visionary's Cloak");
    expect(names(cloak)).toEqual(["Raise or Lower the Hood"]);
    const hood = cloak.effects.find((effect: any) => effect.name === "Visionary's Cloak: Hood Up");
    expect(hood).toMatchObject({ activityMatch: "Raise or Lower the Hood", options: { transfer: false } });
    const data = { name: "Visionary's Cloak", effects: [{ name: "Visionary's Cloak", system: { changes: [
      { key: "system.attributes.senses.ranges.truesight", value: "60" },
      { key: "flags.dnd5e.initiativeAdv", value: "1" },
    ] } }] };
    cloak.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["flags.dnd5e.initiativeAdv"]);
  });

  it("puts the tome's reader on the Ethereal Plane until the start of their next turn", () => {
    const tome = named(ItemEnrichers.TomeOfTheEthereal, "Tome of the Ethereal");
    expect(tome.effects[0]).toMatchObject({ activityMatch: "Slip into the Ethereal", statuses: ["Ethereal"], options: { expiry: "sourceStart" } });
  });

  it("wields the ring's shadow blade as a shortsword with either ability, dealing necrotic", () => {
    const ring = named(ItemEnrichers.RingOfScarletShadows, "Ring of Scarlet Shadows");
    expect(names(ring)).toEqual(["Extend Shadow Blade", "Shadow Blade (Strength)", "Shadow Blade (Dexterity)"]);
    for (const [index, ability] of [[1, "str"], [2, "dex"]] as [number, string][]) {
      const blade = ring.additionalActivities[index];
      expect(blade.build.attackData).toEqual({ ability, type: "melee", classification: "weapon" });
      expect(blade.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, bonus: "@mod", types: ["necrotic"] });
      expect(blade.overrides.data.duration).toMatchObject({ units: "inst", override: true });
      // the blade is the ring's magic, and dnd5e leaves attacks visible without attunement
      expect(blade.overrides.data.visibility).toEqual({ requireMagic: true });
    }
    expect(ring.effects.map((effect: any) => effect.name)).toContain("Ring of Scarlet Shadows: Hiding");
    // a trinket is never proficient by itself
    expect(ring.override).toEqual({ data: { system: { proficient: 1 } } });
  });

  it("rolls the amethyst die's d6 on a charge and leaves its backlash to a damage roll on the user", () => {
    const die = named(ItemEnrichers.AmethystDie, "Amethyst Die");
    expect(die.activity).toMatchObject({ name: "Psionic Boost", addItemConsume: true });
    expect(names(die)).toEqual(["Psychic Backlash"]);
    expect(die.additionalActivities[0].build.damageParts[0]).toMatchObject({ types: ["psychic"], custom: { enabled: true, formula: "0" } });
    expect(die.clearAutoEffects).toBe(true);
  });

  it("throws Boog's ball with a wider blast past 30 feet", () => {
    const ball = named(ItemEnrichers.BoogsBall, "Boog's Ball");
    expect(ball.activity).toMatchObject({ name: "Throw (Beyond 30 Feet)", noConsumeTargets: true });
    expect(names(ball)).toEqual(["Throw (30 Feet or Less)"]);
  });

  it("splits the eye of sunrise's explosion against structures and sheds red light on a bonus action", () => {
    const eye = named(ItemEnrichers.EyeOfSunrise, "Eye of Sunrise");
    expect(eye.activity).toMatchObject({ name: "Fiery Explosion" });
    expect(names(eye)).toEqual(["Damage to Structures", "Shed Light"]);
    // the structures sit in the explosion's cone; the roll places none of its own
    expect(eye.additionalActivities[0].overrides.data.target).toMatchObject({ affects: { type: "object" }, template: { type: "" } });
    expect(eye.effects[0]).toMatchObject({ activityMatch: "Shed Light", options: { transfer: false } });
  });

  it("gives the sun eater rings their own three uses a dusk per feature", () => {
    const mind = named(ItemEnrichers.SunEatersMind, "Sun Eater's Mind");
    expect(mind.activity).toMatchObject({ name: "Pierce Mind", activationType: "reaction", addActivityConsume: true, data: { uses: { max: "3", recovery: [{ period: "dusk" }] } } });
    expect(names(mind)).toEqual(["Sun Eater's Gift"]);
    // a swap moves both creatures, so it is no teleport
    expect(mind.additionalActivities[0].init.type).toBe("utility");
    expect(mind.additionalActivities[0].overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "3", recovery: [{ period: "dusk" }] } } });
    expect(mind.override).toEqual({ retainActivityUseSpent: true });
    const soul = named(ItemEnrichers.SunEatersSoul, "Sun Eater's Soul");
    expect(soul.activity).toMatchObject({ name: "Halve Damage", addActivityConsume: true });
    expect(names(soul)).toEqual(["Sun Eater's Grace"]);
    expect(soul.additionalActivities[0].build.healingPart).toMatchObject({ bonus: "0", types: ["healing"] });
  });

  it("hexes the target of a star of iron hit and disorients one a charged saber hits", () => {
    const star = weapon(ItemEnrichers.StarOfIron, "Star of Iron");
    expect(star.effects[0]).toMatchObject({ name: "Star of Iron: Hexed", activityTypesMatch: ["attack"], options: { expiry: "targetEnd" } });
    expect(star.effects[0].options.durationSeconds).toBeUndefined();
    expect(star.effects[0].changes.map((change: any) => change.key)).toEqual(["attack", "save"]);
    const saber = weapon(ItemEnrichers.SerratedSaber, "Serrated Saber");
    expect(names(saber)).toEqual(["Psychic Charge"]);
    expect(saber.effects[0]).toMatchObject({ activityMatch: "Psychic Charge", daeSpecialDurations: ["1Attack"], options: { expiry: "sourceStart" } });
  });

  it("spends the golden scythe's rest use on its necrotic strike", () => {
    const scythe = weapon(ItemEnrichers.GoldenScythe, "Golden Scythe");
    expect(names(scythe)).toEqual(["Necrotic Strike"]);
    expect(scythe.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { damage: { critical: { allow: true } } } });
    expect(scythe.override).toMatchObject({ uses: { max: "1", recovery: [{ period: "sr" }] } });
  });

  it("rolls the waning moon's force damage on top of the bow's and turns the wielder invisible on its dusk use", () => {
    const bow = weapon(ItemEnrichers.WaningMoon, "Waning Moon");
    expect(bow.activity).toMatchObject({ additionalDamageIncludeBase: true, data: { duration: { units: "inst", override: true } } });
    expect(names(bow)).toEqual(["Vanish"]);
    expect(bow.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, data: { duration: { value: "1", units: "minute" } } });
    expect(bow.effects[0]).toMatchObject({ activityMatch: "Vanish", statuses: ["Invisible"], daeSpecialDurations: ["1Attack", "1Spell"], options: { durationSeconds: 60 } });
    expect(bow.override.retainUseSpent).toBe(true);
    const activities: Record<string, any> = {
      a: { type: "attack", name: "" },
      r: { type: "attack", name: "Restriction: When you hit a creature who can’t see you" },
    };
    bow.override.func({ enricher: { data: { system: { activities } } } });
    // the plain bow attack stays usable unattuned; the magic extra damage does not
    expect(activities.a.visibility).toBeUndefined();
    expect(activities.r.visibility).toEqual({ requireMagic: true });
  });

  it("moves the mantle's wearer with a 30-foot teleport", () => {
    const mantle = named(ItemEnrichers.MantleOfTheLightbender, "Mantle of the Lightbender");
    expect(mantle.type).toBe("teleport");
    expect(mantle.activity).toMatchObject({ activationType: "reaction", targetSelf: true, data: { range: { value: "30", units: "ft" } } });
    expect(mantle.override).toEqual({ retainUseSpent: true });
    // the parsed utility's id, so a favourite survives the change to a teleport
    expect(mantle.activity.id).toBe("utilityManOfThLi");
  });

  it("makes the grave pendant's wearer undead and heals 5 at the start of each turn", () => {
    const pendant = named(ItemEnrichers.PendantOfGraveRegeneration, "Pendant of Grave Regeneration");
    expect(pendant.activity).toMatchObject({ name: "Grave Regeneration", data: { healing: { bonus: "5", types: ["healing"] } } });
    expect(pendant.effects[0]).toMatchObject({ options: { transfer: true } });
    expect(pendant.effects[0].changes).toEqual([expect.objectContaining({ key: "system.details.type.value", value: "undead" })]);
  });
});

describe("Where Evil Lives item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous" }: { data?: Record<string, any>; parsingType?: string } = {}) => build(Enricher, {
    name,
    is2014: true,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "" } },
  });
  const weapon = (Enricher: TEnricher, name: string, system: Record<string, any> = {}) => named(Enricher, name, { data: { name, type: "weapon", system }, parsingType: "weapon" });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init.name);

  it("gives the WEL items DDB sends no limited use their text's pools, for character imports", () => {
    for (const [Enricher, name, max, recovery, isWeapon] of [
      [ItemEnrichers.EssenceOfShadowkeep, "Essence of Shadowkeep", "1", { period: "dusk", type: "recoverAll" }, false],
      [ItemEnrichers.PsiLenses, "Psi Lenses", "1", { period: "dawn", type: "recoverAll" }, false],
      [ItemEnrichers.XaantikorijeksLookingGlass, "Xaantikorijek's Looking Glass", "1", { period: "dawn", type: "recoverAll" }, false],
      [ItemEnrichers.SpearOfGaelWode, "Spear of Gael Wode", "5", { period: "dawn", type: "formula", formula: "1d4 + 1" }, true],
      [ItemEnrichers.SunEaterStaff, "Sun Eater Staff", "10", { period: "day", type: "formula", formula: "1d6 + 4" }, true],
      [ItemEnrichers.WandOfRestoration, "Wand of Restoration", "6", { period: "dawn", type: "formula", formula: "1d4 + 2" }, false],
      [ItemEnrichers.ShtrigaNonnasPotOfPlenty, "Shtriga Nonna's Pot of Plenty", "1", { period: "dusk", type: "recoverAll" }, false],
    ] as [TEnricher, string, string, Record<string, string>, boolean][]) {
      const item = isWeapon ? weapon(Enricher, name) : named(Enricher, name);
      expect(item.override).toMatchObject({ retainUseSpent: true, uses: { max, spent: 0, recovery: [recovery] } });
    }
  });

  it("gives every Foresight weapon a dawn reaction turning a miss into a hit, but not the ammunition root", () => {
    // a character import has no pool: DDB sends the weapons no limited use
    const longsword = weapon(ItemEnrichers.ForesightWeapon, "Foresight Longsword");
    expect(names(longsword)).toEqual(["Calculate Maximum Damage", "Shift Causality"]);
    expect(longsword.additionalActivities[1].build.activationOverride).toMatchObject({ type: "reaction" });
    expect(longsword.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(longsword.effects.map((effect: any) => effect.name)).toEqual(["Foresight: First Attack", "Foresight: First Attack Advantage"]);
    expect(longsword.override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] } });
    const root = weapon(ItemEnrichers.ForesightWeapon, "Foresight Weapon", { uses: { max: "" } });
    expect(names(root)).toEqual(["Calculate Maximum Damage"]);
    expect(root.override).toEqual({ retainUseSpent: true });
  });

  it("rolls the visage's extra 3d10 once as the color's type, and offers one resistance per color after a long rest", () => {
    const visage = named(ItemEnrichers.DraconicVisage, "Draconic Visage");
    expect(visage.activity.data.damage.parts).toHaveLength(1);
    // the mask starts white, and dnd5e defaults to the part's first type
    expect(visage.activity.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 10, types: ["cold", "acid", "lightning", "poison", "fire"] });
    expect(visage.override).toMatchObject({ uses: { max: "3", recovery: [{ period: "dawn" }] } });
    expect(visage.additionalActivities[0].build.activationOverride).toMatchObject({ type: "longRest" });
    // the resistance rides the mask, so it follows wearing it; it starts white
    const scales = visage.effects.filter((effect: any) => effect.name.endsWith(" Scales"));
    expect(scales.map((effect: any) => effect.changes[0].value)).toEqual(["acid", "lightning", "poison", "fire", "cold"]);
    expect(scales.map((effect: any) => [effect.options.transfer, effect.options.disabled])).toEqual([
      [true, true], [true, true], [true, true], [true, true], [true, false],
    ]);
  });

  it("heals the essence's bearer for the damage dealt, and adds 1d6 necrotic to weapon attacks", () => {
    const essence = named(ItemEnrichers.EssenceOfShadowkeep, "Essence of Shadowkeep");
    expect(essence.type).toBe("heal");
    expect(essence.override).toMatchObject({ retainUseSpent: true, uses: { max: "1" } });
    expect(essence.activity).toMatchObject({ addItemConsume: true, data: { healing: { custom: { enabled: true, formula: "0" } } } });
    expect(essence.effects[0].changes).toEqual([expect.objectContaining({ key: "damage", type: "dnd5e.bonus", value: "1d6[necrotic]" })]);
  });

  it("drops the crucible's +11 from every melee attack, keeping it on the lava's own attack", async () => {
    const crucible = named(ItemEnrichers.LavaCrucible, "Lava Crucible");
    expect(names(crucible)).toEqual(["Fill with Lava", "Lava Attack", "Cast Scrying", "Cast Conjure Elemental"]);
    expect(crucible.additionalActivities[1].overrides.data.attack).toMatchObject({ bonus: "11", flat: true });
    expect(crucible.additionalActivities[1].build.targetOverride.affects.type).toBe("creatureOrObject");
    // the casts keep their casting times, and scrying saves against the crucible's DC 20, not the caster's
    expect(crucible.additionalActivities[2].build.activationOverride).toMatchObject({ type: "minute", value: 10 });
    const crucibleCasts = await parsedCasts(ItemEnrichers.LavaCrucible, ["Scrying", "Conjure Elemental"], {
      name: "Lava Crucible",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Lava Crucible", ddbName: "Lava Crucible", ddbDefinition: { description: "" } },
    });
    expect(crucibleCasts.Scrying.spell.challenge).toMatchObject({ save: "20", override: true });
    expect(crucibleCasts["Conjure Elemental"].spell.challenge).toEqual({});
    const data = { name: "Lava Crucible", effects: [{ name: "Lava Crucible", system: { changes: [
      { key: "system.traits.di.value", value: "fire" },
      { key: "system.rolls.attack.mwak.bonus", value: "11" },
    ] } }] };
    crucible.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.traits.di.value"]);
  });

  it("casts the rod's spells once each per dusk, and speak with dead at will", async () => {
    const rod = named(ItemEnrichers.RodOfTheSovereignsServant, "Rod of the Sovereigns' Servant");
    expect(rod.additionalActivities.filter((activity: any) => activity.init.type === "cast")).toEqual([]);
    const casts = Object.values(await parsedCasts(ItemEnrichers.RodOfTheSovereignsServant, ["Speak with Dead", "Animate Dead", "Bestow Curse", "Geas", "Raise Dead"], {
      name: "Rod of the Sovereigns' Servant",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Rod of the Sovereigns' Servant", ddbName: "Rod of the Sovereigns' Servant", ddbDefinition: { description: "" } },
    }));
    expect(casts[0]).toMatchObject({ uses: { max: "" }, consumption: { targets: [] } });
    expect(casts[1].spell.level).toBe(5);
    // a fallback shows the spell's own casting time
    const fallbacks = rod.additionalActivities.filter((activity: any) => activity.init.name.startsWith("Cast "));
    expect(fallbacks.find((activity: any) => activity.init.name === "Cast Raise Dead").build.activationOverride).toMatchObject({ type: "hour", value: 1 });
    for (const cast of casts.slice(1)) {
      expect(cast.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk" }] });
    }
  });

  it("casts the wand's restorations and the staff's spells on charges", async () => {
    const wand = named(ItemEnrichers.WandOfRestoration, "Wand of Restoration");
    expect(names(wand)).toEqual(["Cast Lesser Restoration", "Cast Greater Restoration", "Last Charge Check"]);
    expect(wand.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "4" });
    const { "Greater Restoration": greater } = await parsedCasts(ItemEnrichers.WandOfRestoration, ["Greater Restoration"], {
      name: "Wand of Restoration",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Wand of Restoration", ddbName: "Wand of Restoration", ddbDefinition: { description: "" } },
    });
    expect(greater.consumption.targets).toMatchObject([{ type: "itemUses", value: "4" }]);
    const staff = weapon(ItemEnrichers.SunEaterStaff, "Sun Eater Staff");
    expect(names(staff)).toContain("Cast Melf's Acid Arrow");
    expect(names(staff)).not.toContain("Melf's Acid Arrow");
    const immunity = staff.effects.find((effect: any) => effect.activityMatch === "Fire Immunity");
    expect(immunity).toMatchObject({ options: { transfer: false, expiry: "sourceStart" } });
    expect(immunity.changes).toEqual([expect.objectContaining({ key: "system.traits.di.value", value: "fire" })]);
  });

  it("keeps the spear's parsed vines save and escape check beside its tree stride", () => {
    const spear = weapon(ItemEnrichers.SpearOfGaelWode, "Spear of Gael Wode");
    expect(spear.keepParsedActivities).toBe(true);
    expect(names(spear)).toEqual(["Cast Tree Stride"]);
    expect(spear.effects[0].changes).toEqual([expect.objectContaining({ key: "system.attributes.movement.ignoredDifficultTerrain", value: "all" })]);
  });

  it("turns the shield's bearer into a shadowy cloud once per dusk, moving DDB's fly speed into it", () => {
    const shield = named(ItemEnrichers.ShieldOfShadowForm, "Shield of Shadow Form");
    expect(shield.activity).toMatchObject({ name: "Engulf in Shadow", noConsumeTargets: true });
    expect(shield.override).toMatchObject({ uses: { max: "1", recovery: [{ period: "dusk" }] } });
    const keys = shield.effects[0].changes.map((change: any) => change.key);
    expect(keys).toEqual(expect.arrayContaining(["system.attributes.movement.speeds.fly", "system.traits.dr.bypasses", "system.abilities.con.save.roll.mode"]));
    const data = { name: "Shield of Shadow Form", effects: [{ name: "Shield of Shadow Form", system: { changes: [{ key: "system.attributes.movement.speeds.fly", value: "10" }] } }] };
    shield.override.func({ enricher: { data } });
    expect(data.effects).toEqual([]);
  });

  it("holds nine bloodstone charges, found with three, regained only from a dragon", async () => {
    const sword = weapon(ItemEnrichers.NineLives, "Nine Lives");
    expect(sword.override).toMatchObject({ retainUseSpent: true, uses: { max: "9", spent: 6, recovery: [] } });
    // dynamic sync writes the 9-charge spent count to DDB, so a count DDB returns is not offset again
    const synced = named(ItemEnrichers.NineLives, "Nine Lives", { data: { name: "Nine Lives", type: "weapon", system: { uses: { spent: 7 } } }, parsingType: "weapon" });
    expect(synced.override.uses).toMatchObject({ max: "9", spent: 7 });
    expect(names(sword)).toEqual(["Bloodstone Save", "Drink Dragon Blood"]);
    expect(sword.additionalActivities[1].overrides).toMatchObject({ itemConsumeValue: "-min(1, @item.uses.spent)", addActivityConsume: true });
    // a full sword spends neither the regain nor its dawn use
    sword.data.system.activities = { drink: { name: "Drink Dragon Blood", consumption: { targets: [
      { type: "itemUses", value: "-min(1, @item.uses.spent)" }, { type: "activityUses", value: "1" },
    ] } } };
    await sword.cleanup();
    expect(sword.data.system.activities.drink.consumption.targets.map((target: any) => target.value)).toEqual(["-min(1, @item.uses.spent)", "min(1, @item.uses.spent)"]);
  });

  it("stops the WEL recipes, tome and enucleator spending their only use", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.YserthraxsCorruptionPoisonRecipe, "Yserthrax's Corruption Poison Recipe"],
      [ItemEnrichers.GlowingPoisonRecipe, "Glowing Poison Recipe"],
      [ItemEnrichers.HeavenkillerChronicles, "Heavenkiller Chronicles"],
    ] as [TEnricher, string][]) {
      const item = named(Enricher, name);
      expect(item.activity).toMatchObject({ noConsumeTargets: true });
      expect(item.override).toEqual({ uses: { spent: 0, max: "", recovery: [], autoDestroy: false } });
    }
    const glowing = named(ItemEnrichers.GlowingPoisonRecipe, "Glowing Poison Recipe");
    expect(glowing.activity).toMatchObject({ noTemplate: true, targetType: "creature", data: { save: { dc: { calculation: "int", formula: "" } } } });
    expect(glowing.clearAutoStatusEffect).toBe(true);
    expect(glowing.effects[0]).toMatchObject({ activityMatch: "Glowing Poison", statuses: ["Poisoned"], options: { durationSeconds: 28800 } });
    // the force damage is per turn, so the dose hint stays on the save
    expect(named(ItemEnrichers.YserthraxsCorruptionPoisonRecipe, "Yserthrax's Corruption Poison Recipe").activity.primaryOnly).toBe(true);
    const enucleator = named(ItemEnrichers.EnucleatorModifications, "Enucleator Modifications");
    expect(enucleator.activity).toMatchObject({ noConsumeTargets: true });
    expect(enucleator.override).toMatchObject({ uses: { max: "3", recovery: [] } });
  });

  it("keeps an activity-bearing type for the star map, the treasure rat, the balm and the spell form", () => {
    const map = named(ItemEnrichers.StarMapOfCreation, "Star Map of Creation");
    expect(map.activity).toMatchObject({ name: "Read an Omen", noConsumeTargets: true, activationType: "minute" });
    expect(map.override).toEqual({ uses: { spent: 0, max: "", recovery: [], autoDestroy: false } });
    const rat = named(ItemEnrichers.TreasureRat, "Treasure Rat");
    expect(rat.activity).toMatchObject({ name: "Open the Cage", addItemConsume: true });
    expect(rat.override).toMatchObject({ uses: { max: "1", recovery: [] } });
    expect(rat.additionalActivities[0].overrides).toMatchObject({ itemConsumeValue: "-min(1, @item.uses.spent)" });
    const balm = named(ItemEnrichers.BalmOfShiftingForm, "Balm of Shifting Form");
    expect(balm.activity.data.duration).toMatchObject({ units: "spec", special: "Until you finish a long rest" });
    expect(balm.effects[0]).toMatchObject({ activityMatch: "Apply the Balm", options: { expiry: "longRest" } });
    const form = named(ItemEnrichers.SpellFormOfErasure, "Spell Form of Erasure");
    expect(form.activity).toMatchObject({ name: "Complete the Ritual", activationType: "hour" });
    expect(names(form)).toEqual(["Decipher the Sphere", "Erasure Check"]);
    expect(form.additionalActivities[1].build.checkOverride).toMatchObject({ ability: "int", associated: ["arc"], dc: { formula: "40" } });
  });

  it("names the mirror's and the lenses' parsed actions and keeps their dawn spend", () => {
    const mirror = named(ItemEnrichers.XaantikorijeksLookingGlass, "Xaantikorijek's Looking Glass");
    expect(mirror.override).toMatchObject({ retainUseSpent: true, uses: { max: "1" } });
    expect(mirror.activity).toMatchObject({ targetType: "creatureOrObject", targetCount: "1" });
    expect(named(ItemEnrichers.PsiLenses, "Psi Lenses").activity).toMatchObject({ name: "Teleport to the Other Lens" });
  });

  it("gives the book of secrets ten secrets, an hour each", () => {
    const book = named(ItemEnrichers.BookOfSecrets, "Book of Secrets");
    expect(book.activity).toMatchObject({ name: "Find a Secret", activationType: "hour", addItemConsume: true });
    expect(book.override).toMatchObject({ retainUseSpent: true, uses: { max: "10", recovery: [] } });
  });

  it("restores the soul lamp's charge from a death nearby, and gives the quill one sign-off of its own", () => {
    const lamp = named(ItemEnrichers.SoulLamp, "Soul Lamp");
    expect(lamp.additionalActivities[0].overrides).toMatchObject({ itemConsumeValue: "-min(1, @item.uses.spent)" });
    expect(lamp.override).toMatchObject({ uses: { max: "6", recovery: [] } });
    const quill = named(ItemEnrichers.TheClosingArgument, "The Closing Argument");
    expect(quill.activity).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
  });

  it("flips the hourglass for a d4 on attacks and saves once per dawn, and halves the smash on a save", () => {
    const sands = named(ItemEnrichers.SandsOfWar, "Sands of War");
    expect(sands.activity).toMatchObject({ name: "Smash the Hourglass", data: { damage: { onSave: "half" } } });
    const insight = sands.effects.find((effect: any) => effect.name === "Sands of War: Tactical Insight");
    expect(insight.changes.map((change: any) => [change.key, change.value])).toEqual([["attack", "1d4"], ["save", "1d4"]]);
    expect(sands.additionalActivities[1].overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });
});

describe("Grim Hollow: Player Pack item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  // the Player Pack's copies are 2014 rules, the Campaign Guide's reprints 2024
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous", is2014 = true }: { data?: Record<string, any>; parsingType?: string; is2014?: boolean } = {}) => build(Enricher, {
    name,
    is2014,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "" } },
  });
  const weapon = (Enricher: TEnricher, name: string, is2014 = true) => named(Enricher, name, { data: { name, type: "weapon", system: {} }, parsingType: "weapon", is2014 });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name ?? activity.overrides?.name);

  it("gives the charged items DDB sends no limited use their text's pools", () => {
    for (const [Enricher, name, is2014, max, recovery] of [
      [ItemEnrichers.ArcRifle, "Arc Rifle", true, "4", { period: "dawn", type: "formula", formula: "1d4" }],
      [ItemEnrichers.CinderCoat, "Cinder Coat", true, "3", { period: "dawn", type: "formula", formula: "1d3" }],
      [ItemEnrichers.CloakOfTheStygianBat, "Cloak of the Stygian Bat", true, "1", { period: "lr", type: "recoverAll" }],
      [ItemEnrichers.CloakOfTheStygianBat, "Cloak of the Stygian Bat", false, "1", { period: "dawn", type: "recoverAll" }],
      [ItemEnrichers.RingOfHiddenDesire, "Ring of Hidden Desire", true, "3", { period: "day", type: "recoverAll" }],
      [ItemEnrichers.TelltaleHeart, "Telltale Heart", true, "1", { period: "lr", type: "recoverAll" }],
      [ItemEnrichers.TelltaleHeart, "Telltale Heart", false, "1", { period: "dawn", type: "recoverAll" }],
    ] as [TEnricher, string, boolean, string, Record<string, string>][]) {
      expect(named(Enricher, name, { is2014 }).override).toMatchObject({ retainUseSpent: true, uses: { max, recovery: [recovery] } });
    }
  });

  it("makes the arc rifle's torrent a Dexterity save in a line, with each printing's DC and dice", () => {
    const rifle = named(ItemEnrichers.ArcRifle, "Arc Rifle");
    expect(rifle.stopDefaultActivity).toBe(true);
    expect(names(rifle)).toEqual(["Lightning Torrent", "Last Charge Check"]);
    expect(rifle.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["dex"], dc: { formula: "@prof + @abilities.dex.mod" } });
    expect(rifle.additionalActivities[0].overrides.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 6, denomination: 6 }] });
    expect(rifle.additionalActivities[0].build.targetOverride.template).toMatchObject({ type: "line", size: "60", width: "5" });
    expect(rifle.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    const reprint = named(ItemEnrichers.ArcRifle, "Arc Rifle", { is2014: false });
    expect(reprint.additionalActivities[0].build.saveOverride).toMatchObject({ dc: { formula: "15" } });
    expect(reprint.additionalActivities[0].overrides.data.damage.parts[0]).toMatchObject({ number: 4, denomination: 6 });
  });

  it("gives the twin weapons a hovering attack and each printing's spells, once each per dawn, with the DC only on saves", () => {
    const ardor = weapon(ItemEnrichers.Ardor, "Ardor");
    const zeal = weapon(ItemEnrichers.Zeal, "Zeal");
    expect(names(ardor).slice(0, 2)).toEqual(["Release Ardor", "Hovering Attack"]);
    expect(ardor.additionalActivities[1]).toMatchObject({
      duplicate: true,
      overrides: { activationType: "bonus", data: { range: { value: "55", units: "ft" }, visibility: { requireMagic: true } } },
    });
    expect(ardor.casts.map((cast: any) => cast.spell)).toEqual(["Bane", "Banishment", "Bestow Curse", "Branding Smite", "Incendiary Cloud"]);
    expect(zeal.casts.map((cast: any) => cast.spell)).toEqual(["Banishment", "Branding Smite", "Beacon of Hope", "Earthquake", "Heroism"]);
    expect(zeal.casts[0]).toMatchObject({ dc: 18, period: "dawn" });
    expect(zeal.casts.filter((cast: any) => !cast.dc).map((cast: any) => cast.spell)).toEqual(["Branding Smite", "Beacon of Hope", "Heroism"]);
    expect(zeal.override).toEqual({ retainActivityUseSpent: true });
    const ardor2024 = weapon(ItemEnrichers.Ardor, "Ardor", false);
    const zeal2024 = weapon(ItemEnrichers.Zeal, "Zeal", false);
    expect(ardor2024.casts.map((cast: any) => cast.spell)).toEqual(["Bane", "Bestow Curse", "Incendiary Cloud"]);
    expect(zeal2024.casts.map((cast: any) => cast.spell)).toEqual(["Beacon of Hope", "Earthquake", "Heroism"]);
    expect(ardor2024.additionalActivities[0].build.activationOverride.condition).toContain("in your space");
  });

  it("keeps the bow's plain attack and gives each arrow its own attack, dealing only its own damage", async () => {
    const bow = weapon(ItemEnrichers.BowOfFour, "Bow of Four");
    expect(bow.activity).toMatchObject({ primaryOnly: true, data: { damage: { includeBase: true, parts: [] }, duration: { units: "inst" } } });
    expect(names(bow)).toEqual(["Arrow of Air", "Arrow of Earth", "Arrow of Fire", "Arrow of Water"]);
    expect(bow.additionalActivities[0]).toMatchObject({ duplicate: true, overrides: { data: { visibility: { requireMagic: true } } } });
    expect(bow.additionalActivities[0].overrides.data.damage).toMatchObject({ includeBase: false, parts: [{ number: 2, denomination: 8, types: ["lightning"] }] });
    expect(bow.additionalActivities[3].overrides.data.damage.parts[0].types).toEqual(["cold"]);
    const reprint = weapon(ItemEnrichers.BowOfFour, "Bow of Four", false);
    expect(reprint.additionalActivities[0].overrides.data.damage).toMatchObject({ includeBase: false, parts: [{ number: 4, denomination: 8 }] });
    expect(reprint.additionalActivities[0].overrides.activationCondition).toContain("Bonus Action");
    // each summoned arrow's attack starts with no ammunition picked; the plain attack keeps dnd5e's pick
    const data = {
      name: "Bow of Four",
      system: { activities: { plain: { name: "Bow of Four" }, air: { name: "Arrow of Air" }, water: { name: "Arrow of Water" } } },
      flags: {},
    };
    await build(ItemEnrichers.BowOfFour, { name: "Bow of Four", is2014: true, data, ddbParser: { ...parser, data, parsingType: "weapon", originalName: "Bow of Four", ddbName: "Bow of Four", ddbDefinition: { description: "" } } }).cleanup();
    expect(data.flags).toEqual({ dnd5e: { last: { air: { ammunition: "" }, water: { ammunition: "" } } } });
  });

  it("moves the cloak's hearing Advantage to an opt-in and drops DDB's always-on changes", () => {
    const cloak = named(ItemEnrichers.CloakOfTheStygianBat, "Cloak of the Stygian Bat");
    expect(cloak.effects[0]).toMatchObject({ activityMatch: "Activate the Cloak", options: { durationSeconds: 60 } });
    expect(cloak.effects[0].changes.map((change: any) => change.key)).toEqual(["system.attributes.movement.speeds.fly", "system.attributes.senses.ranges.blindsight"]);
    const data = { name: "Cloak of the Stygian Bat", effects: [{ name: "Cloak of the Stygian Bat", system: { changes: [{ key: "system.skills.prc.roll.mode", value: "1" }] } }] };
    cloak.override.func({ enricher: { data } });
    expect(data.effects).toEqual([]);
    // the Campaign Guide's modifiers also grant the activated form's fly speed and blindsight permanently
    const reprint = named(ItemEnrichers.CloakOfTheStygianBat, "Cloak of the Stygian Bat", { is2014: false });
    const reprintData = {
      name: "Cloak of the Stygian Bat",
      effects: [{
        name: "Cloak of the Stygian Bat",
        system: { changes: [{ key: "system.attributes.senses.ranges.blindsight", value: "120" }, { key: "system.attributes.movement.speeds.fly", value: "30" }] },
      }],
    };
    reprint.override.func({ enricher: { data: reprintData } });
    expect(reprintData.effects).toEqual([]);
  });

  it("makes the tincture's fire vulnerability override resistance and immunity", () => {
    const tincture = named(ItemEnrichers.FlammableTincture, "Flammable Tincture");
    expect(tincture.activity.data.range).toMatchObject({ value: "30", units: "ft" });
    expect(tincture.effects[0].changes.map((change: any) => [change.key, change.type])).toEqual([
      ["system.traits.dv.value", "add"], ["system.traits.dr.value", "subtract"], ["system.traits.di.value", "subtract"],
    ]);
  });

  it("emits the light drinker's darkness as a darkness source on the token, at each printing's size", () => {
    const sword = weapon(ItemEnrichers.LightDrinker, "Light Drinker");
    expect(names(sword)).toEqual(["Emit Darkness", "Resize the Darkness"]);
    expect(sword.activity).toMatchObject({ primaryOnly: true, data: { duration: { units: "inst" } } });
    // the Player Pack's darkness is at will
    expect(sword.additionalActivities[0].overrides.data.uses).toBeUndefined();
    expect(sword.override).toEqual({});
    expect(sword.effects[0].tokenChanges.map((change: any) => [change.key, change.value])).toEqual([
      ["token.light.negative", "true"], ["token.light.bright", "15"], ["token.light.dim", "15"],
    ]);
    const reprint = weapon(ItemEnrichers.LightDrinker, "Light Drinker", false);
    expect(reprint.additionalActivities[0].overrides.data).toMatchObject({
      uses: { max: "1", recovery: [{ period: "sr" }] },
      duration: { value: "1", units: "minute" },
    });
    expect(reprint.effects[0].options.durationSeconds).toBe(60);
    expect(reprint.override).toEqual({ retainActivityUseSpent: true });
    expect(reprint.effects[0].tokenChanges.map((change: any) => change.value)).toEqual(["true", "20", "20"]);
  });

  it("keeps the telltale heart's fear save free, spending the use only on listening", () => {
    const heart = named(ItemEnrichers.TelltaleHeart, "Telltale Heart");
    expect(heart.activity).toMatchObject({ name: "Resist Fear", noConsumeTargets: true });
    expect(heart.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(heart.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.advantage", value: "riderStatuses.frightened" });
    // the AC5e opt-in spends the heart's own use; without AC5e a disabled fallback
    expect(heart.effects[1]).toMatchObject({ ac5eOnly: true, ac5eChanges: [{ key: "flags.automated-conditions-5e.check.advantage" }] });
    expect(heart.effects[1].ac5eChanges[0].value).toMatch(/^optin; ability\.int; usesCount=Item\./);
    expect(heart.effects[2]).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    // the Campaign Guide's save ends the condition once gained, with no Advantage on saves
    const reprint = named(ItemEnrichers.TelltaleHeart, "Telltale Heart", { is2014: false });
    expect(reprint.activity.activationCondition).toContain("Frightened");
    expect(reprint.effects.map((effect: any) => effect.name)).not.toContain("Telltale Heart: Fearless");
    expect(reprint.effects[0].ac5eChanges[0].value).toContain("dawn");
    expect(heart.effects[1].ac5eChanges[0].value).toContain("long rest");
  });

  it("builds the coat's charged fire damage, and names the ring's and the armor's", () => {
    const coat = named(ItemEnrichers.CinderCoat, "Cinder Coat");
    expect(coat.type).toBe("damage");
    expect(coat.activity).toMatchObject({
      name: "Cinder Strike",
      addItemConsume: true,
      allowCritical: true,
      data: { activation: { type: "special", value: null }, range: { units: "spec" }, damage: { parts: [{ number: 1, denomination: 10, types: ["fire"] }] } },
    });
    expect(coat.activity.activationCondition).toContain("with an attack");
    expect(named(ItemEnrichers.CinderCoat, "Cinder Coat", { is2014: false }).activity.activationCondition).toContain("melee attack");
    expect(named(ItemEnrichers.RingOfHiddenDesire, "Ring of Hidden Desire").activity.data.duration).toMatchObject({ units: "inst" });
    // a character import has no parsed pool, so these spend the enricher's uses themselves
    for (const [Enricher, name] of [[ItemEnrichers.RingOfHiddenDesire, "Ring of Hidden Desire"], [ItemEnrichers.CloakOfTheStygianBat, "Cloak of the Stygian Bat"]] as [TEnricher, string][]) {
      expect(named(Enricher, name).activity.addItemConsume).toBe(true);
    }
    expect(named(ItemEnrichers.CarvalothScaleArmor, "Carvaloth Scale Armor").effects[0].ac5eChanges[0].value).toContain("skill.ste");
    // the Campaign Guide's Advantage is every Stealth check, DDB's own change
    expect(named(ItemEnrichers.CarvalothScaleArmor, "Carvaloth Scale Armor", { is2014: false }).effects).toEqual([]);
  });
});

describe("Book of Ebon Tides item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous", sourceId = 151 }: { data?: Record<string, any>; parsingType?: string; sourceId?: number } = {}) => build(Enricher, {
    name,
    is2014: true,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId, sourceType: 1 }] } },
  });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name ?? activity.overrides?.name);

  it("gives the charged items DDB sends no limited use their text's pools", () => {
    for (const [Enricher, name, max, recovery] of [
      [ItemEnrichers.BookOfEbonTides, "Book of Ebon Tides", "15", { period: "dawn", type: "formula", formula: "2d6 + 3" }],
      [ItemEnrichers.HecatesLantern, "Hecate's Lantern", "12", { period: "dawn", type: "formula", formula: "1d12 + 1" }],
      [ItemEnrichers.HecatesDagger, "Hecate's Dagger", "1", { period: "day", type: "recoverAll" }],
      [ItemEnrichers.StaffOfRadiance, "Staff of Radiance", "10", { period: "dawn", type: "formula", formula: "1d6 + 4" }],
      [ItemEnrichers.StaffOfTheVoid, "Staff of the Void", "10", { period: "day", type: "formula", formula: "1d6 + 4" }],
      [ItemEnrichers.WandOfShadows, "Wand of Shadows", "5", { period: "day", type: "formula", formula: "1d6 + 1" }],
      [ItemEnrichers.WandOfTides, "Wand of Tides", "5", { period: "day", type: "formula", formula: "1d4 + 1" }],
      [ItemEnrichers.RingOfDaylight, "Ring of Daylight", "3", { period: "dawn", type: "formula", formula: "1d3" }],
      [ItemEnrichers.RingOfTheGhouls, "Ring of the Ghouls", "3", { period: "dawn", type: "formula", formula: "1d3" }],
      [ItemEnrichers.ShieldOfDawnsHerald, "Shield of Dawn's Herald", "3", { period: "dawn", type: "formula", formula: "1d3" }],
      [ItemEnrichers.ShieldOfSwans, "Shield of Swans", "3", { period: "dawn", type: "formula", formula: "1d3" }],
      [ItemEnrichers.WhisperingCloak, "Whispering Cloak", "60", { period: "dusk", type: "recoverAll" }],
      [ItemEnrichers.GhostArmor, "Ghost Armor (Hide)", "@details.level", { period: "day", type: "recoverAll" }],
      [ItemEnrichers.SerpentHide, "Serpent Hide", "1", { period: "lr", type: "recoverAll" }],
      [ItemEnrichers.ArmorOfTheBlackRiver, "Armor of the Black River (Plate)", "1", { period: "dawn", type: "recoverAll" }],
      [ItemEnrichers.FrostglowWeapon, "Frostglow Dagger", "1", { period: "dawn", type: "recoverAll" }],
    ] as [TEnricher, string, string, Record<string, string>][]) {
      expect(named(Enricher, name).override).toMatchObject({ retainUseSpent: true, uses: { max, recovery: [recovery] } });
    }
  });

  it("throws an illusion seed for its one use, destroying it, with everything it does on the throw", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.AleSeed, "Ale Seed"],
      [ItemEnrichers.DragonSeed, "Dragon Seed"],
      [ItemEnrichers.TavernSeed, "Tavern Seed"],
    ] as [TEnricher, string][]) {
      const seed = named(Enricher, name);
      expect(seed.override).toEqual({ uses: { spent: 0, max: "1", recovery: [], autoDestroy: true } });
      expect(seed.activity).toMatchObject({ name: "Throw the Seed", activationType: "action", addItemConsume: true, targetType: "space" });
      // throwing the last seed deletes the item, so nothing may wait for later on it
      expect(seed.additionalActivities ?? []).toEqual([]);
    }
    expect(named(ItemEnrichers.DragonSeed, "Dragon Seed").activity.data.roll).toMatchObject({ formula: "1d20" });
    expect(named(ItemEnrichers.DragonSeed, "Dragon Seed").activity.activationCondition).toContain("Charisma saving throw");
    expect(named(ItemEnrichers.RainAndThunderSeed, "Rain and Thunder Seed").activity.data).toMatchObject({ roll: { formula: "1d8" }, duration: { special: "1d8 hours" } });
    const bonfire = named(ItemEnrichers.BonfireSeed, "Bonfire Seed");
    expect(bonfire.type).toBe("damage");
    expect(bonfire.activity.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 6, types: ["fire"] });
    const forest = named(ItemEnrichers.ForestSeed, "Forest Seed");
    expect(forest.type).toBe("check");
    expect(forest.activity.data.check).toEqual({ ability: "", associated: ["nat", "sur"], dc: { calculation: "", formula: "" } });
    expect(named(ItemEnrichers.KnightlySeed, "Knightly Seed").activity.data.check.associated).toEqual(["ath", "acr"]);
    expect(named(ItemEnrichers.AleSeed, "Ale Seed").type).toBe("utility");
  });

  it("moves always-on speeds and senses DDB gave into the activated forms", () => {
    const effect = (name: string, key: string) => ({ name, system: { changes: [{ key, value: "1" }] } });
    for (const [Enricher, name, key] of [
      [ItemEnrichers.ArmorOfTheBlackRiver, "Armor of the Black River (Plate)", "system.attributes.movement.speeds.fly"],
      [ItemEnrichers.ShieldOfSwans, "Shield of Swans", "system.attributes.movement.speeds.fly"],
      [ItemEnrichers.EmeraldGoblet, "Emerald Goblet", "system.attributes.senses.ranges.darkvision"],
      [ItemEnrichers.BookOfEbonTides, "Book of Ebon Tides", "system.skills.arc.value"],
    ] as [TEnricher, string, string][]) {
      const data = { name, effects: [effect(name, key), effect(`${name}: Kept`, key)] };
      named(Enricher, name).override.func({ enricher: { data } });
      expect(data.effects.map((entry: any) => entry.name)).toEqual([`${name}: Kept`]);
    }
    const raven = { name: "Cloak of the Raven", effects: [{ name: "Cloak of the Raven", system: { changes: [
      { key: "system.attributes.movement.speeds.fly", value: "30" }, { key: "system.skills.prc.roll.mode", value: "1" },
    ] } }] };
    named(ItemEnrichers.CloakOfTheRaven, "Cloak of the Raven").override.func({ enricher: { data: raven } });
    expect(raven.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.skills.prc.roll.mode"]);
    expect(named(ItemEnrichers.ArmorOfTheBlackRiver, "Armor of the Black River").effects[0]).toMatchObject({
      activityMatch: "Ghostly Form",
      options: { durationSeconds: 600 },
      changes: [{ key: "system.attributes.movement.speeds.fly", value: "200" }],
    });
  });

  it("gives the frostglow light paralysis on a failure and a halted speed either way, and drops DDB's parsed save", () => {
    const dagger = named(ItemEnrichers.FrostglowWeapon, "Frostglow Dagger", { data: { name: "Frostglow Dagger", type: "weapon", system: {} }, parsingType: "weapon" });
    expect(dagger.activity).toMatchObject({ primaryOnly: true, data: { duration: { units: "inst" } } });
    expect(dagger.additionalActivities[0].build).toMatchObject({
      saveOverride: { ability: ["con"], dc: { formula: "15" } },
      activationOverride: { type: "bonus" },
      targetOverride: { template: { type: "radius", size: "30" } },
    });
    expect(dagger.effects.map((effect: any) => [effect.statuses ?? [], effect.onSave ?? false])).toEqual([[[], true], [["paralyzed"], false]]);
    const data = { name: "Frostglow Dagger", system: { activities: { attack: { type: "attack", name: "" }, save: { type: "save", name: "Save" } } } };
    dagger.override.func({ enricher: { data } });
    expect(Object.keys(data.system.activities)).toEqual(["attack"]);
    const root = named(ItemEnrichers.FrostglowWeapon, "Frostglow Weapon");
    expect([root.activity, root.additionalActivities, root.override]).toEqual([null, [], null]);
  });

  it("adds 10 feet to each lunar lance's reach, keeping a thrown spear's range", () => {
    const reach = (name: string, properties: string[], range: Record<string, any>) => {
      const data = { name, system: { properties, range } };
      named(ItemEnrichers.LunarLances, name).override.func({ enricher: { data } });
      return data.system.range;
    };
    expect(reach("Lunar Glaive", ["hvy", "rch", "two"], { value: 10, units: "ft" })).toEqual({ value: null, units: "ft", reach: 20 });
    expect(reach("Lunar Quarterstaff", ["ver"], { value: 5, units: "ft" })).toEqual({ value: null, units: "ft", reach: 15 });
    expect(reach("Lunar Spear", ["thr", "ver"], { value: 20, long: 60, units: "ft" })).toEqual({ value: 20, long: 60, units: "ft", reach: 15 });
    expect(named(ItemEnrichers.LunarLances, "Lunar Lances").override).toBeNull();
    // the exact hints also reach another book's moonlight Lunar Halberd and Lunar Lance
    expect(named(ItemEnrichers.LunarLances, "Lunar Halberd", { sourceId: 160 }).override).toBeNull();
  });

  it("turns the skin cloaks and serpent hide into their beasts, keeping what each says you keep", () => {
    const form = (Enricher: TEnricher, name: string) => named(Enricher, name).activity;
    expect(named(ItemEnrichers.BearskinCloak, "Bearskin Cloak").beast).toBe("Brown Bear");
    expect(named(ItemEnrichers.WolfskinCloak, "Wolfskin Cloak").beast).toBe("Dire Wolf");
    expect(named(ItemEnrichers.SerpentHide, "Serpent Hide").beast).toBe("Giant Constrictor Snake");
    expect(form(ItemEnrichers.BearskinCloak, "Bearskin Cloak").data.settings.keep).toEqual(expect.arrayContaining(["physical", "mental", "saves", "hp"]));
    expect(form(ItemEnrichers.SerpentHide, "Serpent Hide").data.settings.keep).not.toContain("physical");
    expect(form(ItemEnrichers.SerpentHide, "Serpent Hide")).toMatchObject({ name: "Assume Serpent Form", addItemConsume: true });
    // pinned by the 2014 DDB id for the factory's resolver, whatever the legacy postfix names the actor
    expect(form(ItemEnrichers.BearskinCloak, "Bearskin Cloak").data.profiles.map((profile: any) => [profile.name, profile.uuid])).toEqual([["Brown Bear#16816", ""]]);
    expect(form(ItemEnrichers.WolfskinCloak, "Wolfskin Cloak").data.profiles[0].name).toBe("Dire Wolf#16841");
    expect(form(ItemEnrichers.SerpentHide, "Serpent Hide").data.profiles[0].name).toBe("Giant Constrictor Snake#16878");
    // features you keep keep their effects
    expect(form(ItemEnrichers.BearskinCloak, "Bearskin Cloak").data.settings.effects).toEqual(["origin", "otherOrigin", "spell", "class", "feat", "background"]);
    const seal = named(ItemEnrichers.SealskinCloak, "Sealskin Cloak");
    expect(seal.effects[0].changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.attributes.ac.override", "12"],
      ["system.attributes.movement.speeds.swim", "40"],
    ]);
    expect(seal.additionalActivities[0].overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, bonus: "@mod", types: ["piercing"] });
  });

  it("casts each charged item's spells for their costs, the free ones spending nothing", async () => {
    const radiance = named(ItemEnrichers.StaffOfRadiance, "Staff of Radiance", { data: { name: "Staff of Radiance", type: "weapon", system: {} }, parsingType: "weapon" });
    const casts = radiance.additionalActivities.filter((activity: any) => activity.init?.type === "cast");
    expect(casts.map((cast: any) => [cast.init.name, cast.overrides.itemConsumeValue ?? "0"])).toEqual([
      ["Burning Radiance", "4"], ["Daylight", "2"], ["Searing Sun", "3"], ["Sunburst", "5"], ["Douse Light", "0"], ["Light", "0"],
    ]);
    const book = named(ItemEnrichers.BookOfEbonTides, "Book of Ebon Tides");
    expect(names(book).slice(0, 3)).toEqual(["Ebon Tides", "Shadow Lore", "Retributive Shadows"]);
    expect(book.additionalActivities[0]).toMatchObject({ build: { checkOverride: { ability: "int", associated: ["arc"] } }, overrides: { itemConsumeValue: "5" } });
    expect(book.effects[0].changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.skills.arc.bonuses.check", "@prof"], ["system.skills.his.bonuses.check", "@prof"], ["system.skills.rel.bonuses.check", "@prof"],
    ]);
    const dagger = named(ItemEnrichers.HecatesDagger, "Hecate's Dagger");
    expect(dagger.additionalActivities.find((activity: any) => activity.init?.type === "cast" && activity.init.name === "Geas")).toBeUndefined();
    const { Geas: geas } = await parsedCasts(ItemEnrichers.HecatesDagger, ["Geas"], {
      name: "Hecate's Dagger",
      is2014: true,
      ddbParser: { ...parser, parsingType: "wondrous", originalName: "Hecate's Dagger", ddbName: "Hecate's Dagger", ddbDefinition: { description: "", sources: [{ sourceId: 151, sourceType: 1 }] } },
    });
    expect(geas.uses).toMatchObject({ max: "1", recovery: [{ period: "day" }] });
    const lantern = named(ItemEnrichers.HecatesLantern, "Hecate's Lantern");
    expect(lantern.additionalActivities.find((activity: any) => activity.init?.name === "Force Shift").build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "13" } });
  });

  it("lets the wand of shadows raise darkbolt a level for each further charge", async () => {
    const data = { name: "Wand of Shadows", system: { activities: { cast: { type: "cast", name: "Darkbolt", spell: { uuid: "x" }, consumption: {} } } } };
    const wand = build(ItemEnrichers.WandOfShadows, { name: "Wand of Shadows", is2014: true, data, ddbParser: { ...parser, data, parsingType: "wand", originalName: "Wand of Shadows", ddbName: "Wand of Shadows", ddbDefinition: { description: "" } } });
    await wand.cleanup();
    expect(data.system.activities.cast).toMatchObject({
      consumption: { targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount", formula: "1" } }], scaling: { allowed: true, max: "5" } },
      spell: { level: 2 },
    });
  });

  it("fixes the wines' and philters' effects", () => {
    const winter = { name: "Wine of the Winter Court", effects: [{ name: "x", system: { changes: [{ key: "system.abilities.wis.save.roll.bonus", value: "@abilities.wis.mod" }] } }] };
    named(ItemEnrichers.WineOfTheWinterCourt, "Wine of the Winter Court").override.func({ enricher: { data: winter } });
    expect(winter.effects[0].system.changes[0].value).toBe("@prof");
    const anger = named(ItemEnrichers.PhilterOfRighteousAnger, "Philter of Righteous Anger");
    expect(anger.clearAutoEffects).toBe(true);
    expect(anger.effects[0].changes.map((change: any) => change.key)).toEqual([
      "system.rolls.attack.mwak.mode", "system.rolls.attack.msak.mode", "system.rolls.damage.mwak.bonus",
    ]);
    expect(anger.activity.data.damage.parts).toEqual([]);
    expect(named(ItemEnrichers.WineOfTheStarryVoid, "Wine of the Starry Void").activity.data.roll).toMatchObject({ formula: "10d20" });
  });

  it("spends a whispering cloak use per minute of shadow form, up to all 60", () => {
    const cloak = named(ItemEnrichers.WhisperingCloak, "Whispering Cloak");
    expect(cloak.activity).toMatchObject({ addScalingMode: "amount", addScalingFormula: "", addConsumptionScalingMax: "@item.uses.max", data: { duration: { value: "@scaling", units: "minute" } } });
  });

  it("casts the book's spells as an action and geas from the dagger at its own casting time", async () => {
    const cast = (name: string) => ({ type: "cast", name, spell: { uuid: "x" }, activation: { type: "bonus", value: 1 }, consumption: { targets: [] } });
    const book = { name: "Book of Ebon Tides", system: { activities: { a: cast("Cloak of Shadow"), b: cast("Shadow Gateway") } } };
    await build(ItemEnrichers.BookOfEbonTides, { name: book.name, is2014: true, data: book, ddbParser: { ...parser, data: book, parsingType: "wondrous", originalName: book.name, ddbName: book.name, ddbDefinition: { description: "" } } }).cleanup();
    expect(Object.values(book.system.activities).map((activity: any) => activity.activation)).toEqual([
      { type: "action", value: 1, condition: "", override: true }, { type: "action", value: 1, condition: "", override: true },
    ]);
    const dagger = { name: "Hecate's Dagger", system: { activities: { a: cast("Geas") } } };
    await build(ItemEnrichers.HecatesDagger, { name: dagger.name, is2014: true, data: dagger, ddbParser: { ...parser, data: dagger, parsingType: "weapon", originalName: dagger.name, ddbName: dagger.name, ddbDefinition: { description: "" } } }).cleanup();
    expect(dagger.system.activities.a).toMatchObject({
      activation: { type: "minute", value: 1 },
      uses: { max: "1", recovery: [{ period: "day" }] },
      consumption: { targets: [{ type: "activityUses", value: "1" }] },
    });
    expect(named(ItemEnrichers.HecatesDagger, "Hecate's Dagger").effects[0].ac5eChanges[0].value).toMatch(/^optin; ability\.int \|\| ability\.wis \|\| ability\.cha;/);
    expect(named(ItemEnrichers.PhilterOfWakingDreams, "Philter of Waking Dreams").override).toEqual({ spendOwnQuantity: true });
    const check = named(ItemEnrichers.BookOfEbonTides, "Book of Ebon Tides").additionalActivities.find((activity: any) => activity.init?.name === "Last Charge Check");
    expect(check.overrides.activationCondition).toContain("loses its Spells property");
  });

  it("keeps the free casts free when DDB ships them with a charge cost", async () => {
    const shipped = (name: string) => ({ type: "cast", name, spell: { uuid: "x" }, uses: { spent: 0, max: "", recovery: [] }, consumption: { targets: [{ type: "itemUses", target: "", value: "1" }] } });
    for (const [Enricher, name, free] of [
      [ItemEnrichers.BookOfEbonTides, "Book of Ebon Tides", "Minor Illusion"],
      [ItemEnrichers.StaffOfRadiance, "Staff of Radiance", "Light"],
      [ItemEnrichers.StaffOfTheVoid, "Staff of the Void", "Word of Misfortune"],
    ] as [TEnricher, string, string][]) {
      const data = { name, system: { activities: { a: shipped(free) } } };
      await build(Enricher, { name, is2014: true, data, ddbParser: { ...parser, data, parsingType: "wondrous", originalName: name, ddbName: name, ddbDefinition: { description: "" } } }).cleanup();
      expect(data.system.activities.a.consumption.targets).toEqual([]);
    }
  });

  it("places the lantern's mire, frees the beetle armor of Strength, and holds the wand's darkbolt to DC 15", async () => {
    const mire = named(ItemEnrichers.HecatesLantern, "Hecate's Lantern").additionalActivities.find((activity: any) => activity.init?.name === "Create Mire");
    expect(mire.build.targetOverride.template).toMatchObject({ type: "sphere", size: "40" });
    expect(mire.overrides.noTemplate).toBe(false);
    const armor = { name: "Ebony Beetle Armor (Plate)", system: { strength: 1 } };
    named(ItemEnrichers.EbonyBeetleArmor, armor.name).override.func({ enricher: { data: armor } });
    expect(armor.system.strength).toBe(0);
    const data = { name: "Wand of Shadows", system: { activities: { cast: { type: "cast", name: "Darkbolt", spell: { uuid: "x" }, consumption: {} } } } };
    await build(ItemEnrichers.WandOfShadows, { name: data.name, is2014: true, data, ddbParser: { ...parser, data, parsingType: "wand", originalName: data.name, ddbName: data.name, ddbDefinition: { description: "" } } }).cleanup();
    expect(data.system.activities.cast).toMatchObject({ spell: { challenge: { save: "15", override: true } } });
    const fallback = named(ItemEnrichers.WandOfShadows, "Wand of Shadows").additionalActivities.find((activity: any) => activity.init?.name === "Cast Darkbolt");
    expect(fallback.overrides).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "5", itemConsumeValue: "1" });
    const mark = named(ItemEnrichers.ScepterWeapon, "Scepter Mace").additionalActivities.find((activity: any) => activity.init?.name === "Glowing Mark");
    expect(mark.build.targetOverride.affects.type).toBe("creatureOrObject");
    const frost = named(ItemEnrichers.FrostglowWeapon, "Frostglow Dagger").effects;
    // the tray preselects the first effect, so the either-result one leads
    expect(frost.map((effect: any) => effect.name)).toEqual(["Frostglow: Chilled (Speed 0)", "Frostglow: Paralyzed (Failed Saves Only)"]);
  });

  it("gates the ring's retaliation on attunement and the scepter's mark on sight, and turns daylight ring attacks radiant", () => {
    expect(named(ItemEnrichers.RingOfWintersKiss, "Ring of Winter's Kiss").additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: true });
    const mark = named(ItemEnrichers.ScepterWeapon, "Scepter Mace").effects.find((effect: any) => effect.name === "Scepter Weapon: Glowing Mark");
    expect(mark.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.advantage", value: "canSee" });
    const radiant = named(ItemEnrichers.RingOfDaylight, "Ring of Daylight").effects[1];
    expect(radiant).toMatchObject({ ac5eOnly: true, options: { transfer: true } });
    expect(radiant.ac5eChanges[0].value).toMatch(/^override=radiant;/);
    const fortune = named(ItemEnrichers.PhilterOfEnchantedFortune, "Philter of Enchanted Fortune").effects[0];
    expect(fortune.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.d20.advantage", value: "usesCount=3; 1" });
  });

  it("gives the moonstone armor's save Advantage per ability without AC5e", () => {
    const [optin, fallback] = named(ItemEnrichers.MoonstoneBandedArmor, "Moonstone Banded Armor (Plate)").effects;
    expect(optin).toMatchObject({ ac5eOnly: true, ac5eChanges: [{ key: "flags.automated-conditions-5e.save.advantage" }] });
    expect(fallback).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(fallback.changes.map((change: any) => change.key)).toEqual(["str", "dex", "con", "int", "wis", "cha"].map((ability) => `system.abilities.${ability}.save.roll.mode`));
  });
});

describe("Tales from the Shadows and The Lord of the Rings Roleplaying item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, { data = { name, type: "equipment", system: {} }, parsingType = "wondrous", sourceId = 152 }: { data?: Record<string, any>; parsingType?: string; sourceId?: number } = {}) => build(Enricher, {
    name,
    is2014: true,
    data,
    ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId, sourceType: 1 }] } },
  });
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name ?? activity.overrides?.name);

  it("sets the pools DDB sends no limited use for, and clears the text pools each property replaces with its own", () => {
    expect(named(ItemEnrichers.CombinedMirrorShards, "Combined Mirror Shards").override).toMatchObject({ retainUseSpent: true, uses: { max: "3", recovery: [{ period: "day" }] } });
    expect(named(ItemEnrichers.ShroudOfKairious, "Shroud of Kairious").override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [{ period: "day" }] } });
    expect(named(ItemEnrichers.PaintedStones, "Painted Puce Stone").override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [] } });
    for (const [Enricher, name] of [
      [ItemEnrichers.LilianasRose, "Liliana's Rose"],
      [ItemEnrichers.TheLuminousCodex, "The Luminous Codex"],
    ] as [TEnricher, string][]) {
      expect(named(Enricher, name).override).toEqual({ retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } });
    }
  });

  it("builds the mirror shards' flames as fixed-level saves on the daily pool", () => {
    const shards = named(ItemEnrichers.CombinedMirrorShards, "Combined Mirror Shards");
    const [flame, robust] = shards.additionalActivities;
    expect(flame).toMatchObject({
      init: { name: "Sacred Flame (11th-Level Caster)", type: "save" },
      overrides: { itemConsumeValue: "1", data: { save: { ability: ["dex"], dc: { calculation: "spellcasting" } }, damage: { parts: [{ number: 3, denomination: 8, types: ["radiant"] }] } } },
    });
    expect(robust).toMatchObject({
      init: { name: "Robust Sacred Flame" },
      overrides: { itemConsumeValue: "3", data: { damage: { parts: [{ custom: { enabled: true, formula: "24" }, types: ["radiant"] }] } } },
    });
  });

  it("doubles the chisel's tool proficiencies only for a proficient user", () => {
    expect(named(ItemEnrichers.GoblinChisel, "Goblin Chisel").effects[0].changes).toEqual([
      expect.objectContaining({ key: "system.tools.mason.value", type: "multiply", value: "2" }),
      expect.objectContaining({ key: "system.tools.woodcarver.value", type: "multiply", value: "2" }),
    ]);
  });

  it("gives Liliana's Rose its light, free spare the dying and once-per-long-rest properties", () => {
    const rose = named(ItemEnrichers.LilianasRose, "Liliana's Rose");
    expect(rose.activity).toMatchObject({ name: "Rose of Radiance", activationType: "bonus" });
    expect(names(rose)).toEqual(["Cast Spare the Dying", "Spare the Dying", "Shared Suffering: Prick", "Shared Suffering: Heal", "Shared Suffering: Temporary Hit Points", "Inspiration of the Muse"]);
    const prick = rose.additionalActivities[2];
    expect(prick.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "lr" }] });
    expect(rose.additionalActivities[4].overrides.data.healing).toMatchObject({ number: 2, denomination: 6, types: ["temphp"] });
    expect(rose.effects.map((effect: any) => [effect.name, effect.options.transfer])).toEqual([
      ["Liliana's Rose: Candle Light", true],
      ["Liliana's Rose: Lantern Light", false],
    ]);
  });

  it("casts find steed at will from the coat and opts in to its Advantages", () => {
    const coat = named(ItemEnrichers.NightMessengersCoat, "Night Messenger's Coat");
    expect(coat.stopDefaultActivity).toBe(true);
    expect(names(coat)).toEqual(["Cast Find Steed"]);
    const [skill, , save] = coat.effects;
    expect(skill.ac5eChanges[0].value).toMatch(/^optin; skill\.sur;/);
    expect(save.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.advantage" });
    expect(save.ac5eChanges[0].value).toMatch(/^optin; name=Night Messenger's Coat: Incorruptible;/);
  });

  it("spends Radiant Blast's own use from the codex's AC5e damage type override", () => {
    const codex = named(ItemEnrichers.TheLuminousCodex, "The Luminous Codex");
    expect(names(codex)).toEqual(["Radiant Blast", "Cast Light", "Cast Daylight", "Light", "Daylight"]);
    expect(codex.additionalActivities[0].overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    const [blast] = codex.effects;
    expect(blast.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.damage.typeOverride" });
    expect(blast.ac5eChanges[0].value).toBe(`override=radiant; addTo=all; usesCount=Item.ddbimporter-self-identifier.Activity.${itemActivityId("Radiant Blast")}; optin; name=Radiant Blast; description=Change this spell's damage to radiant; isSpell && !isHeal`);
  });

  it("gives the necklace an AC5e save Advantage against Charmed", () => {
    expect(named(ItemEnrichers.UmbrilOpalNecklace, "Umbril Opal Necklace").effects[0].ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage", value: "riderStatuses.charmed",
    });
  });

  it("spends each painted stone's charge on a bonus action for its colour's effect", () => {
    const stone = (colour: string) => named(ItemEnrichers.PaintedStones, `Painted ${colour} Stone`);
    expect(stone("Puce").activity).toMatchObject({ name: "Expend the Stone", activationType: "bonus", addItemConsume: true, data: { duration: { value: "1", units: "minute" } } });
    expect(stone("Puce").effects[0].changes[0]).toMatchObject({ key: "damage", value: "(2 * @prof)[fire]" });
    expect(stone("Indigo").effects[0]).toMatchObject({ statuses: ["invisible"], daeSpecialDurations: ["1Attack", "1Spell"] });
    expect(stone("Violet").activity.data.target.affects).toMatchObject({ type: "creature", count: "2" });
    expect(stone("Violet").effects[0].changes.map((change: any) => change.value)).toEqual(["frightened", "charmed"]);
    expect(stone("Slate").effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.disadvantage" });
    expect(stone("Slate").effects[0].midiChanges[0]).toMatchObject({ key: "flags.midi-qol.grants.disadvantage.attack.all" });
    expect(stone("Mustard").effects).toHaveLength(6);
    expect(stone("Mustard").activity.data.duration).toMatchObject({ value: "1", units: "hour" });
    expect(names(stone("Mustard"))).toEqual(["Bear's Endurance"]);
    expect(stone("Mustard").additionalActivities[0].overrides.data.healing).toMatchObject({ number: 2, denomination: 6, types: ["temphp"] });
    expect(stone("Juniper").type).toBe("heal");
    expect(stone("Juniper").activity.data.healing).toMatchObject({ custom: { enabled: true, formula: "5 * @prof" }, types: ["temphp"] });
    // dnd5e temporary hit points never expire, so a marker says when to clear the shield's
    expect(stone("Juniper").effects.map((effect: any) => [effect.name, effect.activityMatch, effect.options.durationSeconds])).toEqual([["Painted Juniper Stone: Shield", "Expend the Stone", 60]]);
    expect(names(stone("Umber"))).toEqual(["Magical Spike"]);
    expect(stone("Umber").additionalActivities[0].build.activationOverride).toMatchObject({ type: "reaction" });
    expect(names(stone("Bone"))).toEqual(["Life Drain"]);
    // the unmunched family root changes nothing
    const root = named(ItemEnrichers.PaintedStones, "Painted Stones");
    expect([root.type, root.activity, root.override, root.effects]).toEqual([null, null, null, []]);
  });

  it("gives the shroud its vapor on the daily use and the jump back", () => {
    const shroud = named(ItemEnrichers.ShroudOfKairious, "Shroud of Kairious");
    expect(shroud.activity).toMatchObject({ name: "Vapor Shroud", addItemConsume: true, data: { target: { template: { type: "radius", size: "15" } }, duration: { value: "2", units: "hour" } } });
    expect(names(shroud)).toEqual(["Jump Back in Time"]);
  });

  it("adds the pipe's inspiration only to The Lord of the Rings Roleplaying record", () => {
    const pipe = named(ItemEnrichers.Pipe, "Pipe", { parsingType: "tool", sourceId: 154 });
    expect(names(pipe)).toEqual(["Smoke for Inspiration"]);
    expect(pipe.additionalActivities[0]).toMatchObject({ build: { activationOverride: { type: "hour" } }, overrides: { data: { uses: { recovery: [{ period: "lr" }] } } } });
    expect(pipe.override).toEqual({ retainActivityUseSpent: true });
    expect(named(ItemEnrichers.Pipe, "Pipe", { parsingType: "tool", sourceId: 1 }).additionalActivities).toEqual([]);
  });

  it("leaves the pipe's smoking to The Art of Smoking on a character with the feat, but not on a munch", () => {
    const withFeat = (isMuncher: boolean) => {
      const data = { name: "Pipe", type: "tool", system: {} };
      return build(ItemEnrichers.Pipe, {
        name: "Pipe",
        is2014: true,
        data,
        ddbParser: {
          ...parser, data, parsingType: "tool", originalName: "Pipe", ddbName: "Pipe", isMuncher,
          ddbData: { character: { feats: [{ definition: { name: "The Art of Smoking" } }] } },
          ddbDefinition: { description: "", sources: [{ sourceId: 154, sourceType: 1 }] },
        },
      });
    };
    expect([withFeat(false).additionalActivities, withFeat(false).override]).toEqual([[], null]);
    expect(names(withFeat(true))).toEqual(["Smoke for Inspiration"]);
  });

  it("keeps the weapon parse for a Staff DDB sends as a weapon, and stubs the arcane focus", () => {
    const staff = (filterType: string) => {
      const data = { name: "Staff", type: "weapon", system: {} };
      return build(ItemEnrichers.Staff, {
        name: "Staff",
        is2014: true,
        data,
        ddbParser: { ...parser, data, parsingType: "weapon", originalName: "Staff", ddbName: "Staff", ddbDefinition: { description: "", filterType, sources: [] } },
      });
    };
    expect([staff("Weapon").documentStub, staff("Weapon").stopDefaultActivity, staff("Weapon").addAutoAdditionalActivities]).toEqual([null, false, true]);
    expect(staff("Other Gear").documentStub).toMatchObject({ documentType: "weapon", copySRD: { name: "Quarterstaff" } });
    expect(staff("Other Gear").stopDefaultActivity).toBe(true);
  });

  it("hides the necklace's parsed utility until attuned", () => {
    expect(named(ItemEnrichers.UmbrilOpalNecklace, "Umbril Opal Necklace").activity).toEqual({ data: { visibility: { requireMagic: true } } });
  });
});

describe("The Illrigger Revised item pass (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "weapon") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "consumable", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 155, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);

  it("reads the True Name tier from the record name, with or without DDB's comma", () => {
    expect(named(ItemEnrichers.TrueName, "True Name Longsword").tier).toBe(0);
    expect(named(ItemEnrichers.TrueName, "True Name Longsword, +2").tier).toBe(2);
    expect(named(ItemEnrichers.TrueName, "True Name Greatclub +3").tier).toBe(3);
  });

  it("gives every True Name the additional seal and the tiers their seal damage and reclaims", () => {
    const base = named(ItemEnrichers.TrueName, "True Name Longsword");
    expect(names(base)).toEqual(["Additional Seal"]);
    expect([base.effects, base.override]).toEqual([[], null]);
    // the unmunched family root changes nothing
    const root = named(ItemEnrichers.TrueName, "True Name");
    expect([root.additionalActivities, root.effects, root.override]).toEqual([[], [], null]);

    const rare = named(ItemEnrichers.TrueName, "True Name Longsword, +1");
    expect(names(rare)).toEqual(["Additional Seal"]);
    expect(rare.override).toBeNull();
    const [seal] = rare.effects;
    expect(seal.options).toMatchObject({ transfer: true });
    expect(seal.changes).toEqual([expect.objectContaining({ key: "damage", type: "dnd5e.bonus", value: "1d6" })]);
    // Baleful Interdict's Burn Seal activities and Unleash Hell, which deals the burned seals' damage
    expect(JSON.parse(seal.changes[0].conditions)).toEqual({
      o: "OR",
      v: [
        { k: "activity.name", o: "exact", v: "Burn Seal (Fire)" },
        { k: "activity.name", o: "exact", v: "Burn Seal (Necrotic)" },
        { k: "activity.name", o: "exact", v: "Unleash Hell" },
      ],
    });

    const veryRare = named(ItemEnrichers.TrueName, "True Name Longsword, +2");
    expect(names(veryRare)).toEqual(["Additional Seal", "Reclaim a Seal"]);
    expect(veryRare.effects[0].changes[0].value).toBe("2d6");
    // the seal goes back to the Baleful Interdict pool, by type and identifier so a compendium copy resolves it
    expect(veryRare.additionalActivities[1].overrides).toMatchObject({
      addActivityConsume: true,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:baleful-interdict", value: "-1" }],
      data: { uses: { max: "1", recovery: [{ period: "dusk" }] }, visibility: { identifier: "illrigger", level: { min: 1 } } },
    });
    expect(veryRare.override).toEqual({ retainActivityUseSpent: true, replaceActivityUses: true });

    const legendary = named(ItemEnrichers.TrueName, "True Name Longsword, +3");
    expect(names(legendary)).toEqual(["Additional Seal", "Reclaim Two Seals"]);
    expect(legendary.effects[0].changes[0].value).toBe("3d6");
    expect(legendary.additionalActivities[1]).toMatchObject({
      init: { type: "heal" },
      overrides: {
        addActivityConsume: true,
        additionalConsumptionTargets: [{ type: "itemUses", target: "feat:baleful-interdict", value: "-2" }],
        data: {
          uses: { max: "1", recovery: [{ period: "dusk" }] },
          healing: { custom: { enabled: true, formula: "@classes.illrigger.levels" }, types: ["temphp"] },
          visibility: { identifier: "illrigger", level: { min: 1 } },
        },
      },
      build: { activationOverride: { type: "special" } },
    });
    expect(legendary.override).toEqual({ retainActivityUseSpent: true, replaceActivityUses: true });
  });

  it("keeps a True Name firearm's magazine and Reload with the seal properties added", () => {
    const name = "True Name Revolver, +2";
    const data = { name, type: "weapon", system: {} };
    const revolver = build(ItemEnrichers.TrueName.withFirearm(ItemEnrichers.Revolver as any) as any, {
      name,
      is2014: true,
      data,
      ddbParser: {
        ...parser,
        data,
        parsingType: "weapon",
        originalName: name,
        ddbName: name,
        // a DMG source stands in for the fallback flag the item enricher sets on a firearm record
        ddbDefinition: { description: "reload", properties: [{ name: "Reload", notes: "6 shots" }], sources: [{ sourceId: 146, sourceType: 1 }] },
      },
    });
    expect(revolver).toBeInstanceOf(ItemEnrichers.Revolver);
    expect(names(revolver)).toEqual(["Reload (Action)", "Reload (Bonus Action)", "Additional Seal", "Reclaim a Seal"]);
    // the mundane firearm's reloads stay usable unattuned, as its attack does
    expect(revolver.additionalActivities.slice(0, 2).map((activity: any) => activity.overrides.data.visibility.requireMagic)).toEqual([false, false]);
    expect(revolver.effects.map((effect: any) => effect.name)).toEqual(["True Name: Seal Damage"]);
    expect(revolver.override).toMatchObject({ retainUseSpent: true, uses: { max: "6" }, retainActivityUseSpent: true, replaceActivityUses: true });
  });

  it("coats a weapon with each Bloodsbane, keeping the spent oil for the hit's save", () => {
    const oil = (component: string) => named(ItemEnrichers.Bloodsbane, `Bloodsbane (${component})`, "potion");
    const nightshade = oil("Nightshade oil");
    expect(nightshade.type).toBe("utility");
    expect(nightshade.activity).toMatchObject({ name: "Coat a Weapon", activationType: "minute", activationValue: 1, noeffect: true, data: { range: { units: "touch" } } });
    expect(nightshade.override).toEqual({ spendOwnQuantity: true });
    expect(names(nightshade)).toEqual(["Coated Weapon Hit"]);
    expect(nightshade.additionalActivities[0]).toMatchObject({
      init: { type: "save" },
      overrides: { noeffect: false, data: { save: { ability: ["con"], dc: { formula: "15" } } } },
      build: { activationOverride: { type: "special" }, targetOverride: { affects: { type: "creature", count: "1" } } },
    });
    const effect = (component: string) => {
      const [hint] = oil(component).effects;
      return [hint.activityMatch, hint.statuses, hint.options.durationSeconds];
    };
    expect(effect("Nightshade oil")).toEqual(["Coated Weapon Hit", ["paralyzed"], 60]);
    expect(effect("Rose oil")).toEqual(["Coated Weapon Hit", ["charmed"], 3600]);
    expect(effect("Mentha arvensis oil")).toEqual(["Coated Weapon Hit", [], 600]);
    expect(effect("Bloodhound fur")).toEqual(["Coated Weapon Hit", [], 86400]);

    // the unmixed oil coats but has no effect yet
    const unmixed = oil("Unmixed");
    expect(unmixed.activity).toMatchObject({ name: "Coat a Weapon" });
    // with nothing to follow up, it is used up as parsed
    expect([unmixed.additionalActivities, unmixed.effects, unmixed.override]).toEqual([[], [], null]);

    // the unmunched family root changes nothing
    const root = named(ItemEnrichers.Bloodsbane, "Bloodsbane", "potion");
    expect([root.type, root.activity, root.override, root.effects, root.additionalActivities]).toEqual([null, null, null, [], []]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, A and B (2026-12-03)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, parsingType?: string) => {
      const { uses } = named(Enricher, name, parsingType).override;
      return [uses.max, uses.recovery];
    };
    expect(pool(ItemEnrichers.AbjurersBangle, "Abjurer's Bangle (Rare)")).toEqual(["75", []]);
    expect(pool(ItemEnrichers.AbjurersBangle, "Abjurer's Bangle (Very Rare)")).toEqual(["120", []]);
    expect(pool(ItemEnrichers.BandolierOfTheElements, "Bandolier of the Elements")).toEqual(["6", [{ period: "dawn", type: "formula", formula: "1d6" }]]);
    expect(pool(ItemEnrichers.BaneShield, "Bane Shield")).toEqual(["3", [{ period: "dawn", type: "formula", formula: "1d3" }]]);
    expect(pool(ItemEnrichers.BloodmireRodOfTheWitchDoctor, "Bloodmire Rod of the Witch Doctor")).toEqual(["6", [{ period: "dusk", type: "formula", formula: "1d4 + 2" }]]);
    expect(pool(ItemEnrichers.WeaponOfVerdict, "Whip of Verdict", "weapon")).toEqual(["3", [{ period: "dawn", type: "formula", formula: "1d3" }]]);
    expect(pool(ItemEnrichers.BowOfTheCobra, "Longbow of the Cobra", "weapon")).toEqual(["4", [{ period: "dawn", type: "formula", formula: "1d4" }]]);
    expect(pool(ItemEnrichers.BowOfTheSpelldrinker, "Longbow of the Spelldrinker", "weapon")).toEqual(["1", [{ period: "sr", type: "recoverAll" }]]);
    expect(pool(ItemEnrichers.BeltOfTheHellHound, "Belt of the Hell Hound")).toEqual(["1", [{ period: "dawn", type: "recoverAll" }]]);
    // the bangle's root names no ward
    expect(named(ItemEnrichers.AbjurersBangle, "Abjurer's Bangle").override).toBeNull();
    // the parsed primary spends the pool, which a character import does not link
    for (const [Enricher, name] of [
      [ItemEnrichers.BaneShield, "Bane Shield"],
      [ItemEnrichers.BellOfAlarm, "Bell of Alarm"],
      [ItemEnrichers.BloodhoundAmulet, "Bloodhound Amulet"],
      [ItemEnrichers.BeltOfTheHellHound, "Belt of the Hell Hound"],
      [ItemEnrichers.BuletteBulwark, "Bulette Bulwark"],
      [ItemEnrichers.BrambleBuckler, "Bramble Buckler"],
    ] as [TEnricher, string][]) {
      expect(named(Enricher, name).activity.addItemConsume).toBe(true);
    }
  });

  it("scales the bangle's ward with the damage it takes", () => {
    const [ward] = named(ItemEnrichers.AbjurersBangle, "Abjurer's Bangle (Uncommon)").additionalActivities;
    expect(ward).toMatchObject({
      init: { name: "Ward Takes the Damage" },
      overrides: { addItemConsume: true, itemConsumeValue: "1", addScalingMode: "amount", addScalingFormula: "1", addConsumptionScalingMax: "30" },
      build: { activationOverride: { type: "reaction" } },
    });
  });

  it("gives the beads' daily use back to the user's own class pool", () => {
    const beads = named(ItemEnrichers.BeadsOfMeditation, "Beads of Meditation");
    // ending the charm or fear is at will
    expect(beads.activity).toMatchObject({ noConsumeTargets: true });
    const restores = beads.additionalActivities.map((activity: any) => [
      activity.overrides.data.visibility.identifier,
      // dnd5e ignores the identifier without a level bound; each pool starts at its feature's level
      activity.overrides.data.visibility.level.min,
      activity.overrides.additionalConsumptionTargets.map((target: any) => [target.target, target.value]),
      activity.overrides.addItemConsume,
    ]);
    expect(restores).toEqual([
      ["monk", 2, [["feat:monks-focus", "-(1d4 + 1)"]], true],
      ["cleric", 2, [["feat:channel-divinity-cleric", "-1"]], true],
      ["paladin", 3, [["feat:channel-divinity-paladin", "-1"]], true],
    ]);
  });

  it("makes the bandolier's dagger and the beard cannon's bead ranged attacks on the pool", () => {
    const dagger = named(ItemEnrichers.BandolierOfTheElements, "Bandolier of the Elements");
    expect(dagger.type).toBe("attack");
    expect(dagger.activity).toMatchObject({
      activationType: "bonus",
      addItemConsume: true,
      // a flat bonus: the item is not a weapon, so no ability or proficiency would apply on its own
      data: {
        attack: { ability: "", bonus: "@abilities.dex.mod + @prof", flat: true, type: { value: "ranged" } },
        range: { value: "20", units: "ft", special: "Long range 60 feet" },
        visibility: { requireMagic: true },
      },
    });
    expect(dagger.activity.data.damage.parts.map((part: any) => [part.number, part.denomination, part.types])).toEqual([
      [1, 4, ["piercing"]],
      [1, 6, ["acid", "cold", "fire", "lightning", "poison", "thunder"]],
    ]);
    const bead = named(ItemEnrichers.BeardCannon, "Beard Cannon");
    expect(bead.type).toBe("attack");
    expect(bead.activity.data.damage.parts.map((part: any) => [part.number, part.denomination, part.types])).toEqual([[2, 6, ["bludgeoning"]]]);
    expect(bead.activity.data.range).toMatchObject({ value: "15", units: "ft", special: "Long range 30 feet" });
    expect(bead.activity.data.attack).toMatchObject({ bonus: "@abilities.dex.mod + @prof", flat: true });
    // a missed dagger returns to its sheath
    expect(dagger.additionalActivities[0]).toMatchObject({
      init: { name: "Dagger Returns" },
      overrides: { noConsumeTargets: false, additionalConsumptionTargets: [{ type: "itemUses", value: "-1" }] },
    });
  });

  it("curses the attacker of the bane shield for one roll until the end of its next turn", () => {
    const [ac5e, curse] = named(ItemEnrichers.BaneShield, "Bane Shield").effects;
    // AC5e deletes the effect after the first penalised roll of either kind
    expect(ac5e).toMatchObject({ activityMatch: "Curse", ac5eOnly: true, options: { transfer: false, expiry: "targetEnd" } });
    expect(ac5e.ac5eChanges.map((change: any) => [change.key, change.value])).toEqual([
      ["flags.automated-conditions-5e.attack.bonus", "bonus=-1d4; usesCount=1"],
      ["flags.automated-conditions-5e.check.bonus", "bonus=-1d4; usesCount=1"],
    ]);
    expect(curse).toMatchObject({ activityMatch: "Curse", ac5eNever: true, options: { transfer: false, expiry: "targetEnd" } });
    expect(curse.changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.rolls.attack.mwak.bonus", "-1d4"],
      ["system.rolls.attack.rwak.bonus", "-1d4"],
      ["system.rolls.attack.msak.bonus", "-1d4"],
      ["system.rolls.attack.rsak.bonus", "-1d4"],
      ["system.rolls.ability.check.bonus", "-1d4"],
    ]);
  });

  it("rolls the hell hound's howl as 6d6 fire, half on a save, apart from the 1d6 for an Advantage hit", () => {
    const belt = named(ItemEnrichers.BeltOfTheHellHound, "Belt of the Hell Hound");
    expect(belt.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 6, denomination: 6, types: ["fire"] }] });
    expect(belt.activity.data.target.template).toMatchObject({ type: "cone", size: "15" });
    expect(belt.additionalActivities[0]).toMatchObject({ init: { name: "Hellfire", type: "damage" }, build: { damageParts: [{ number: 1, denomination: 6, types: ["fire"] }] } });
  });

  it("moves the blackthorn spear's Stealth and speed into the spirit", () => {
    const spear = named(ItemEnrichers.BlackthornSpearOfTheMoonlessHunter, "Blackthorn Spear of the Moonless Hunter", "weapon");
    expect(names(spear)).toEqual(["Assume the Spirit", "Recall the Spear"]);
    const [spirit] = spear.effects;
    expect(spirit.activityMatch).toBe("Assume the Spirit");
    expect(spirit.options.durationSeconds).toBe(28800);
    expect(spirit.changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.skills.ste.roll.mode", "1"],
      ["system.attributes.senses.ranges.darkvision", "60"],
      ["system.attributes.movement.speeds.walk", "10"],
    ]);
    const name = "Blackthorn Spear of the Moonless Hunter";
    const data: any = {
      name,
      effects: [{ name, system: { changes: [
        { key: "system.skills.ste.roll.mode", value: "1" },
        { key: "system.attributes.movement.speeds.walk", value: "10" },
      ] } }],
    };
    spear.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes).toEqual([]);
  });

  it("builds the verdict weapons' Condemn on a charge at the weapon's reach and Commend as a touch heal", () => {
    const range = (name: string, definition: Record<string, any>) =>
      named(ItemEnrichers.WeaponOfVerdict, name, "weapon", definition).additionalActivities[0].build.rangeOverride.value;
    // DDB lists reach weapons at 5 feet; a thrown weapon's rider reaches its long range
    expect(range("Whip of Verdict", { range: 5, properties: [{ name: "Finesse" }, { name: "Reach" }] })).toBe("10");
    expect(range("Dagger of Verdict", { range: 20, longRange: 60, properties: [{ name: "Thrown" }] })).toBe("60");
    expect(range("Mace of Verdict", { range: 5, longRange: 5, properties: [] })).toBe("5");
    const whip = named(ItemEnrichers.WeaponOfVerdict, "Whip of Verdict", "weapon");
    expect(names(whip)).toEqual(["Condemn", "Commend"]);
    const [condemn, commend] = whip.additionalActivities;
    expect(condemn).toMatchObject({ overrides: { addItemConsume: true, itemConsumeValue: "1" }, build: { damageParts: [{ number: 1, denomination: 8, types: ["fire"] }] } });
    expect(commend).toMatchObject({
      init: { type: "heal" },
      overrides: { addItemConsume: true, data: { healing: { number: 1, denomination: 8, bonus: "2" } } },
      build: { rangeOverride: { units: "touch" } },
    });
  });

  it("makes the cobra's acid a choice and lets the twilight valkyrie channel at -5", () => {
    const cobra = named(ItemEnrichers.BowOfTheCobra, "Longbow of the Cobra", "weapon");
    // DDB adds the 1d4 acid to every hit
    expect(cobra.activity).toMatchObject({ primaryOnly: true, data: { damage: { includeBase: true, parts: [] } } });
    expect(names(cobra)).toEqual(["Acid Coating"]);

    const valkyrie = named(ItemEnrichers.BowOfTheTwilightValkyrie, "Longbow of the Twilight Valkyrie", "weapon");
    expect(valkyrie.additionalActivities.map((activity: any) => [
      activity.init.name,
      activity.overrides.data.attack.bonus,
      activity.overrides.data.damage.includeBase,
      activity.overrides.data.damage.parts[0].types,
    ])).toEqual([
      ["Positive Energy Shot", "-5", true, ["radiant"]],
      ["Negative Energy Shot", "-5", true, ["necrotic"]],
    ]);
    expect(valkyrie.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: true });
    const [positive, negativeAC5e, negative] = valkyrie.effects;
    // the archer's own attack does not spend the Advantage
    expect([positive.activityMatch, positive.options.expiry, positive.ac5eChanges[0].key, positive.ac5eChanges[0].value]).toEqual([
      "Positive Energy Shot", "sourceStart", "flags.automated-conditions-5e.grants.attack.advantage", "usesCount=1; effectOriginTokenId !== tokenId",
    ]);
    expect([negativeAC5e.ac5eOnly, negativeAC5e.options.expiry, negativeAC5e.ac5eChanges[0].key, negativeAC5e.ac5eChanges[0].value]).toEqual([
      true, "sourceEnd", "flags.automated-conditions-5e.attack.disadvantage", "usesCount=1; 1",
    ]);
    expect([negative.ac5eNever, negative.activityMatch, negative.options.expiry, negative.changes[0].key]).toEqual([
      true, "Negative Energy Shot", "sourceEnd", "system.rolls.attack.mode",
    ]);
  });

  it("counters a spell from the spelldrinker bow at a life force cost", () => {
    const bow = named(ItemEnrichers.BowOfTheSpelldrinker, "Longbow of the Spelldrinker", "weapon");
    expect(names(bow)).toEqual(["Drink the Spell", "Life Force Cost"]);
    const [counter, cost] = bow.additionalActivities;
    expect(counter).toMatchObject({
      init: { type: "save" },
      overrides: { addItemConsume: true, data: { damage: { onSave: "half", parts: [{ custom: { enabled: true, formula: "30" }, types: ["force"] }] } } },
      build: { saveOverride: { ability: ["int", "wis", "cha"], dc: { formula: "16" } }, activationOverride: { type: "reaction" } },
    });
    expect(cost).toMatchObject({ init: { type: "damage" }, build: { targetOverride: { affects: { type: "self" } } } });
  });

  it("scales the bloodshard trident's offering with the shards it makes", () => {
    const trident = named(ItemEnrichers.BloodshardTrident, "Bloodshard Trident", "weapon");
    expect(names(trident)).toEqual(["Blood Offering", "Floating Shards"]);
    const [offering] = trident.additionalActivities;
    expect(offering.overrides.data.consumption.scaling).toEqual({ allowed: true, max: "3" });
    expect(offering.build.damageParts[0]).toMatchObject({ custom: { enabled: true, formula: "5" }, scaling: { mode: "whole", formula: "5" }, types: ["necrotic"] });
    const shards = trident.effects.filter((effect: any) => effect.type === "enchant");
    expect(shards.map((effect: any) => effect.changes[0].value)).toEqual(["1d4[piercing]", "2d4[piercing]", "3d4[piercing]"]);
  });

  it("puts the macuahuitl's necrotic on the mark rather than every hit", () => {
    const sword = named(ItemEnrichers.BrutalMacuahuitl, "Brutal Macuahuitl", "weapon");
    expect(sword.activity).toMatchObject({ primaryOnly: true, data: { damage: { parts: [] } } });
    const [mark] = sword.effects;
    expect([mark.activityMatch, mark.options.expiry, mark.changes[0].value]).toEqual(["Marked for Death", "sourceStart", "healing"]);
    const data: any = { system: { damage: { base: { types: ["slashing"] } } } };
    sword.override.func({ enricher: { data } });
    expect(data.system.damage.base.types).toEqual(["bludgeoning", "slashing"]);
  });

  it("enchants the unarmed strike in bestial form and a lycanthrope's claws or bite", () => {
    const amulet = named(ItemEnrichers.AmuletOfTheLycanthrope, "Amulet of the Lycanthrope");
    expect(amulet.type).toBe("enchant");
    expect(amulet.activity).toMatchObject({
      name: "Bestial Form",
      activationType: "bonus",
      addItemConsume: true,
      data: { duration: { value: "1", units: "minute" }, restrictions: { type: "weapon", allowMagical: true } },
    });
    const [lycanthrope] = amulet.additionalActivities;
    expect(lycanthrope).toMatchObject({
      init: { name: "Empower Claws or Bite", type: "enchant" },
      overrides: { noeffect: false, noConsumeTargets: true, data: { restrictions: { categories: ["natural"] } } },
    });
    const [claws, senses, empower] = amulet.effects;
    expect(claws).toMatchObject({ type: "enchant", activityMatch: "Bestial Form", options: { durationSeconds: 60 } });
    const change = (effect: any, key: string) => effect.changes.find((c: any) => c.key === key)?.value;
    // dnd5e appends @mod to a weapon's base damage only when the formula lacks it
    expect(change(claws, "system.damage.base.custom.formula")).toBe("1d8 + @mod");
    expect(change(claws, "system.damage.base.types")).toBe("slashing");
    expect(claws.data.flags.ddbimporter.effectRiders).toEqual([senses.data._id]);
    expect(senses.options.transfer).toBe(true);
    expect(senses.activityMatch).toBeUndefined();
    expect(empower.activityMatch).toBe("Empower Claws or Bite");
    expect(JSON.parse(change(empower, "activities[attack].damage.parts"))).toMatchObject({ number: 1, denomination: 8, types: ["necrotic"] });
    expect(change(empower, "activities[save].save.dc.bonus")).toBe("3");
    expect(change(empower, "system.properties")).toBe("mgc");
    expect(amulet.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk", type: "recoverAll" }] });
  });

  it("summons the bracers' giant octopus as a construct with +2 AC, and turns it back", () => {
    expect(findSRDItemSummon("Bracers of the Iron Octopus")).toMatchObject({ placement: "primary", profiles: [{ creature: "Giant Octopus" }] });
    const bracers = named(ItemEnrichers.BracersOfTheIronOctopus, "Bracers of the Iron Octopus");
    expect(bracers).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(bracers.type).toBe("summon");
    expect(bracers.activity).toMatchObject({
      name: "Become Giant Octopus",
      activationType: "action",
      profileKeys: [{ name: "SRDCreatureGiantOctopus2014", count: "1" }],
      summons: { match: { disposition: true }, bonuses: { ac: "2" } },
      data: { creatureTypes: ["construct"], range: { value: "10", units: "ft" }, duration: { units: "spec" } },
    });
    expect(bracers.additionalActivities.map((activity: any) => [activity.init.name, activity.build.activationOverride.type])).toEqual([["Return to Bracer Form", "bonus"]]);
    expect(bracers.effects.map((effect: any) => effect.options.transfer)).toEqual([true, true]);
  });

  it("rolls the arcanist gauntlets' d6 for free and spends charges only when they provide the slot", () => {
    const gauntlets = named(ItemEnrichers.ArcanistGauntlets, "Arcanist Gauntlets");
    expect(gauntlets.activity).toMatchObject({ noConsumeTargets: true, data: { roll: { formula: "1d6" } } });
    expect(gauntlets.additionalActivities[0]).toMatchObject({
      init: { name: "Provide the Slot" },
      overrides: { addItemConsume: true, itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "5" },
    });
    expect(gauntlets.override.uses).toMatchObject({ max: "5", recovery: [{ period: "dawn", type: "recoverAll" }] });
  });

  it("gives the astronomer's stars back per constellation read and loses them at dusk", () => {
    const boon = named(ItemEnrichers.AstronomersBoon, "Astronomer's Boon");
    expect(boon.stopDefaultActivity).toBe(true);
    // no stars until a constellation is read
    expect(boon.override.uses).toMatchObject({ max: "5", spent: 5, recovery: [{ period: "dusk", type: "loseAll" }] });
    const reads = boon.additionalActivities.slice(0, 3).map((activity: any) => [
      activity.init.name,
      activity.overrides.additionalConsumptionTargets[0].value,
    ]);
    expect(reads).toEqual([["Read The Drum", "-3"], ["Read The Knight", "-5"], ["Read The Seer", "-4"]]);
    expect(boon.additionalActivities.slice(3).map((activity: any) => [activity.init.name, activity.overrides.addItemConsume])).toEqual([
      ["The Drum", true], ["The Knight", true], ["The Seer", true],
    ]);
    const [ac5e, native] = boon.effects;
    expect([ac5e.ac5eOnly, ac5e.ac5eChanges.map((change: any) => change.key)]).toEqual([
      true, ["flags.automated-conditions-5e.check.bonus", "flags.automated-conditions-5e.save.bonus"],
    ]);
    expect(ac5e.ac5eChanges[0].value).toContain("usesCount=1");
    expect([native.ac5eNever, native.changes.map((change: any) => change.key)]).toEqual([
      true, ["system.rolls.ability.check.bonus", "system.rolls.ability.save.bonus"],
    ]);
  });

  it("spends a hit die for the soulflame lantern's recovery and keeps its single use spent", () => {
    const lantern = named(ItemEnrichers.BloodmireSoulflameLantern, "Bloodmire Soulflame Lantern");
    const [recovery] = lantern.additionalActivities;
    expect(recovery).toMatchObject({
      init: { name: "Soulflame Recovery", type: "heal" },
      overrides: {
        addActivityConsume: true,
        additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: "1" }],
        data: { uses: { max: "1", recovery: [] }, healing: { custom: { enabled: true, formula: "max(1, @consumed.hd + @abilities.con.mod)" } } },
      },
      build: { activationOverride: { type: "reaction" } },
    });
    expect(lantern.override).toEqual({ retainActivityUseSpent: true });
    // the curse's sacrifice
    expect(lantern.additionalActivities[1]).toMatchObject({
      init: { name: "Feed the Flame" },
      overrides: { additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "1" }] },
      build: { activationOverride: { type: "action" } },
    });
  });

  it("splits the bulette torpedo's eruption damage and Prone from the parsed save", () => {
    const torpedo = named(ItemEnrichers.BuletteTorpedo, "Bulette Torpedo", "weapon", { range: 30, longRange: 120, properties: [{ name: "Thrown" }] });
    const [eruption] = torpedo.additionalActivities;
    expect(eruption).toMatchObject({
      init: { name: "Eruption", type: "save" },
      build: {
        saveOverride: { ability: ["str", "dex"], dc: { formula: "16" } },
        damageParts: [{ number: 1, denomination: 6, types: ["bludgeoning"] }, { number: 1, denomination: 6, types: ["slashing"] }],
        rangeOverride: { value: "120" },
      },
      overrides: { data: { damage: { onSave: "full" } } },
    });
    expect(torpedo.effects[0]).toMatchObject({ activityMatch: "Eruption", statuses: ["prone"], options: { expiry: null } });
  });

  it("spends the arc of the alicorn's trampling charge on the attack, with a free Prone save", () => {
    const arc = named(ItemEnrichers.ArcOfTheAlicorn, "Arc of the Alicorn", "weapon");
    const trample = arc.additionalActivities.find((activity: any) => activity.init.name === "Trampling Arrow");
    expect(trample).toMatchObject({
      init: { type: "attack" },
      overrides: {
        addItemConsume: true,
        itemConsumeValue: "1",
        data: { damage: { includeBase: true, parts: [{ number: 3, denomination: 6, types: ["force"] }] }, visibility: { requireMagic: true } },
      },
    });
    const prone = arc.additionalActivities.find((activity: any) => activity.init.name === "Trampling Arrow: Prone");
    expect(prone).toMatchObject({ init: { type: "save" }, overrides: { noConsumeTargets: true, addItemConsume: false } });
    expect(arc.effects.find((effect: any) => effect.statuses?.includes("prone")).activityMatch).toBe("Trampling Arrow: Prone");
  });

  it("lets the hat's floating disk cast under either printing's name spend the charge", async () => {
    const hat = named(ItemEnrichers.BellhopTopper, "Bellhop Topper");
    hat.data.system.activities = {
      toss: { name: "Toss the Hat", type: "utility", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: { name: "Floating Disk", type: "cast", consumption: { targets: [] }, range: { value: "30", units: "ft" } },
    };
    await hat.cleanup();
    expect(hat.data.system.activities.toss.consumption.targets).toEqual([]);
    expect(hat.data.system.activities.cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
    expect(hat.data.system.activities.cast.range).toMatchObject({ value: "5", units: "ft", override: true });

    const eye = named(ItemEnrichers.AppraisersEye, "Appraiser's Eye");
    // a DDB item spell can arrive without a charge cost
    eye.data.system.activities = { cast: { name: "Identify", type: "cast", activation: { type: "minute", value: 1 }, consumption: { targets: [] } } };
    await eye.cleanup();
    expect(eye.data.system.activities.cast.activation).toMatchObject({ type: "action", value: 1, override: true });
    expect(eye.data.system.activities.cast.consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);

    const key = named(ItemEnrichers.ArchivistsKey, "Archivist's Key");
    key.data.system.activities = { cast: { name: "Magnificent Mansion", type: "cast", activation: { type: "minute", value: 1 }, consumption: { targets: [] } } };
    await key.cleanup();
    expect(key.data.system.activities.cast.activation).toMatchObject({ type: "action", value: 1, override: true });
  });

  it("makes arista's unseen servant at will for a wizard and drops the see invisibility cast", async () => {
    const wand = named(ItemEnrichers.AristaWandOfTheSpire, "Arista, Wand of the Spire");
    const daily = () => ({ uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] } });
    wand.data.system.activities = {
      servant: { name: "Unseen Servant", type: "cast", ...daily() },
      sight: { name: "See Invisibility", type: "cast", ...daily() },
      sanctuary: { name: "Sanctuary", type: "cast", ...daily() },
    };
    await wand.cleanup();
    expect(Object.keys(wand.data.system.activities)).toEqual(["servant", "sanctuary"]);
    expect(wand.data.system.activities.servant).toMatchObject({
      uses: { max: "", recovery: [] },
      consumption: { targets: [] },
      visibility: { identifier: "wizard", level: { min: 5, max: null } },
    });
    expect(wand.data.system.activities.sanctuary.uses.max).toBe("1");
    expect(wand.override.retainActivityUseSpent).toBe(true);
  });

  it("adds arista's 4-charge fog cloud beside the daily one and gates the wizard casts by level", async () => {
    const wand = named(ItemEnrichers.AristaWandOfTheSpire, "Arista, Wand of the Spire");
    const daily = { uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, consumption: { targets: [{ type: "activityUses", value: "1" }] }, activation: { type: "action", value: 1 } };
    wand.data.system.activities = {
      fog: { _id: "fog", name: "Fog Cloud (Arista, Wand of the Spire)", type: "cast", ...daily },
      banish: { _id: "banish", name: "Banishment (Arista, Wand of the Spire)", type: "cast", consumption: { targets: [{ type: "itemUses", value: "3" }] } },
      teleport: { _id: "teleport", name: "Teleport (Arista, Wand of the Spire)", type: "cast", consumption: { targets: [{ type: "itemUses", value: "5" }] } },
    };
    await wand.cleanup();
    const activities = Object.values(wand.data.system.activities) as any[];
    const sphere = activities.find((activity) => activity.name === "Fog Cloud (1-Mile Sphere)");
    expect(sphere).toMatchObject({
      type: "cast",
      uses: { max: "", recovery: [] },
      consumption: { targets: [{ type: "itemUses", value: "4" }] },
      activation: { type: "action", condition: expect.stringMatching(/1-mile-radius sphere/), override: true },
      visibility: { identifier: "wizard", level: { min: 13 } },
      target: { override: true, template: { type: "sphere", size: "5280", units: "ft" } },
    });
    expect(wand.data.system.activities.fog.target).toBeUndefined();
    expect(sphere._id).toHaveLength(16);
    expect(wand.data.system.activities[sphere._id]).toBe(sphere);
    expect(wand.data.system.activities.fog.uses.max).toBe("1");
    expect(wand.data.system.activities.fog.visibility).toBeUndefined();
    expect(wand.data.system.activities.banish.visibility).toMatchObject({ identifier: "wizard", level: { min: 9 } });
    expect(wand.data.system.activities.teleport.visibility).toMatchObject({ identifier: "wizard", level: { min: 13 } });
    // the SRD spellings are gated too
    const srd = named(ItemEnrichers.AristaWandOfTheSpire, "Arista, Wand of the Spire");
    srd.data.system.activities = {
      aura: { _id: "aura", name: "Arcanist's Magic Aura (Arista, Wand of the Spire)", type: "cast" },
      sanctum: { _id: "sanctum", name: "Private Sanctum (Arista, Wand of the Spire)", type: "cast" },
    };
    await srd.cleanup();
    expect(srd.data.system.activities.aura.visibility).toMatchObject({ identifier: "wizard", level: { min: 13 } });
    expect(srd.data.system.activities.sanctum.visibility).toMatchObject({ identifier: "wizard", level: { min: 13 } });
    // a second cleanup does not add another
    await wand.cleanup();
    expect(Object.values(wand.data.system.activities).filter((activity: any) => activity.name === "Fog Cloud (1-Mile Sphere)")).toHaveLength(1);
  });

  it("gives arista's magic missile one cast per spell level, by character level", async () => {
    const cleaned = async () => {
      const wand = named(ItemEnrichers.AristaWandOfTheSpire, "Arista, Wand of the Spire");
      wand.data.system.activities = {
        missile: { _id: "missile", name: "Magic Missile (Arista, Wand of the Spire)", type: "cast", spell: { level: null }, consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      };
      await wand.cleanup();
      await wand.cleanup();
      return Object.values(wand.data.system.activities) as any[];
    };
    const activities = await cleaned();
    expect(activities.map((activity) => [activity.name, activity.spell.level, activity.visibility.level])).toEqual([
      ["Magic Missile (Arista, Wand of the Spire)", null, { min: null, max: 8 }],
      ["Magic Missile (2nd Level)", 2, { min: 9, max: 12 }],
      ["Magic Missile (3rd Level)", 3, { min: 13, max: null }],
    ]);
    expect(activities.every((activity) => activity.visibility.identifier === undefined)).toBe(true);
    // the copies keep their ids on a re-import
    expect((await cleaned()).map((activity) => activity._id)).toEqual(activities.map((activity) => activity._id));
  });

  it("gives the wayfarer's plane shift one item use without recovery, over a minute", async () => {
    const badge = named(ItemEnrichers.BadgeOfTheWayfarer, "Badge of the Wayfarer");
    // without a plane shift cast, the recital spends the use
    expect(badge.activity).toMatchObject({ name: "Recite the Command Phrase", activationType: "minute", addItemConsume: true });
    expect(badge.override).toMatchObject({ retainUseSpent: true, uses: { max: "1", recovery: [] } });
    badge.data.system.activities = {
      recite: { name: "Recite the Command Phrase", type: "utility", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      cast: { name: "Plane Shift", type: "cast", consumption: { targets: [] } },
    };
    await badge.cleanup();
    expect(badge.data.system.activities.recite.consumption.targets).toEqual([]);
    expect(badge.data.system.activities.cast).toMatchObject({
      consumption: { targets: [{ type: "itemUses", value: "1" }] },
      activation: { type: "minute", value: 1, override: true },
    });
  });

  it("gives aurora dust a pinch per use and the eldritch archer's bow its d10 force", () => {
    const dust = named(ItemEnrichers.AuroraDust, "Aurora Dust", "consumable");
    expect(dust.activity).toMatchObject({ name: "Sprinkle a Pinch", addItemConsume: true });
    expect(dust.override.uses).toMatchObject({ max: "10" });

    const bow = named(ItemEnrichers.BowOfTheEldritchArcher, "Bow of the Eldritch Archer", "weapon");
    expect(bow.additionalActivities[0]).toMatchObject({
      init: { name: "Piercing Projectile", type: "save" },
      build: { saveOverride: { ability: ["dex"], dc: { formula: "15" } }, damageParts: [{ number: 1, denomination: 10, types: ["force"] }] },
    });
    const data: any = { system: { damage: { base: { number: 1, denomination: 6, types: ["force"] } } } };
    bow.override.func({ enricher: { data } });
    expect(data.system.damage.base.denomination).toBe(10);
  });

  it("gates ao hai's wrath AC on wearing no armor where dnd5e can tell", () => {
    const ac = () => {
      const effect = named(ItemEnrichers.AoHaisFang, "Ao Hai's Fang", "weapon").effects
        .find((candidate: any) => candidate.changes.some((change: any) => change.key === "system.attributes.ac.bonus"));
      return { name: effect.name, ...effect.changes.find((change: any) => change.key === "system.attributes.ac.bonus") };
    };
    const original = (globalThis as any).game.system;
    const spy = vi.spyOn(foundry.utils, "isNewerVersion").mockImplementation((next, current) =>
      String(next).localeCompare(String(current), undefined, { numeric: true }) > 0);
    try {
      // ungated, the scales are their own effect for the player to apply when unarmored
      (globalThis as any).game.system = { ...(original ?? {}), version: "6.0.6" };
      expect(ac().name).toBe("Dragon King's Wrath: Scales");
      expect(ac().conditions).toBeUndefined();
      (globalThis as any).game.system = { ...(original ?? {}), version: "6.1.0" };
      expect(ac().name).toBe("Dragon King's Wrath");
      expect(ac().conditions).toContain("equippedArmor");
    } finally {
      (globalThis as any).game.system = original;
      spy.mockRestore();
    }
  });

  it("frees a description activity once the item's cast spends the use, and reaches a weapon's long range", () => {
    const data: any = { system: { activities: {
      a: { name: "Twist the Key", type: "utility", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
    } } };
    // no cast for the spell: the description activity keeps the spend
    freeActivityWhenCast(data, "Twist the Key", "Magnificent Mansion");
    expect(data.system.activities.a.consumption.targets).toHaveLength(1);
    data.system.activities.b = { name: "Mordenkainen's Magnificent Mansion", type: "cast", consumption: { targets: [{ type: "itemUses", value: "1" }] } };
    freeActivityWhenCast(data, "Twist the Key", "Mordenkainen's Magnificent Mansion");
    expect(data.system.activities.a.consumption.targets).toEqual([]);
    expect(data.system.activities.b.consumption.targets).toHaveLength(1);

    expect(weaponRange({ ddbParser: { ddbDefinition: { range: 20, longRange: 60 } } } as any)).toEqual({ value: "60", units: "ft" });
    expect(weaponRange({ ddbParser: { ddbDefinition: { range: 5, properties: [{ name: "Reach" }] } } } as any)).toEqual({ value: "10", units: "ft" });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, C (2026-12-05)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, parsingType?: string) => {
      const { uses } = named(Enricher, name, parsingType).override;
      return [uses.max, uses.recovery];
    };
    const dawn = [{ period: "dawn", type: "recoverAll" }];
    expect(pool(ItemEnrichers.CamillasQuicksilverMirror, "Camilla's Quicksilver Mirror")).toEqual(["3", dawn]);
    expect(pool(ItemEnrichers.CampersCrutch, "Camper's Crutch", "weapon")).toEqual(["1", [{ period: "dusk", type: "recoverAll" }]]);
    expect(pool(ItemEnrichers.CandleflameWeapon, "Candleflame Longbow", "weapon")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.CanisterOfVreyvalsSoothingTea, "Canister of Vreyval's Soothing Tea")).toEqual(["10", []]);
    expect(pool(ItemEnrichers.CaptainsPride, "Captain's Pride (Leather)")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.CarrionShroud, "Carrion Shroud")).toEqual(["1", [{ period: "dusk", type: "recoverAll" }]]);
    expect(pool(ItemEnrichers.ChimericCollar, "Chimeric Collar")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.ChronomancersEyepiece, "Chronomancer's Eyepiece")).toEqual(["5", [{ period: "dawn", type: "formula", formula: "1d4 + 1" }]]);
    expect(pool(ItemEnrichers.ClaymoreOfTheGreatBadger, "Claymore of the Great Badger", "weapon")).toEqual(["3", dawn]);
    expect(pool(ItemEnrichers.ClubOfDancing, "Club of Dancing", "weapon")).toEqual(["3", [{ period: "dusk", type: "formula", formula: "1d3" }]]);
    expect(pool(ItemEnrichers.ClubOfTheForestDrake, "Club of the Forest Drake", "weapon")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.CometBallista, "Comet Ballista", "weapon")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.ConspiratorsCoat, "Conspirator's Coat")).toEqual(["5", [{ period: "dusk", type: "formula", formula: "1d4 + 1" }]]);
    expect(pool(ItemEnrichers.CourtesansFanblade, "Courtesan's Fanblade", "weapon")).toEqual(["3", [{ period: "dawn", type: "formula", formula: "1d3" }]]);
    expect(pool(ItemEnrichers.CrownOfStorms, "Crown of Storms")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.CubeOfTeleportation, "Cube of Teleportation")).toEqual(["3", [{ period: "dawn", type: "formula", formula: "1d3" }]]);
    // a found band holds no potions
    expect(named(ItemEnrichers.ContingencyBand, "Contingency Band").override.uses).toMatchObject({ max: "3", spent: 3, recovery: [] });
  });

  it("lights the candleflame weapons for 2 fire on ranged hits and keeps the conflagration on the daily use", () => {
    const bow = named(ItemEnrichers.CandleflameWeapon, "Candleflame Shortbow", "weapon", { range: 80, longRange: 320 });
    expect(names(bow)).toEqual(["Light the Candle", "Conflagration"]);
    const [light, burst] = bow.additionalActivities;
    expect(light).toMatchObject({ init: { type: "enchant" }, overrides: { data: { enchant: { self: true } } } });
    expect(burst).toMatchObject({ overrides: { addItemConsume: true, itemConsumeValue: "1" }, build: { rangeOverride: { value: "320" } } });
    const [lit, rider] = bow.effects;
    // the root is DDB's ammunition, which a weapon restriction would refuse to enchant
    const root = named(ItemEnrichers.CandleflameWeapon, "Candleflame Bow", "wondrous");
    expect(root.additionalActivities[0].overrides.data.restrictions.type).toBe("");
    expect(light.overrides.data.restrictions.type).toBe("weapon");
    // the root's consumable stub has no attunement field to hide its magic behind
    const rootData: any = { type: "consumable", system: {} };
    root.override.func({ enricher: { data: rootData } });
    expect(rootData.system.attunement).toBe("required");
    const bowData: any = { type: "weapon", system: { attunement: "" } };
    bow.override.func({ enricher: { data: bowData } });
    expect(bowData.system.attunement).toBe("");
    const bonus = lit.changes.find((change: any) => change.key === "damage");
    expect(bonus.value).toBe("2[fire]");
    expect(JSON.parse(bonus.conditions)).toContainEqual({ k: "roll.attack.type", o: "exact", v: "ranged" });
    expect(lit.data.flags.ddbimporter.effectRiders).toEqual([rider.data._id]);
  });

  it("moves always-on modifiers DDB grants into the form or aspect they belong to", () => {
    const strip = (enricher: any, name: string, changes: { key: string; value: string }[]) => {
      const data: any = { name, effects: [{ name, system: { changes } }] };
      enricher.override.func({ enricher: { data } });
      return data.effects[0].system.changes.map((change: any) => change.key);
    };
    const pride = named(ItemEnrichers.CaptainsPride, "Captain's Pride (Leather)");
    expect(strip(pride, "Captain's Pride (Leather)", [
      { key: "system.traits.dr.value", value: "acid" },
      { key: "system.traits.dr.bypasses", value: "mgc" },
      { key: "system.attributes.movement.speeds.walk", value: "10" },
    ])).toEqual([]);
    const form = effect(pride, "Captain's Pride: Watery Form");
    expect(form.activityMatch).toBe("Watery Form");
    expect(form.changes.map((change: any) => change.value)).toEqual(["10", "bludgeoning", "piercing", "slashing", "mgc", "acid"]);
    expect(pride.activity.data.duration).toMatchObject({ value: "1", units: "minute", concentration: true });

    const shroud = named(ItemEnrichers.CarrionShroud, "Carrion Shroud");
    expect(strip(shroud, "Carrion Shroud", [
      { key: "system.traits.dr.value", value: "poison" },
      { key: "system.attributes.movement.speeds.fly", value: "60" },
    ])).toEqual(["system.traits.dr.value"]);
    expect(effect(shroud, "Carrion Shroud: Vulture Wings").changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "60" });

    const crown = named(ItemEnrichers.CrownOfStorms, "Crown of Storms");
    expect(strip(crown, "Crown of Storms", [
      { key: "system.traits.dr.value", value: "lightning" },
      { key: "system.attributes.movement.speeds.fly", value: "30" },
    ])).toEqual(["system.traits.dr.value"]);
    expect(effect(crown, "Crown of Storms: Stormbringer").changes.map((change: any) => change.key)).toEqual([
      "system.attributes.movement.speeds.fly", "system.attributes.movement.hover",
    ]);
  });

  it("casts the crown's thunderwave at 2nd level, and the first of each aspect at 4th, spending no charge", () => {
    const crown = named(ItemEnrichers.CrownOfStorms, "Crown of Storms");
    expect(names(crown)).toEqual(["Lightning Bolt", "Retaliating Bolt", "Thunderwave", "Thunderwave: First Cast"]);
    const [, , second, first] = crown.additionalActivities;
    expect([second.build.spellOverride.level, first.build.spellOverride.level]).toEqual([2, 4]);
    expect([second.overrides.addItemConsume, first.overrides.addItemConsume]).toEqual([false, false]);
    // the aspect comes once a dawn, so its 4th-level first cast does too
    expect(first.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(first.overrides.addSpellUuid).toBe("Thunderwave");
    expect(first.init.id).not.toBe(second.init.id);
  });

  it("makes the crown's aspect a self-enchantment whose riders are its flight, bolts and casts", () => {
    const crown = named(ItemEnrichers.CrownOfStorms, "Crown of Storms");
    expect(crown.activity).toMatchObject({ addItemConsume: true, data: { enchant: { self: true } } });
    const flight = effect(crown, "Crown of Storms: Stormbringer");
    expect(flight.options.transfer).toBe(true);
    const aspect = crown.effects.find((hint: any) => hint.type === "enchant");
    expect(aspect.data.flags.ddbimporter).toEqual({
      activityRiders: crown.additionalActivities.map((activity: any) => activity.init.id),
      effectRiders: [flight.data._id],
    });
    expect(new Set(aspect.data.flags.ddbimporter.activityRiders).size).toBe(4);
  });

  it("gives the quicksilver mirror its own stored reflection, and no time limit on the unattuned gaze", async () => {
    const mirror = named(ItemEnrichers.CamillasQuicksilverMirror, "Camilla's Quicksilver Mirror");
    expect(names(mirror)).toEqual(["Store Reflection", "Unattuned Gaze", "Take On a Stored Reflection"]);
    const gaze = mirror.effects.find((hint: any) => hint.activityMatch === "Unattuned Gaze");
    expect(gaze.options).toMatchObject({ durationSeconds: null, expiry: null });
    // the gaze is the unattuned holder's
    expect(mirror.additionalActivities[1].overrides.data.visibility.requireMagic).toBe(false);
    expect(mirror.effects.find((hint: any) => hint.activityMatch === "Frighten").options.durationSeconds).toBe(60);
    const casts = await parsedCasts(ItemEnrichers.CamillasQuicksilverMirror, ["Alter Self"], { ddbParser: { raw: { itemSpells: [] }, ddbDefinition: {} } });
    // the alter self spell's other options and hour would apply, so the cast is dropped
    expect(casts["Alter Self"]).toBeUndefined();
  });

  it("lets the forest drake's vines be escaped with either ability, and heals the caduceus pulse by its damage", () => {
    const club = named(ItemEnrichers.ClubOfTheForestDrake, "Club of the Forest Drake", "weapon");
    const escapes = club.additionalActivities.filter((activity: any) => activity.init.name.startsWith("Escape the Vines"));
    expect(escapes).toHaveLength(2);
    expect(new Set(escapes.map((activity: any) => activity.init.id)).size).toBe(2);
    const flail = named(ItemEnrichers.CaduceusFlail, "Caduceus Flail", "weapon");
    const heal = flail.additionalActivities.find((activity: any) => activity.init.name === "Healing Pulse");
    expect(heal.overrides.data.healing.custom).toMatchObject({ enabled: true, formula: "0" });
    expect(heal.overrides.noTemplate).toBe(false);
  });

  it("summons the conspirator's coat's three ravens for a charge", () => {
    expect(findSRDItemSummon("Conspirator's Coat")).toMatchObject({ placement: "primary", charges: 1, profiles: [{ creature: "Raven", count: "3" }] });
    const coat = named(ItemEnrichers.ConspiratorsCoat, "Conspirator's Coat");
    expect(coat).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(coat.activity).toMatchObject({
      name: "Scatter into Ravens",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeValue: "1",
      profileKeys: [{ name: "SRDCreatureRaven2014", count: "3" }],
      data: { duration: { units: "spec" } },
    });
  });

  it("gives each contingency band potion grade its own reaction heal and refunds a use when one is absorbed", () => {
    const band = named(ItemEnrichers.ContingencyBand, "Contingency Band");
    expect(band.activity.additionalConsumptionTargets).toEqual([{ type: "itemUses", target: "", value: "-1", scaling: { mode: "", formula: "" } }]);
    const heals = band.additionalActivities;
    expect(heals.map((heal: any) => heal.overrides.data.healing.bonus)).toEqual(["2", "4", "8", "20"]);
    expect(new Set(heals.map((heal: any) => heal.init.id)).size).toBe(4);
    expect(heals.every((heal: any) => heal.build.activationOverride.type === "reaction")).toBe(true);
  });

  it("scales the fanblade's charm person by the charges spent and keeps dancing lights free", async () => {
    const fan = await parsedCasts(ItemEnrichers.CourtesansFanblade, ["Charm Person"], { name: "Courtesan's Fanblade" });
    expect(fan["Charm Person"].consumption).toMatchObject({
      targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount", formula: "1" } }],
      scaling: { allowed: true, max: "3" },
    });
    expect(fan["Charm Person"].spell).toMatchObject({ level: 1, challenge: { save: "13", override: true } });
    const club = await parsedCasts(ItemEnrichers.ClubOfDancing, ["Dancing Lights"], { name: "Club of Dancing" });
    expect(club["Dancing Lights"].consumption.targets).toEqual([]);
    const crown = await parsedCasts(ItemEnrichers.CrownOfTheMindmasterMatriarch, ["Rary's Telepathic Bond", "Dominate Person"], { name: "Crown of the Mindmaster Matriarch" });
    expect(crown["Rary's Telepathic Bond"].consumption.targets).toEqual([]);
    expect(crown["Dominate Person"].uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const cube = await parsedCasts(ItemEnrichers.CubeOfTeleportation, ["Teleportation Circle"], { name: "Cube of Teleportation" });
    expect(cube["Teleportation Circle"].consumption.targets).toMatchObject([{ type: "itemUses", value: "1" }]);
  });

  it("builds the weapons' on-hit riders and extra damage", () => {
    const scythe = named(ItemEnrichers.CovoltScythe, "Covolt Scythe", "weapon", { range: 5, properties: [{ name: "Reach" }] });
    expect(scythe.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, types: ["lightning"] });
    // within 10 feet of the target the 10-foot reach hit
    expect(scythe.additionalActivities[0].build.rangeOverride.value).toBe("20");

    const ballista = named(ItemEnrichers.CometBallista, "Comet Ballista", "weapon", { range: 100, longRange: 400 });
    expect(ballista.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, types: ["cold"] });
    expect(names(ballista)).toEqual(["Comet Trail", "Hailing Comets"]);

    const greataxe = named(ItemEnrichers.ChromaticObsidianGreataxe, "Chromatic Obsidian Greataxe", "weapon");
    expect(greataxe.additionalActivities[0].build.damageParts.map((part: any) => part.types[0])).toEqual(["cold", "fire", "lightning", "radiant"]);
    expect(greataxe.effects.every((hint: any) => hint.onSave && hint.activityMatch === "Chromatic Burst")).toBe(true);

    const bow = named(ItemEnrichers.ChampionsGreatbow, "Champion's Greatbow", "weapon", { range: 150, longRange: 600 });
    const javelin = bow.additionalActivities[0];
    expect(javelin.overrides.data.range).toMatchObject({ value: "75", special: "Long range 300 feet" });
    expect(javelin.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ custom: { formula: "@abilities.str.mod" } }] });
    const data: any = { system: { activities: { a: { type: "attack", attack: { critical: { threshold: null } } }, b: { type: "attack", attack: { critical: { threshold: null } } }, c: { type: "utility" } } } };
    bow.override.func({ enricher: { data } });
    expect(data.system.damage.base.denomination).toBe(10);
    expect(Object.values(data.system.activities).map((activity: any) => activity.attack?.critical.threshold)).toEqual([19, 19, undefined]);

    const rapier = named(ItemEnrichers.ChargedRapier, "Charged Rapier", "weapon");
    expect(rapier.additionalActivities[0].overrides.data.attack).toMatchObject({ bonus: "9", flat: true });
    expect(rapier.effects[0].changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "lightning" });
  });

  it("enchants a weapon at the coldfire anvil with cold damage on its attacks", () => {
    const anvil = named(ItemEnrichers.ColdfireAnvil, "Coldfire Anvil");
    expect(anvil.type).toBe("enchant");
    expect(anvil.activity.data).toMatchObject({ restrictions: { type: "weapon", allowMagical: false }, duration: { value: "7", units: "day" } });
    const [coldfire] = anvil.effects;
    const parts = coldfire.changes.find((change: any) => change.key === "activities[attack].damage.parts");
    expect(JSON.parse(parts.value)).toMatchObject({ number: 1, denomination: 6, types: ["cold"] });
  });

  it("replaces DDB's always-on perception bonus with an opt-in and lights the potion's cone", () => {
    const cuff = named(ItemEnrichers.CuffOfCaptions, "Cuff of Captions");
    expect(cuff.clearAutoEffects).toBe(true);
    expect(cuff.effects[0].ac5eChanges[0].value).toContain("bonus=2; optin; skill.prc");
    expect(cuff.effects[1]).toMatchObject({ ac5eNever: true, options: { disabled: true } });

    const potion = (name: string) => named(ItemEnrichers.CelestialSunrise, name).effects;
    expect(potion("Celestial Sunrise (Common)").map((hint: any) => hint.name)).toEqual(["Celestial Sunrise: Radiant Breath"]);
    const uncommon = potion("Celestial Sunrise (Uncommon)");
    expect(uncommon.map((hint: any) => hint.name)).toEqual(["Celestial Sunrise: Radiant Breath", "Celestial Sunrise: Night Eyes"]);
    expect(uncommon[0].tokenChanges.slice(0, 3).map((change: any) => change.value)).toEqual(["40", "80", "53"]);
  });

  it("fixes the item data the attacks depend on: proficiency, ammunition and the coldfire weapon's shatter", () => {
    const apply = (enricher: any, data: any) => {
      enricher.override.func({ enricher: { data } });
      return data;
    };
    const circlet = named(ItemEnrichers.CircletOfTheSharpenedMind, "Circlet of the Sharpened Mind");
    expect(apply(circlet, { system: {} }).system.proficient).toBe(1);
    const ballista = named(ItemEnrichers.CometBallista, "Comet Ballista", "weapon");
    expect(apply(ballista, { system: { ammunition: { type: "crossbowBolt" } } }).system.ammunition.type).toBe("slingBullet");

    const anvil = named(ItemEnrichers.ColdfireAnvil, "Coldfire Anvil");
    const [shatter] = anvil.additionalActivities;
    expect(shatter.init.id).toHaveLength(16);
    expect(anvil.effects[0].data.flags.ddbimporter.activityRiders).toEqual([shatter.init.id]);
  });

  it("opens the fanblade into a fan that can't attack, lets the shroud's strike crit, and keeps the watery form on you", () => {
    const fanblade = named(ItemEnrichers.CourtesansFanblade, "Courtesan's Fanblade", "weapon");
    expect(names(fanblade)).toEqual(["Transform"]);
    expect(fanblade.additionalActivities[0]).toMatchObject({ overrides: { activationType: "special", data: { enchant: { self: true } } } });
    // hidden at every level (an NPC reads as level 0), and closing the fan is a bonus action
    expect(fanblade.effects[0].changes.map((change: any) => change.value)).toEqual(["{} (Fan)", "improv", "Revert to Weapon", "1", "0", "bonus"]);

    const strike = named(ItemEnrichers.CarrionShroud, "Carrion Shroud").additionalActivities[0];
    expect(strike.overrides.data.damage.critical).toEqual({ allow: true });

    const growth = effect(named(ItemEnrichers.ChimericCollar, "Chimeric Collar"), "Chimeric Growth");
    expect(growth.changes[1]).toMatchObject({ key: "system.traits.languages.custom", value: ";Understands Draconic" });

    const form = named(ItemEnrichers.CaptainsPride, "Captain's Pride").activity;
    expect(form).toMatchObject({ rangeSelf: true, targetType: "self", data: { target: { affects: { type: "self" } } } });
  });

  it("offers Captain's Pride's escape Advantage as a disabled effect without AC5e", () => {
    const fallback = effect(named(ItemEnrichers.CaptainsPride, "Captain's Pride"), "Captain's Pride: Watery Form (Escape)");
    expect(fallback).toMatchObject({ ac5eNever: true, options: { transfer: true, disabled: true } });
    expect(fallback.changes.map((change: any) => change.key)).toEqual([
      "system.skills.acr.roll.mode", "system.skills.ath.roll.mode", "system.abilities.str.check.roll.mode", "system.abilities.dex.check.roll.mode",
    ]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, D (2026-12-05)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("sets the pools DDB's payload has no limited use for", () => {
    const pool = (Enricher: TEnricher, name: string, parsingType?: string) => {
      const { uses } = named(Enricher, name, parsingType).override;
      return [uses.max, uses.recovery];
    };
    const dawn = [{ period: "dawn", type: "recoverAll" }];
    expect(pool(ItemEnrichers.DarkMantle, "Dark Mantle")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.DeathloopWatch, "Deathloop Watch")).toEqual(["3", []]);
    expect(pool(ItemEnrichers.DeathsShadow, "Death's Shadow")).toEqual(["7", [{ period: "day", type: "formula", formula: "1" }]]);
    expect(pool(ItemEnrichers.DetectivesNotebook, "Detective's Notebook")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.DirestoneDwarvenKey, "Direstone Dwarven Key", "weapon")).toEqual(["1", []]);
    expect(pool(ItemEnrichers.DirestoneRunicWand, "Direstone Runic Wand")).toEqual(["7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]]);
    expect(pool(ItemEnrichers.DoomBloom, "Doom Bloom")).toEqual(["1", [{ period: "day", type: "recoverAll" }]]);
    expect(pool(ItemEnrichers.DressOfDefense, "Dress of Defense")).toEqual(["1", dawn]);
    expect(pool(ItemEnrichers.DuskCleaver, "Dusk Cleaver", "weapon")).toEqual(["1", [{ period: "dusk", type: "recoverAll" }]]);
    expect(pool(ItemEnrichers.DwarvenBoozehoundsBackpack, "Dwarven Boozehound's Backpack")).toEqual(["8", dawn]);
    expect(named(ItemEnrichers.Dragonband, "Dragonband").override.uses).toMatchObject({ max: "1", autoDestroy: true });
  });

  it("records the diviner's dice as a pool that starts empty and refills from one roll a dawn", () => {
    const dice = named(ItemEnrichers.DivinersDice, "Diviner's Dice");
    expect(dice.override.uses).toMatchObject({ max: "3", spent: 3, recovery: [{ period: "dawn", type: "loseAll" }] });
    expect(dice.override.retainActivityUseSpent).toBe(true);
    expect(dice.activity).toMatchObject({ activationType: "reaction", addItemConsume: true, itemConsumeValue: "1" });
    const [roll] = dice.additionalActivities;
    expect(roll.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-3", addActivityConsume: true });
    expect(roll.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(roll.overrides.data.roll).toMatchObject({ formula: "3d6" });
  });

  it("splits the djinn and tonic into the common drink and the rare gaseous form", async () => {
    const common = named(ItemEnrichers.DjinnAndTonic, "Djinn and Tonic (Common)");
    expect(common.type).toBe("utility");
    expect(common.stopDefaultActivity).toBe(false);
    expect(names(common)).toEqual([]);
    for (const record of ["Djinn and Tonic (Rare)", "Djinn and Tonic"]) {
      const rare = named(ItemEnrichers.DjinnAndTonic, record);
      expect(rare.stopDefaultActivity).toBe(true);
      expect(names(rare)).toEqual(["Rematerialize"]);
      expect(rare.additionalActivities[0].build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
      expect(effect(rare, "Djinn and Tonic: Pushed and Prone").statuses).toEqual(["Prone"]);
    }
    const casts = await parsedCasts(ItemEnrichers.DjinnAndTonic, ["Gaseous Form"], { name: "Djinn and Tonic (Rare)", ddbParser: { originalName: "Djinn and Tonic (Rare)" } });
    expect(casts["Gaseous Form"].duration).toMatchObject({ value: "10", units: "minute", concentration: false });
    expect(casts["Gaseous Form"].spell.properties).toContain("concentration");
    expect(casts["Gaseous Form"].range).toMatchObject({ units: "self", override: true });
    expect(casts["Gaseous Form"].target.affects.type).toBe("self");
  });

  it("gives each dusk dagger its own psychic die and the root all three", () => {
    const die = (name: string) => named(ItemEnrichers.DuskDagger, name, "weapon").additionalActivities
      .map((activity: any) => activity.build.damageParts[0].denomination);
    expect(die("Dusk Dagger (Uncommon)")).toEqual([4]);
    expect(die("Dusk Dagger (Rare)")).toEqual([8]);
    expect(die("Dusk Dagger (Very Rare)")).toEqual([12]);
    expect(die("Dusk Dagger")).toEqual([4, 8, 12]);
    expect(names(named(ItemEnrichers.DuskDagger, "Dusk Dagger", "weapon"))).toEqual(["Dusk Strike (Uncommon)", "Dusk Strike (Rare)", "Dusk Strike (Very Rare)"]);
  });

  it("builds one breath per dragonbreath metal, each spending one of the stack", () => {
    const ammo = named(ItemEnrichers.DragonbreathAmmunition, "Dragonbreath Ammunition", "ammunition");
    expect(ammo.stopDefaultActivity).toBe(true);
    expect(ammo.override.spendOwnQuantity).toBe(true);
    const shapes = ammo.additionalActivities.map((activity: any) => [
      activity.init.name,
      activity.build.targetOverride.template.type,
      activity.build.targetOverride.template.size,
      activity.overrides.data.damage.parts[0].types[0],
    ]);
    expect(shapes).toEqual([
      ["Brass Breath", "line", "60", "fire"],
      ["Bronze Breath", "line", "90", "lightning"],
      ["Copper Breath", "line", "60", "acid"],
      ["Gold Breath", "cone", "60", "fire"],
      ["Silver Breath", "cone", "60", "cold"],
    ]);
    expect(ammo.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("offers every dragon horn resistance disabled and keeps DDB's AC", () => {
    const pauldron = named(ItemEnrichers.DragonHornPauldron, "Dragon Horn Pauldron");
    expect(pauldron.effects.map((hint: any) => hint.changes[0].value)).toEqual(["acid", "cold", "fire", "lightning", "poison"]);
    expect(pauldron.effects.every((hint: any) => hint.options.transfer && hint.options.disabled)).toBe(true);
    expect(pauldron.activity.activationType).toBe("reaction");
  });

  it("makes the barding a trinket whose shell adds AC and a swimming speed", () => {
    const barding = named(ItemEnrichers.DragonTurtleBarding, "Dragon Turtle Barding");
    const data: any = { type: "equipment", system: { type: { value: "medium" }, armor: { value: 0 } } };
    barding.override.func({ enricher: { data } });
    expect(data.system.type.value).toBe("trinket");
    expect(data.system.armor.value).toBeNull();
    const shell = effect(barding, "Dragon Turtle Barding: Shell");
    expect(shell.changes.map((change: any) => change.key)).toEqual(["system.attributes.ac.bonus", "system.attributes.movement.speeds.swim"]);
    expect(shell.changes[1].value).toMatch(/^max\(.+walk, .+fly\)$/);
  });

  it("keeps the dancing shoes' dance Advantage working unattuned", () => {
    const shoes = named(ItemEnrichers.DramussDancingShoes, "Dramus's Dancing Shoes");
    const data: any = { system: { attunement: "required" } };
    shoes.override.func({ enricher: { data } });
    expect(data.system.attunement).toBe("optional");
  });

  it("casts the runic wand's runes at DC 15 and builds Algiz and the crumbling", async () => {
    const wand = named(ItemEnrichers.DirestoneRunicWand, "Direstone Runic Wand");
    expect(wand.type).toBe("save");
    expect(wand.activity.data.save).toMatchObject({ ability: ["con"], dc: { formula: "20" } });
    expect(effect(wand, "Direstone Runic Wand: Petrified")).toMatchObject({ statuses: ["Petrified"], options: { durationSeconds: null } });
    expect(wand.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "3" });
    const casts = await parsedCasts(ItemEnrichers.DirestoneRunicWand, ["Shatter", "Illusory Script"], { name: "Direstone Runic Wand" });
    expect(casts.Shatter.spell.challenge).toMatchObject({ save: "15", override: true });
    expect(casts["Illusory Script"].activation).toMatchObject({ type: "minute", value: 1 });
  });

  it("gives Doom Bloom's scrying the flower's daily use and its visions to the user", async () => {
    const bloom = named(ItemEnrichers.DoomBloom, "Doom Bloom");
    expect(bloom.activity).toMatchObject({ activationType: "special", noConsumeTargets: true, targetType: "self" });
    const casts = await parsedCasts(ItemEnrichers.DoomBloom, ["Scrying"], { name: "Doom Bloom" });
    expect(casts.Scrying.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
    expect(casts.Scrying.spell.challenge).toMatchObject({ save: "15" });
  });

  it("moves the goggles' darkvision underwater and keeps the opt-ins", () => {
    const goggles = named(ItemEnrichers.DoubloonDiversGoggles, "Doubloon Diver's Goggles");
    expect(effect(goggles, "Doubloon Diver's Goggles: Underwater").options).toMatchObject({ transfer: true, disabled: true });
    const data: any = {
      name: "Doubloon Diver's Goggles",
      effects: [{ name: "Doubloon Diver's Goggles", system: { changes: [{ key: "system.attributes.senses.ranges.darkvision", value: "120" }] } }],
    };
    goggles.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes).toEqual([]);
  });

  it("splits the boozehound's backpack into a blast, a save, brewing and two drinks", () => {
    const pack = named(ItemEnrichers.DwarvenBoozehoundsBackpack, "Dwarven Boozehound's Backpack");
    expect(pack.clearAutoEffects).toBe(true);
    expect(pack.type).toBe("attack");
    expect(pack.activity.data.attack).toMatchObject({ bonus: "7", flat: true, type: { value: "ranged", classification: "spell" } });
    expect(pack.activity.allowCritical).toBe(true);
    expect(names(pack)).toEqual(["Ale Blast: Poisoned", "Ale Blast: Object", "Brew Elixirs", "Drink an Elixir", "Drink an Elixir (Dwarf)"]);
    expect(pack.additionalActivities[1].build.targetOverride.affects.type).toBe("object");
    expect(pack.additionalActivities[2].overrides).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "4" });
    expect(effect(pack, "Dwarven Boozehound's Backpack: Poisoned").options).toMatchObject({ expiry: "sourceStart" });
  });

  it("turns the dune cowl into a giant scorpion from the SRD summon table", () => {
    expect(findSRDItemSummon("Dune Cowl")).toMatchObject({
      placement: "primary",
      reuseDays: 7,
      profiles: [{ creature: "Giant Scorpion" }],
      revert: { activationType: "bonus" },
    });
  });

  it("raises the dress's unarmored AC bonus to +3 for a minute", () => {
    const dress = named(ItemEnrichers.DressOfDefense, "Dress of Defense");
    expect(effect(dress, "Dress of Defense").changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "1" });
    expect(effect(dress, "Dress of Defense: Protective Plates")).toMatchObject({ activityMatch: "Protective Plates", options: { durationSeconds: 60 } });
    expect(effect(dress, "Dress of Defense: Protective Plates").changes[0].value).toBe("2");
  });

  it("keeps the rare tonic on the sheet after the drink and hides the ale blast unattuned", () => {
    expect(named(ItemEnrichers.DjinnAndTonic, "Djinn and Tonic (Rare)").override).toEqual({ spendOwnQuantity: true, trackingEffect: false });
    expect(named(ItemEnrichers.DjinnAndTonic, "Djinn and Tonic (Common)").override).toBeNull();
    const pack = named(ItemEnrichers.DwarvenBoozehoundsBackpack, "Dwarven Boozehound's Backpack");
    expect(pack.activity.data.visibility).toEqual({ requireMagic: true });
    const fallback = pack.effects.find((hint: any) => hint.ac5eNever);
    expect(fallback).toMatchObject({ activityMatch: "Drink an Elixir", options: { transfer: false, durationSeconds: 28800 } });
    expect(fallback.options.disabled).toBeUndefined();
    expect(fallback.changes).toHaveLength(6);
  });

  it("times Death's Shadow's 7-day wait as daily uses and spends them all", () => {
    const shadow = named(ItemEnrichers.DeathsShadow, "Death's Shadow");
    expect(shadow.override.uses).toMatchObject({ max: "7", recovery: [{ period: "day", type: "formula", formula: "1" }] });
    expect(shadow.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "@item.uses.max" });
    expect(shadow.activity.data.healing.custom).toMatchObject({ enabled: true, formula: "100" });
    // the pool and resistances go to the shadow form's token, not the unconscious wearer
    expect(shadow.activity.data.target.affects).toMatchObject({ type: "creature", count: "1" });
    const resisted = effect(shadow, "Death's Shadow: Shadow Form").changes.map((change: any) => change.value);
    expect(resisted).not.toContain("force");
    expect(resisted).not.toContain("psychic");
    expect(resisted).not.toContain("radiant");
    expect(resisted).toContain("necrotic");
    expect(names(shadow)).toEqual(["Move the Veiled Body"]);
  });

  it("blasts every creature around the dragonband and spends the drowner's pearl's one use", () => {
    const band = named(ItemEnrichers.Dragonband, "Dragonband");
    // trinket consumables, so dnd5e deletes each when its one use is spent
    const stub = { documentType: "consumable", parsingType: "consumable", systemType: { value: "trinket" } };
    expect(band.documentStub).toEqual(stub);
    expect(band.activity.data.target.affects.type).toBe("creature");
    expect(band.activity.data.damage.parts[0].types).toEqual(["fire", "lightning", "acid", "cold"]);
    const pearl = named(ItemEnrichers.DrownersPearl, "Drowner's Pearl");
    expect(pearl.documentStub).toEqual(stub);
    expect(pearl.override.uses).toMatchObject({ max: "1", recovery: [], autoDestroy: true });
    expect(pearl.activity.activationCondition).not.toContain("delete the item");
    expect(pearl.activity.data.duration).toMatchObject({ value: "1", units: "minute" });
  });

  it("builds the doorway key, the sleep saber and the darkness cleaver beside the weapon attack", () => {
    const key = named(ItemEnrichers.DirestoneDwarvenKey, "Direstone Dwarven Key", "weapon");
    expect(names(key)).toEqual(["Open a Doorway", "Doorway Closes"]);
    expect(key.additionalActivities[1].overrides.data.target.affects).toMatchObject({ type: "creatureOrObject", count: "" });
    const saber = named(ItemEnrichers.DreamSaber, "Dream Saber", "weapon");
    expect(names(saber)).toEqual(["Lull to Sleep", "Read Dreams"]);
    expect(effect(saber, "Dream Saber: Magical Sleep")).toMatchObject({ statuses: ["Unconscious"], options: { durationSeconds: 600 } });
    const cleaver = named(ItemEnrichers.DuskCleaver, "Dusk Cleaver", "weapon");
    expect(cleaver.additionalActivities[0]).toMatchObject({ init: { type: "attack" }, overrides: { addItemConsume: true, itemConsumeValue: "1" } });
  });

  it("lights the dagger of first light radiant and moves its speed into First Light", () => {
    const dagger = named(ItemEnrichers.DaggerOfFirstLight, "Dagger of First Light", "weapon");
    expect(names(dagger)).toEqual(["Glow", "First Light"]);
    const glow = effect(dagger, "Dagger of First Light: Glowing");
    expect(glow.changes.find((change: any) => change.key === "system.damage.base.types").value).toBe("radiant");
    const data: any = { name: "Dagger of First Light", effects: [{ name: "Dagger of First Light", system: { changes: [{ key: "system.attributes.movement.speeds.walk", value: "15" }] } }] };
    dagger.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes).toEqual([]);
  });

  it("gives the diadem tongues as a language and speak with dead at will", async () => {
    const diadem = named(ItemEnrichers.DeathlyDiadem, "Deathly Diadem");
    expect(effect(diadem, "Deathly Diadem: Tongues").changes[0]).toMatchObject({ key: "system.traits.languages.custom" });
    expect(effect(diadem, "Deathly Diadem: Tongues").changes[0].value.startsWith(";")).toBe(true);
    const data: any = {
      name: "Deathly Diadem",
      system: {
        activities: {
          a: { type: "cast", name: "Tongues (Deathly Diadem)", consumption: { targets: [] } },
          b: { type: "cast", name: "Speak with Dead (Deathly Diadem)", consumption: { targets: [{ type: "itemUses", value: "1" }] }, uses: { max: "1" } },
        },
      },
    };
    await build(ItemEnrichers.DeathlyDiadem, { name: "Deathly Diadem", data, ddbParser: { data } }).cleanup();
    expect(Object.values(data.system.activities).map((activity: any) => activity.name)).toEqual(["Speak with Dead (Deathly Diadem)"]);
    expect(data.system.activities.b.consumption.targets).toEqual([]);
  });

  it("warns on the notebook's casts about tearing and reads the field guide for a day", async () => {
    const casts = await parsedCasts(ItemEnrichers.DetectivesNotebook, ["Detect Thoughts"], { name: "Detective's Notebook" });
    expect(casts["Detect Thoughts"].activation.condition).toMatch(/20 percent/);
    expect(casts["Detect Thoughts"].spell.challenge).toMatchObject({ save: "13" });
    const guide = named(ItemEnrichers.DominicsFieldGuideToLanguage, "Dominic's Field Guide to Language");
    expect(guide.activity.data.uses).toMatchObject({ max: "1", recovery: [{ period: "day" }] });
    expect(guide.override.retainActivityUseSpent).toBe(true);
    expect(effect(guide, "Dominic's Field Guide: Language").options.durationSeconds).toBe(86400);
    const mantle = named(ItemEnrichers.DarkMantle, "Dark Mantle");
    expect(mantle.activity.data.target.affects.type).toBe("self");
    expect(effect(mantle, "Dark Mantle: Darkness").tokenChanges[0]).toMatchObject({ key: "token.light.negative", value: "true" });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, E (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("sets the pools DDB's payload has no limited use for", () => {
    const uses = (Enricher: TEnricher, name: string, parsingType?: string) => named(Enricher, name, parsingType).override.uses;
    expect(uses(ItemEnrichers.EhagansMovingLadder, "Ehagan's Moving Ladder")).toMatchObject({ max: "10", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(uses(ItemEnrichers.EverglacierProsthesis, "Everglacier Prosthesis")).toMatchObject({ max: "6", recovery: [{ period: "dawn", type: "formula", formula: "1d4 + 2" }] });
    // spent consumables: dnd5e deletes the egg and the empty eyedropper
    expect(uses(ItemEnrichers.EggOfPrimalWater, "Egg of Primal Water")).toMatchObject({ max: "1", autoDestroy: true });
    // rolled doses at their maximum
    expect(uses(ItemEnrichers.EyedropsOfClarity, "Eyedrops of Clarity")).toMatchObject({ max: "6", recovery: [], autoDestroy: true });
  });

  it("gives the ear cuff a climbing minimum roll as an AC5e opt-in or a disabled effect", () => {
    const [withAc5e, without] = named(ItemEnrichers.EarCuffOfTheClimber, "Ear Cuff of the Climber").effects;
    expect(withAc5e.ac5eOnly).toBe(true);
    expect(withAc5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.skill.modifier" });
    expect(withAc5e.ac5eChanges[0].value).toContain("modifier=min8; optin");
    expect(without).toMatchObject({ ac5eNever: true, options: { transfer: true, disabled: true } });
    expect(without.changes).toEqual([expect.objectContaining({ key: "system.skills.ath.roll.min", value: "8" })]);
  });

  it("offers the eclipse spear both damage types and a disabled moonlight", () => {
    const spear = named(ItemEnrichers.EclipseSpear, "Eclipse Spear", "weapon");
    const data = { type: "weapon", system: { damage: { base: { types: ["slashing"] } } } };
    spear.override.func({ enricher: { data } });
    expect(data.system.damage.base.types).toEqual(["piercing", "slashing"]);
    const moonlight = effect(spear, "Eclipse Spear: Moonlight");
    expect(moonlight.options).toMatchObject({ transfer: true, disabled: true });
    expect(moonlight.tokenChanges.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([["token.light.bright", "15"], ["token.light.dim", "30"]]));
  });

  it("throws the egg at a point and moves the ladder a minute of use at a time", () => {
    const egg = named(ItemEnrichers.EggOfPrimalWater, "Egg of Primal Water");
    expect(egg.activity.data).toMatchObject({ range: { value: "30", units: "ft" }, target: { template: { type: "radius", size: "20" } }, duration: { value: "24", units: "hour" } });
    const ladder = named(ItemEnrichers.EhagansMovingLadder, "Ehagan's Moving Ladder");
    // a move is a bonus action; the dawn pool is spent a minute of use at a time
    expect(ladder.activity).toMatchObject({ activationType: "bonus", noConsumeTargets: true });
    expect(names(ladder)).toEqual(["Minute of Use"]);
    expect(ladder.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("turns the sequoia mail's wearer into a tree with a Wild Shape use", () => {
    const mail = named(ItemEnrichers.ElderSequoiaScaleMail, "Elder Sequoia Scale Mail", "armor");
    expect(mail.activity.noConsumeTargets).toBe(true);
    expect(mail.activity.data.duration).toMatchObject({ value: "floor(@classes.druid.levels / 2)", units: "hour" });
    expect(mail.activity.additionalConsumptionTargets).toEqual([expect.objectContaining({ type: "itemUses", target: "feat:wild-shape", value: "1" })]);
    const tree = effect(mail, "Elder Sequoia: Tree Form");
    const changes = Object.fromEntries(tree.changes.map((change: any) => [change.key, change.value]));
    expect(changes).toMatchObject({
      "system.attributes.ac.calc": "flat",
      "system.attributes.ac.flat": "20",
      "system.traits.dv.value": "fire",
      "system.attributes.senses.ranges.tremorsense": "30",
      "system.attributes.movement.speeds.walk": "0",
      "system.attributes.movement.speeds.fly": "0",
    });
  });

  it("builds the gastrostaff's enlargement riders beside its attack", () => {
    const staff = named(ItemEnrichers.EnzymaticGastrostaff, "Enzymatic Gastrostaff", "staff");
    expect(names(staff)).toEqual(["Enlarged: Temporary Hit Points", "Enlargement Ends"]);
    expect(staff.additionalActivities[0].build).toMatchObject({ generateHealing: true, healingPart: { number: 1, denomination: 6, bonus: "4", types: ["temphp"] } });
    // dnd5e takes the Exhaustion level only from its own condition effect, so it is raised by hand
    expect(staff.effects).toEqual([]);
    expect(staff.additionalActivities[1].overrides.noeffect).toBe(true);
  });

  it("doubles the eternal slayer's extra dice against aberrations and fiends on the sword records only", () => {
    const sword = named(ItemEnrichers.EternalSlayer, "Eternal Slayer Greatsword", "weapon");
    expect(names(sword)).toEqual(["Against Aberrations and Fiends", "Calculate Maximum Damage"]);
    // the macro maximises the sword's own cards
    expect(JSON.parse(sword.additionalActivities[1].build.ddbMacroOverride.parameters)).toMatchObject({ thisItem: true });
    expect(effect(sword, "Eternal Slayer: Wooden Target").ac5eChanges[0].value).toContain("optin");
    expect(sword.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: true });
    expect(sword.additionalActivities[0].overrides.data.damage).toMatchObject({
      includeBase: true,
      parts: [{ number: 2, denomination: 6, types: ["fire"] }, { number: 2, denomination: 6, types: ["slashing"] }],
    });
    expect(effect(sword, "Eternal Slayer: Flames").options).toMatchObject({ transfer: true, disabled: false });
    expect(effect(sword, "Eternal Slayer: Flames (In Combat)").options).toMatchObject({ transfer: true, disabled: true });
    const root = named(ItemEnrichers.EternalSlayer, "Eternal Slayer", "ammunition");
    expect(names(root)).toEqual([]);
    expect(root.effects.map((hint: any) => hint.name)).toEqual(["Eternal Slayer: Flames", "Eternal Slayer: Flames (In Combat)"]);
  });

  it("launches the prosthesis's spikes as flat spell attacks and enchants the Unarmed Strike", () => {
    const limb = named(ItemEnrichers.EverglacierProsthesis, "Everglacier Prosthesis");
    expect(limb.activity.data.attack).toMatchObject({ bonus: "7", flat: true, type: { value: "ranged", classification: "spell" } });
    expect(limb.activity.data.visibility).toEqual({ requireMagic: true });
    expect(names(limb)).toEqual(["Icy Limb"]);
    const icy = effect(limb, "Everglacier Prosthesis: Icy Limb");
    expect(icy).toMatchObject({ type: "enchant", activityMatch: "Icy Limb" });
    expect(icy.changes).toEqual([expect.objectContaining({ key: "system.damage.base.types", value: "cold", priority: 30 })]);
  });

  it("converts the evoker's exchange damage only through AC5e opt-ins", () => {
    const amulet = named(ItemEnrichers.EvokersExchange, "Evoker's Exchange");
    expect(amulet.effects.map((hint: any) => hint.name)).toEqual(["Evoker's Exchange: Fire to Lightning", "Evoker's Exchange: Lightning to Fire"]);
    for (const hint of amulet.effects) {
      expect(hint.ac5eOnly).toBe(true);
      expect(hint.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.damage.typeOverride");
      expect(hint.ac5eChanges[0].value).toContain("addTo=all");
      expect(hint.ac5eChanges[0].value).toContain("optin");
      expect(hint.ac5eChanges[0].value).toContain("!isCantrip && !itemProperties.concentration");
    }
    // only a spell dealing nothing but the converted type
    expect(amulet.effects[0].ac5eChanges[0].value).toContain("damageTypes.fire && !damageTypes.");
    expect(amulet.effects[0].ac5eChanges[0].value).toContain("!damageTypes.cold");
    expect(amulet.effects[0].ac5eChanges[0].value).not.toContain("!damageTypes.fire");
    expect(amulet.effects[1].ac5eChanges[0].value).toContain("damageTypes.lightning && !damageTypes.");
  });

  it("puts the eyedrops' darkvision and AC5e opt-in on the first effect, and the native Advantage on a second", () => {
    const drops = named(ItemEnrichers.EyedropsOfClarity, "Eyedrops of Clarity");
    const [withAc5e, clearSight, keenSight] = drops.effects;
    const darkvision = expect.objectContaining({ key: "system.attributes.senses.ranges.darkvision", value: "30", type: "add" });
    expect(withAc5e).toMatchObject({ name: "Eyedrops of Clarity: Clear Sight", ac5eOnly: true, activityMatch: "Apply a Dose", options: { transfer: false, durationSeconds: 3600 } });
    expect(withAc5e.changes).toEqual([darkvision]);
    expect(withAc5e.ac5eChanges[0].value).toContain("optin; skill.prc");
    expect(clearSight).toMatchObject({ name: "Eyedrops of Clarity: Clear Sight", ac5eNever: true });
    expect(clearSight.changes).toEqual([darkvision]);
    expect(keenSight).toMatchObject({ name: "Eyedrops of Clarity: Keen Sight", ac5eNever: true, activityMatch: "Apply a Dose" });
    expect(keenSight.changes.map((change: any) => change.key)).toEqual(["system.skills.prc.roll.mode"]);
  });

  it("places and opens the eyes of the beheld", () => {
    const eyes = named(ItemEnrichers.EyesOfTheBeheld, "Eyes of the Beheld");
    expect(eyes.activity.name).toBe("Place an Eye");
    expect(names(eyes)).toEqual(["Open an Eye", "Join an Eye to the Set"]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, F (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("sets the pools DDB's payload has no limited use for", () => {
    // five petals and a single book, never regained
    expect(named(ItemEnrichers.FortunesFlower, "Fortune's Flower").override.uses).toMatchObject({ max: "5", recovery: [] });
    // the glimmer is the petal's own action, so augury (or its fallback) takes none
    expect(named(ItemEnrichers.FortunesFlower, "Fortune's Flower").additionalActivities[0].build.activationOverride.type).toBe("special");
    expect(named(ItemEnrichers.FocusBreaker, "Focus Breaker", "weapon").override.uses).toMatchObject({ max: "1", recovery: [] });
  });

  it("lights the faeflame torch and rolls the faerie fire's 3d6 fire beside DDB's cast, without concentration", async () => {
    const torch = named(ItemEnrichers.FaeflameTorch, "Faeflame Torch");
    expect(torch.type).toBe("damage");
    expect(torch.activity).toMatchObject({ name: "Faerie Fire: Fire Damage", noConsumeTargets: true, data: { uses: { max: "" } } });
    expect(torch.activity.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6, types: ["fire"] });
    expect(names(torch)).toEqual(["Blue Flames", "Outline Illusions"]);
    expect(torch.additionalActivities[1].overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(effect(torch, "Faeflame Torch: Lit")).toMatchObject({ type: "enchant", activityMatch: "Blue Flames" });
    const casts = await parsedCasts(ItemEnrichers.FaeflameTorch, ["Faerie Fire"], { name: "Faeflame Torch" });
    expect(casts["Faerie Fire"].spell.properties).toContain("concentration");
    expect(casts["Faerie Fire"].activation).toMatchObject({ type: "action", override: true });
    expect(casts["Faerie Fire"].target.template).toMatchObject({ type: "sphere", size: "20" });
  });

  it("summons the chariot's two nightmares with +1 AC and the fox as an elemental cat", () => {
    expect(findSRDItemSummon("Fell-Rider Chariot")).toMatchObject({ placement: "primary", profiles: [{ creature: "Nightmare", count: "2" }], revert: { activationType: "action" } });
    const chariot = named(ItemEnrichers.FellRiderChariot, "Fell-Rider Chariot");
    expect(chariot).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(chariot.activity).toMatchObject({
      name: "Summon the Nightmares",
      profileKeys: [{ name: "SRDCreatureNightmare2014", count: "2" }],
      summons: { bonuses: { ac: "1" } },
      data: { duration: { value: "", units: "spec" } },
    });
    expect(names(chariot)).toEqual(["Dismiss the Nightmares", "Cross the Ethereal Boundary"]);
    // DDB's always-on fire resistance becomes a toggle for riding in it
    const chariotData = { name: "Fell-Rider Chariot", effects: [{ name: "Fell-Rider Chariot", disabled: false, system: { changes: [{ key: "system.traits.dr.value", value: "fire" }] } }] };
    chariot.override.func({ enricher: { data: chariotData } });
    expect(chariotData.effects[0].disabled).toBe(true);

    expect(findSRDItemSummon("Foxfire Charm")).toMatchObject({ free: true, profiles: [{ creature: "Cat" }] });
    const charm = named(ItemEnrichers.FoxfireCharm, "Foxfire Charm");
    expect(charm.activity).toMatchObject({ name: "Kindle the Fox", noConsumeTargets: true, profileKeys: [{ name: "SRDCreatureCat2014" }], data: { creatureTypes: ["elemental"] } });
  });

  it("fells the greataxe's spectral tree as a line save knocking Prone, with Advantage to chop trees", () => {
    const axe = named(ItemEnrichers.FellingGreataxe, "Felling Greataxe", "weapon");
    const [tree] = axe.additionalActivities;
    expect(tree).toMatchObject({
      init: { name: "Fell a Spectral Tree", type: "save" },
      build: { saveOverride: { ability: ["dex"], dc: { formula: "13" } }, targetOverride: { template: { type: "line", size: "60", width: "5" } } },
      overrides: { addItemConsume: true, itemConsumeValue: "1", data: { damage: { onSave: "half" } } },
    });
    expect(effect(axe, "Prone")).toMatchObject({ activityMatch: "Fell a Spectral Tree", statuses: ["Prone"] });
    const felling = axe.effects.filter((hint: any) => hint.name === "Felling Greataxe: Tree Felling");
    expect(felling.map((hint: any) => [Boolean(hint.ac5eOnly), Boolean(hint.ac5eNever)])).toEqual([[true, false], [false, true]]);
  });

  it("gives the feywatch shield +5 opt-ins, or disabled bonuses without AC5e", () => {
    const shield = named(ItemEnrichers.FeywatchShield, "Feywatch Shield");
    const [withAc5e, illusions, charm] = shield.effects;
    expect(withAc5e.ac5eChanges.map((change: any) => change.key)).toEqual(["flags.automated-conditions-5e.check.bonus", "flags.automated-conditions-5e.save.bonus"]);
    expect(withAc5e.ac5eChanges.every((change: any) => change.value.startsWith("bonus=5; optin"))).toBe(true);
    expect(illusions).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(illusions.changes.map((change: any) => change.key)).toContain("system.abilities.int.check.roll.bonus");
    expect(charm).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(charm.changes).toHaveLength(6);
    expect(charm.changes[0]).toMatchObject({ key: "system.abilities.str.save.roll.bonus", value: "5" });
  });

  it("lashes the ivy's vines as a bonus action at one creature within 5 feet", () => {
    const ivy = named(ItemEnrichers.FeywoodIvy, "Feywood Ivy");
    expect(ivy.type).toBe("save");
    expect(ivy.activity).toMatchObject({ name: "Lashing Vines", activationType: "bonus", noTemplate: true, data: { range: { value: "5", units: "ft" }, target: { affects: { type: "creature", count: "1" } } } });
    // the enricher's own activities replace DDB's parsed ones, so the escape check is rebuilt
    expect(names(ivy)).toEqual(["Sprout the Vines", "Escape Check (Strength)", "Escape Check (Dexterity)"]);
    const [, strength, dexterity] = ivy.additionalActivities;
    expect(strength.build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "13" } });
    expect(dexterity.build.checkOverride).toMatchObject({ ability: "dex", dc: { formula: "13" } });
    expect(strength.build.rangeOverride).toMatchObject({ units: "spec" });
    // named ids are truncated, so the two checks must still differ
    expect(strength.init.id).not.toBe(dexterity.init.id);
  });

  it("spends a focus point to guide an ally, with the monk's radiant die rolled from the wraps", () => {
    const fists = named(ItemEnrichers.FistsOfTheGuidingStar, "Fists of the Guiding Star");
    expect(fists.activity.additionalConsumptionTargets).toEqual([expect.objectContaining({ type: "itemUses", target: "feat:monks-focus", value: "1" })]);
    expect(fists.additionalActivities[0].overrides.data.damage.critical).toEqual({ allow: true });
    expect(fists.additionalActivities[0].overrides.data.damage.parts[0]).toMatchObject({ types: ["radiant"], custom: { enabled: true, formula: "@scale.monk.die + max(@abilities.wis.mod, 1)" } });
    const [withAc5e, without] = fists.effects;
    expect(withAc5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.advantage", value: "usesCount=1; 1" });
    expect(without).toMatchObject({ ac5eNever: true, changes: [{ key: "attack", type: "dnd5e.advantage", value: "1" }], options: { durationSeconds: 6, expiry: "sourceEnd" } });
  });

  it("casts the flamebreather's burning hands at DC 13 on the item's dawn use", async () => {
    const staff = named(ItemEnrichers.FlamebreatherStaff, "Flamebreather Staff", "weapon");
    expect(staff.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Cast Burning Hands", "Burning Hands"]);
    expect(staff.additionalActivities[1].overrides).toMatchObject({ addSpellUuid: "Burning Hands", addItemConsume: true, itemConsumeValue: "1" });
    const casts = await parsedCasts(ItemEnrichers.FlamebreatherStaff, ["Burning Hands"], { name: "Flamebreather Staff" });
    expect(casts["Burning Hands"].spell.challenge).toMatchObject({ save: "13", override: true });
    expect(casts["Burning Hands"].consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "1" })]);
  });

  it("floods a 10-foot cylinder around the pauldron's wearer with concentration", () => {
    const pauldron = named(ItemEnrichers.FloodPauldron, "Flood Pauldron");
    expect(pauldron.activity.data).toMatchObject({
      damage: { onSave: "half" },
      target: { template: { type: "cylinder", size: "10", height: "20" } },
      duration: { value: "10", units: "minute", concentration: true },
    });
  });

  it("breaks focus on a hit and dispels everything within 60 feet once", async () => {
    const maul = named(ItemEnrichers.FocusBreaker, "Focus Breaker", "weapon");
    // the attack carries the rider, which WeaponProperties would keep off it
    expect(maul.activity).toEqual({ noeffect: false });
    const [shakenAc5e, shaken] = maul.effects;
    expect(shakenAc5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.concentration.disadvantage", value: "usesCount=1; 1" });
    expect(shaken).toMatchObject({ ac5eNever: true, activityTypesMatch: ["attack"], changes: [{ key: "system.attributes.concentration.roll.mode", value: "-1" }] });
    // the save the hit forces comes at once, so the rider lapses with the wielder's turn
    expect(shaken.options).toMatchObject({ durationSeconds: 6, expiry: "sourceEnd" });
    expect(maul.additionalActivities[1]).toMatchObject({ init: { name: "Dispel Magic" }, build: { spellOverride: { level: 5 } } });
    const casts = await parsedCasts(ItemEnrichers.FocusBreaker, ["Dispel Magic"], { name: "Focus Breaker" });
    expect(casts["Dispel Magic"]).toMatchObject({ range: { units: "self" }, target: { template: { type: "radius", size: "60" } }, spell: { level: 5 } });
  });

  it("adds the circlet's concentration bonus by the spell's level, up to +3", () => {
    const circlet = named(ItemEnrichers.FocusCirclet, "Focus Circlet");
    const [withAc5e, ...fallbacks] = circlet.effects;
    expect(withAc5e.ac5eChanges.map((change: any) => change.value.split(";")[0])).toEqual(["bonus=1", "bonus=2", "bonus=3"]);
    expect(withAc5e.ac5eChanges[2].value).toContain("rollingActor.concentrationItem.level >= 3");
    expect(withAc5e.ac5eChanges.every((change: any) => change.key === "flags.automated-conditions-5e.concentration.bonus")).toBe(true);
    expect(fallbacks.map((hint: any) => [hint.ac5eNever, hint.options.disabled, hint.changes[0].value])).toEqual([[true, true, "1"], [true, true, "2"], [true, true, "3"]]);
  });

  it("fixes the cloak's minute and the spark's tool Advantage", () => {
    expect(named(ItemEnrichers.ForecastersCloak, "Forecaster's Cloak").activity.data.duration).toMatchObject({ value: "1", units: "minute" });
    const spark = named(ItemEnrichers.ForgekeepersSpark, "Forgekeeper's Spark");
    const [withAc5e, without] = spark.effects;
    expect(withAc5e.ac5eChanges[0].value).toContain("tool.cook || tool.glassblower || tool.smith || tool.tinker");
    expect(without.changes.map((change: any) => change.key)).toEqual(["system.tools.cook.roll.mode", "system.tools.glassblower.roll.mode", "system.tools.smith.roll.mode", "system.tools.tinker.roll.mode"]);
  });

  it("retaliates from the dragon shield, half on a save, and ignites the attacker", () => {
    const shield = named(ItemEnrichers.ForgeworkDragonShield, "Forgework Dragon Shield");
    expect(shield.activity).toMatchObject({ name: "Dragon's Retaliation", activationType: "reaction", data: { damage: { onSave: "half" }, range: { value: "5" } } });
    expect(names(shield)).toEqual(["Ignited: Fire Damage"]);
    expect(effect(shield, "Ignited")).toMatchObject({ activityMatch: "Dragon's Retaliation", options: { transfer: false } });
    expect(effect(shield, "Ignited").midiChanges[0]).toMatchObject({ key: "flags.midi-qol.OverTime" });
  });

  it("swaps the frostburn spear between ice and flames as two transfer effects", async () => {
    const spear = named(ItemEnrichers.FrostburnSpear, "Frostburn Spear", "weapon");
    const data = { type: "weapon", system: { properties: ["thr", "ver"] } };
    spear.override.func({ enricher: { data } });
    expect(data.system.properties).toContain("ret");
    const ice = effect(spear, "Frostburn Spear: Ice");
    const flames = effect(spear, "Frostburn Spear: Flames");
    expect(ice.options.disabled).toBe(false);
    expect(flames.options.disabled).toBe(true);
    expect(ice.changes.map((change: any) => [change.key, change.value])).toEqual([["system.traits.dr.value", "fire"], ["damage", "1d6[cold]"]]);
    expect(flames.changes.map((change: any) => [change.key, change.value])).toEqual([["system.traits.dr.value", "cold"], ["damage", "1d6[fire]"]]);
    const casts = await parsedCasts(ItemEnrichers.FrostburnSpear, ["Fire Shield"], { name: "Frostburn Spear" });
    expect(casts["Fire Shield"]).toMatchObject({ range: { value: "30", units: "ft" }, target: { affects: { type: "creature", count: "1" } } });
  });

  it("gives the chimeric hide three once-a-day aspects and makes DDB's save the goat's charge", () => {
    const hide = named(ItemEnrichers.FusedChimericHide, "Fused Chimeric Hide");
    expect(hide.activity).toMatchObject({ name: "Goat Charge", activationType: "special", noConsumeTargets: true });
    expect(names(hide)).toEqual(["Aspect of the Dragon", "Aspect of the Goat", "Aspect of the Lion"]);
    const [dragon] = hide.additionalActivities;
    expect(dragon.build.healingPart).toMatchObject({ bonus: "20", types: ["temphp"] });
    expect(dragon.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(effect(hide, "Aspect of the Dragon").changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "fire" });
    const lion = hide.effects.find((hint: any) => hint.name === "Aspect of the Lion" && hint.ac5eOnly);
    expect(lion.ac5eChanges[0].value).toContain("checkNearby(opponentId, 'different', 5");
    expect(lion.ac5eChanges[0].value).not.toContain("optin");
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, G (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, any> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("passes the gauntlets' stored condition until the end of your next turn", () => {
    const gauntlets = named(ItemEnrichers.GauntletsOfDeliverance, "Gauntlets of Deliverance");
    expect(gauntlets.activity).toMatchObject({ name: "Release the Stored Condition", activationType: "bonus" });
    expect(gauntlets.clearAutoStatusEffect).toBe(true);
    expect(gauntlets.effects.map((hint: any) => hint.statuses)).toEqual([["Blinded"], ["Deafened"], ["Poisoned"], []]);
    expect(gauntlets.effects.every((hint: any) => hint.options.durationSeconds === 6 && hint.options.expiry === "sourceEnd")).toBe(true);
  });

  it("keeps the eldritch gauntlets' ignore rules and adds the backlash and its hit point maximum loss", () => {
    const gauntlets = named(ItemEnrichers.GauntletsOfEldritchFerocity, "Gauntlets of Eldritch Ferocity");
    expect(gauntlets).toBeInstanceOf(ItemEnrichers.IgnoreDamageReduction);
    expect(gauntlets.activity).toMatchObject({ name: "Extra Beam Backlash", targetType: "self" });
    expect(names(gauntlets)).toEqual(["Extra Beam", "Backlash: Hit Point Maximum"]);
    expect(gauntlets.additionalActivities[1].overrides.data.damage.parts[0]).toMatchObject({ types: ["maximum"], custom: { formula: "0" } });
    const min2 = effect(gauntlets, "Gauntlets of Eldritch Ferocity");
    expect(min2.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.damage.modifier", value: "modifier=min2; item.identifier === 'eldritch-blast'" });
  });

  it("marks whip hits with acidic residue and reaches 15 feet", () => {
    const whip = named(ItemEnrichers.GelatinousWhip, "Gelatinous Whip", "weapon");
    expect(whip.activity).toEqual({ noeffect: false });
    expect(whip.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["acid"] });
    // held to the end of the wielder's next turn, so it is still there for the start-of-turn damage
    expect(effect(whip, "Gelatinous Whip: Acidic Residue")).toMatchObject({ activityTypesMatch: ["attack"], options: { durationSeconds: 6, expiry: "sourceEnd" } });
    const data = { system: { range: { value: 10, reach: null } } };
    whip.override.func({ enricher: { data } });
    expect(data.system.range.reach).toBe(15);
  });

  it("raises the saber's spectral barrier as one effect per d6 result, against ranged attacks only with AC5e", () => {
    const saber = named(ItemEnrichers.GentlemansSaber, "Gentleman's Saber (Longsword)", "weapon");
    expect(names(saber)).toEqual(["Opportunity Attack Damage", "Spectral Barrier"]);
    expect(saber.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { roll: { formula: "1d6" } } });
    const barriers = saber.effects.filter((hint: any) => hint.ac5eOnly);
    expect(barriers.map((hint: any) => hint.ac5eChanges[0].value.split(";")[0])).toEqual(["bonus=1", "bonus=2", "bonus=3", "bonus=4", "bonus=5", "bonus=6"]);
    expect(barriers[0].ac5eChanges[0].key).toBe("flags.automated-conditions-5e.modifyAC");
    expect(saber.effects.filter((hint: any) => hint.ac5eNever).map((hint: any) => hint.changes[0].value)).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("lets the saber's +1 work unattuned while its barrier still needs attunement", async () => {
    const name = "Gentleman's Saber (Scimitar)";
    const data = {
      name,
      type: "weapon",
      system: {
        attunement: "required",
        activities: {
          attack: { type: "attack", name: "", visibility: {} },
          barrier: { type: "utility", name: "Spectral Barrier", visibility: { requireMagic: true } },
        },
      },
    };
    await build(ItemEnrichers.GentlemansSaber, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType: "weapon", originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    }).cleanup();
    expect(data.system.attunement).toBe("optional");
    expect(data.system.activities.barrier.visibility).toEqual({ requireMagic: true, requireAttunement: true });
    expect(data.system.activities.attack.visibility).toEqual({});
  });

  it("changes the gi's season by meditation or by spending focus, one effect per season", () => {
    const gi = named(ItemEnrichers.GiOfShiftingSeasons, "Gi of Shifting Seasons");
    expect(gi.activity).toMatchObject({ name: "Change Season", activationType: "minute", activationValue: 1 });
    expect(names(gi)).toEqual(["Shift Season", "Winter: Chilling Flurry", "Spring: Renewal"]);
    expect(gi.additionalActivities[2].overrides.data.healing).toMatchObject({ number: 1, denomination: 4, bonus: "4", types: ["temphp"] });
    const summer = effect(gi, "Gi of Shifting Seasons: Summer");
    expect(summer.activitiesMatch).toEqual(["Change Season", "Shift Season"]);
    expect(summer.changes[0]).toMatchObject({ key: "damage", type: "dnd5e.bonus", value: "2[fire]" });
    expect(effect(gi, "Gi of Shifting Seasons: Autumn").changes[0]).toMatchObject({ key: "system.abilities.con.save.roll.mode", value: "1" });
    expect(effect(gi, "Gi of Shifting Seasons: Winter Chill").changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.walk", value: "-5" });
  });

  it("enlarges the ambusher once a dawn for reach and 2d12, and drops DDB's standing reach", () => {
    const axe = named(ItemEnrichers.GiantcraftAmbusher, "Giantcraft Ambusher", "weapon");
    expect(axe.additionalActivities[0].overrides).toMatchObject({ activationType: "bonus", addItemConsume: true, data: { enchant: { self: true } } });
    const enlarged = effect(axe, "Giantcraft Ambusher: Enlarged");
    expect(enlarged.changes.map((change: any) => change.key)).toEqual(["name", "system.properties", "activities[attack].damage.parts", "activities[enchant].name", "activities[enchant].consumption.targets"]);
    expect(JSON.parse(enlarged.changes[2].value)).toMatchObject({ number: 2, denomination: 12, types: ["slashing"] });
    expect(axe.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const data = { system: { properties: ["hvy", "rch", "two", "mgc"], range: { value: 10 } } };
    axe.override.func({ enricher: { data } });
    expect(data.system).toMatchObject({ properties: ["hvy", "two", "mgc"], range: { value: 5 } });
  });

  const srdWeapon = (_id: string, name: string, value: string, system: Record<string, any>) => ({
    _id, name, type: "weapon",
    toObject: () => ({ name, type: "weapon", system: { type: { value, baseItem: name.toLowerCase().replace(/ /g, "") }, mastery: "", ...system } }),
  });
  /** Builds the gladius against a stub SRD pack, runs Mutable Form's build and returns its form hints. */
  const gladiusForms = async (is2014: boolean, weapons: ReturnType<typeof srdWeapon>[]) => {
    const requested: string[] = [];
    const pack = {
      // a translated name still matches on the identifier
      getIndex: async () => weapons.map(({ _id, name, type }) => ({
        _id, name: `${name} (fr)`, type, system: { identifier: name.toLowerCase().replace(/[ +]+/g, "-").replace(/-$/, "") },
      })),
      getDocuments: async ({ _id__in }: { _id__in: string[] }) => weapons.filter((entry) => _id__in.includes(entry._id)),
    };
    const packs = (globalThis as any).game.packs;
    const originalGet = packs.get;
    packs.get = (id: string) => {
      requested.push(id);
      return pack;
    };
    try {
      const name = "Gladius of the Everfighter";
      const data = { name, type: "weapon", system: { properties: ["fin", "lgt", "mgc"] } };
      const gladius = build(ItemEnrichers.GladiusOfTheEverfighter, {
        name,
        is2014,
        data,
        ddbParser: { ...parser, data, parsingType: "weapon", originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
      });
      const mutable = gladius.additionalActivities[1];
      await mutable.overrides.func({ activity: {} });
      const forms = gladius.effects.filter((hint: any) => hint.activityMatch === "Mutable Form");
      const form = (label: string) => forms.find((hint: any) => hint.name === `Mutable Form: ${label}`);
      const changes = (label: string) => Object.fromEntries(
        form(label).changes.filter((change: any) => change.key !== "system.properties").map((change: any) => [change.key, change.value]),
      );
      const properties = (label: string) => form(label).changes
        .filter((change: any) => change.key === "system.properties").map((change: any) => change.value);
      return { gladius, mutable, requested, forms, form, changes, properties };
    } finally {
      packs.get = originalGet;
    }
  };

  it("turns the gladius into the SRD pack's simple and martial melee weapons with a self enchantment", async () => {
    const { gladius, mutable, requested, forms, form, changes, properties } = await gladiusForms(true, [
      srdWeapon("a", "Longsword", "martialM", { damage: { base: { number: 1, denomination: 8, types: ["slashing"] }, versatile: { number: 1, denomination: 10 } }, properties: ["ver"], range: { value: null, long: null } }),
      srdWeapon("b", "Javelin", "simpleM", { damage: { base: { number: 1, denomination: 6, types: ["piercing"] }, versatile: { denomination: 0 } }, properties: ["thr"], range: { value: 30, long: 120 } }),
      srdWeapon("c", "Glaive", "martialM", { damage: { base: { number: 1, denomination: 10, types: ["slashing"] }, versatile: { denomination: 0 } }, properties: ["hvy", "rch", "two"], range: { value: null, long: null } }),
      srdWeapon("f", "Lance", "martialM", {
        damage: { base: { number: 1, denomination: 12, types: ["piercing"] } }, properties: ["rch", "spc"], range: { value: 5, long: null },
        description: { value: "<p>A lance.</p>\n<p><strong>Special</strong>. Disadvantage within 5 feet.</p>" },
      }),
      // a ranged martial weapon, and a magic variant that is not a base weapon
      srdWeapon("d", "Net", "martialR", { damage: { base: { number: 0, denomination: 0, types: [] } }, properties: ["spc", "thr"], range: { value: 5, long: 15 } }),
      srdWeapon("e", "Longsword +1", "martialM", { damage: { base: { number: 1, denomination: 8, types: ["slashing"] } }, properties: ["mgc", "ver"], range: {} }),
    ]);
    expect(mutable.init).toMatchObject({ name: "Mutable Form", type: "enchant" });
    expect(mutable.overrides).toMatchObject({ activationType: "action", data: { enchant: { self: true }, restrictions: { type: "weapon", allowMagical: true }, duration: { value: "1", units: "minute" } } });
    expect(requested).toEqual(["dnd5e.items"]);
    expect(forms.map((hint: any) => hint.name)).toEqual(["Mutable Form: Glaive", "Mutable Form: Javelin", "Mutable Form: Lance", "Mutable Form: Longsword"]);
    expect(new Set(forms.map((hint: any) => hint.data._id)).size).toBe(4);
    const activity = `system.activities.${mutable.init.id}`;
    expect(changes("Longsword")).toMatchObject({
      "name": "{} (Longsword)",
      [`${activity}.name`]: "Change Form or Revert",
      [`${activity}.activation.type`]: "bonus",
      "system.type.value": "martialM",
      "system.type.baseItem": "longsword",
      "system.damage.base.denomination": "8",
      "system.damage.base.types": "slashing",
      // a 2014 form clears the gladius's mastery, which dnd5e would otherwise offer
      "system.mastery": "",
    });
    expect(changes("Longsword")["system.damage.versatile"]).toBeUndefined();
    // a melee form keeps no range
    expect(changes("Longsword")["system.range.value"]).toBeUndefined();
    expect(properties("Longsword")).toEqual(["ver", "-fin", "-lgt"]);
    expect(changes("Javelin")).toMatchObject({ "system.range.value": "30", "system.range.long": "120" });
    expect(properties("Glaive")).toEqual(["hvy", "rch", "two", "-fin", "-lgt"]);
    expect(form("Lance").options.description).toContain("Special. Disadvantage within 5 feet.");
    expect(form("Longsword").options.description).not.toContain("Special");
    expect(gladius.override.data.system).toEqual({ proficient: null });
  });

  it("reads a 2024 gladius's forms, with their masteries, from the 2024 SRD pack", async () => {
    const { requested, changes } = await gladiusForms(false, [
      srdWeapon("a", "Longsword", "martialM", { damage: { base: { number: 1, denomination: 8, types: ["slashing"] } }, properties: ["ver"], mastery: "sap", range: { value: null, long: null } }),
    ]);
    expect(requested).toEqual(["dnd5e.equipment24"]);
    expect(changes("Longsword")).toMatchObject({ "system.mastery": "sap", "system.type.baseItem": "longsword" });
  });

  it("leaves the gladius without forms when the SRD pack fails to load", async () => {
    const packs = (globalThis as any).game.packs;
    const originalGet = packs.get;
    packs.get = () => ({ getIndex: async () => {
      throw new Error("pack unavailable");
    } });
    try {
      const gladius = named(ItemEnrichers.GladiusOfTheEverfighter, "Gladius of the Everfighter", "weapon");
      await gladius.additionalActivities[1].overrides.func({ activity: {} });
      expect(gladius.effects.map((hint: any) => hint.name)).toEqual(["Everfighter's Vigor"]);
    } finally {
      packs.get = originalGet;
    }
  });

  it("adds a use to the fighter's Second Wind and Action Surge through an imported enchantment", () => {
    const gladius = named(ItemEnrichers.GladiusOfTheEverfighter, "Gladius of the Everfighter", "weapon");
    expect(names(gladius)).toEqual(["Everfighter's Vigor", "Mutable Form"]);
    // no forms without the system's SRD pack
    expect(gladius.effects.map((hint: any) => hint.name)).toEqual(["Everfighter's Vigor"]);
    expect(gladius.additionalActivities[0].overrides.data.restrictions).toMatchObject({ type: "feat" });
    expect(effect(gladius, "Everfighter's Vigor")).toMatchObject({ type: "enchant", changes: [{ key: "system.uses.max", type: "add" }] });
    const transfer = gladius.override.data.flags.ddbimporter.transferEnchantment;
    expect(transfer.targetItemMatches).toEqual([{ field: "type", value: "feat" }, { field: "system.identifier", value: ["second-wind", "action-surge"] }]);
    expect(transfer.activityId).toBe(gladius.additionalActivities[0].init.id);
  });

  it("strips cold and fire resistance and immunity on a glaive hit", () => {
    const glaive = named(ItemEnrichers.GlaiveOfTheRevenantKing, "Glaive of the Revenant King", "weapon");
    const nullify = effect(glaive, "Energy Nullification");
    expect(nullify.changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.traits.dr.value", "-cold"], ["system.traits.dr.value", "-fire"], ["system.traits.di.value", "-cold"], ["system.traits.di.value", "-fire"],
    ]);
    expect(nullify.options).toMatchObject({ durationSeconds: 6, expiry: "sourceEnd" });
  });

  it("cuts glass under concentration and checks Sleight of Hand to remove the shape", () => {
    const carver = named(ItemEnrichers.GlassCarver, "Glass Carver", "weapon");
    expect(names(carver)).toEqual(["Cut Glass", "Cut Another Line", "Remove the Cutout", "Retrace the Cuts"]);
    expect(carver.additionalActivities[0].overrides.data.duration).toMatchObject({ concentration: true });
    // further lines keep the first cut's concentration rather than restarting it
    expect(carver.additionalActivities[1].overrides.data.duration.concentration).toBeUndefined();
    expect(carver.additionalActivities[2].build.checkOverride).toMatchObject({ ability: "dex", associated: ["slt"] });
  });

  it("limits the gloves' Athletics bonus to grapples and rolls the poison at the end of your turn", () => {
    const gloves = named(ItemEnrichers.GlovesOfAmphibios, "Gloves of Amphibios");
    expect(gloves.activity).toMatchObject({ name: "Toxic Grip", activationType: "special" });
    const [optin, fallback] = gloves.effects;
    expect(optin.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.skill.bonus" });
    expect(optin.ac5eChanges[0].value).toContain("optin; skill.ath; bonus=1");
    expect(fallback).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    const data = { name: "Gloves of Amphibios", effects: [{ name: "Gloves of Amphibios", system: { changes: [{ key: "system.attributes.movement.speeds.climb" }, { key: "system.skills.ath.roll.bonus" }] } }] };
    gloves.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes).toEqual([{ key: "system.attributes.movement.speeds.climb" }]);
  });

  it("heals a proficiency bonus from the gloves of healing", () => {
    const gloves = named(ItemEnrichers.GlovesOfHealing, "Gloves of Healing");
    expect(gloves.type).toBe("heal");
    expect(gloves.activity.data.healing).toMatchObject({ custom: { enabled: true, formula: "@prof" }, types: ["healing"] });
  });

  it("builds the mimicry gloves' four charge properties and casts mage hand at will", async () => {
    const gloves = named(ItemEnrichers.GlovesOfMimicry, "Gloves of Mimicry");
    expect(gloves.stopDefaultActivity).toBe(true);
    expect(names(gloves)).toEqual(["Applaud", "Barrier", "Pinch", "Taunt"]);
    const [, , pinch, taunt] = gloves.additionalActivities;
    expect(pinch.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { damage: { onSave: "half" } } });
    expect(pinch.build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
    expect(taunt.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "16" } });
    expect(taunt.overrides).toMatchObject({ addItemConsume: true, data: { damage: { onSave: "half" } } });
    const taunted = gloves.effects.find((hint: any) => hint.name === "Gloves of Mimicry: Taunted" && hint.ac5eOnly);
    expect(taunted.ac5eChanges[0].value).toBe("opponentId && opponentId !== effectOriginTokenId");
    // the concentration disadvantage comes with half damage too
    expect(gloves.effects.filter((hint: any) => hint.name === "Gloves of Mimicry: Pinched Focus").map((hint: any) => hint.onSave)).toEqual([true, true]);
    const casts = await parsedCasts(ItemEnrichers.GlovesOfMimicry, ["Mage Hand"], { name: "Gloves of Mimicry" });
    expect(casts["Mage Hand"]).toMatchObject({ uses: { max: "" }, consumption: { targets: [] } });
  });

  it("enchants the unarmed strike with badger claws, and once a dawn with the giant badger's might", () => {
    const gloves = named(ItemEnrichers.GlovesOfTheGreatBadger, "Gloves of the Great Badger");
    expect(names(gloves)).toEqual(["Badger Claws", "Might of the Giant Badger"]);
    expect(gloves.additionalActivities.map((activity: any) => activity.overrides.data.restrictions.categories)).toEqual([["natural"], ["natural"]]);
    const claws = effect(gloves, "Badger Claws").changes;
    expect(claws.find((change: any) => change.key === "system.damage.base.custom.formula").value).toBe("1d4 + @mod");
    // a monk's Unarmed Strike carries the Martial Arts die in its own base damage: only the type changes
    const monk = named(ItemEnrichers.GlovesOfTheGreatBadger, "Gloves of the Great Badger");
    Object.defineProperty(monk, "keepsMartialArtsDie", { value: true });
    expect(effect(monk, "Badger Claws").changes.map((change: any) => [change.key, change.value])).toEqual([
      ["name", "{} (Badger Claws)"], ["system.damage.base.types", "slashing"], ["system.damage.base.types", "-bludgeoning"],
    ]);
    expect(effect(gloves, "Might of the Giant Badger: Burrowing").changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.burrow", type: "multiply", value: "2" });
    const might = effect(gloves, "Might of the Giant Badger");
    expect(might).toMatchObject({ magicalBonus: { bonus: "1", mode: "add" }, changes: [{ key: "activities[attack].attack.critical.threshold", value: "19" }] });
    expect(might.data.flags.ddbimporter.effectRiders).toEqual([effect(gloves, "Might of the Giant Badger: Burrowing").data._id]);
    expect(gloves.override.data.flags.ddbimporter.transferEnchantment.activityId).toBe(gloves.additionalActivities[0].init.id);
    expect(gloves.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
  });

  it("keeps the gnashing key, rolling the break chance", () => {
    const key = named(ItemEnrichers.GnashingKey, "Gnashing Key");
    expect(key.activity).toMatchObject({ noConsumeTargets: true, data: { roll: { formula: "1d100" } } });
    expect(key.override.uses).toEqual({ spent: 0, max: "", recovery: [] });
  });

  it("grants the warplate's 50 temporary hit points on a long rest, and its resistance only while they last", () => {
    const plate = named(ItemEnrichers.GodsteelWarplate, "Godsteel Warplate");
    expect(plate.additionalActivities[0].build.activationOverride.type).toBe("longRest");
    expect(plate.additionalActivities[0].overrides.data.healing).toMatchObject({ bonus: "50", types: ["temphp"] });
    const resilience = effect(plate, "Godsteel Warplate: Resilience");
    expect(JSON.parse(resilience.data.system.conditions)).toEqual({ k: "attributes.hp.temp", o: "gt", v: 0 });
    expect(resilience.changes.map((change: any) => change.value)).toEqual(["bludgeoning", "piercing", "slashing", "mgc"]);
  });

  it("lowers the sapper's DC by 2 per repeated save, recovering a step a day", () => {
    const sapper = named(ItemEnrichers.GolemSapper, "Golem Sapper");
    expect(sapper.activity.data.save.dc.formula).toBe("max(10, 18 - (2 * @item.uses.spent))");
    const [repeat] = sapper.additionalActivities;
    expect(repeat.build.saveOverride.dc.formula).toBe("max(10, 16 - (2 * @item.uses.spent))");
    expect(repeat.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(sapper.override.uses).toMatchObject({ max: "4", recovery: [{ period: "day", type: "formula", formula: "1" }] });
    expect(effect(sapper, "Golem Sapper: Stunned")).toMatchObject({ statuses: ["Stunned"], activitiesMatch: ["Place the Sapper", "Repeat Save"], options: { expiry: "sourceStart" } });
  });

  it("makes the owl's feathers a +5 ranged spell attack and casts feather fall on yourself once a dawn", async () => {
    const shroud = named(ItemEnrichers.GreatOwlsShroud, "Great Owl's Shroud");
    expect(shroud.type).toBe("attack");
    expect(shroud.activity.data.attack).toMatchObject({ bonus: "5", flat: true, type: { value: "ranged", classification: "spell" } });
    expect(shroud.activity.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 4, bonus: "3", types: ["force"] });
    expect(shroud.activity.data.visibility).toEqual({ requireMagic: true });
    expect(names(shroud)).toEqual(["Cast Feather Fall", "Feather Fall"]);
    // the fallback has the cast's once-a-dawn use, not the cloak's charges
    expect(shroud.additionalActivities[0].overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(effect(shroud, "Great Owl's Shroud: Feather Range").ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.range", value: "short=30; long=120; item.identifier === 'ddbimporter-self-identifier'" });
    const casts = await parsedCasts(ItemEnrichers.GreatOwlsShroud, ["Feather Fall"], { name: "Great Owl's Shroud" });
    expect(casts["Feather Fall"]).toMatchObject({ activation: { type: "reaction" }, range: { units: "self" }, target: { affects: { type: "self" } } });
  });

  it("scales the bracers' shields, allied attacks and hellish rebuke by the charges spent", async () => {
    const vow = named(ItemEnrichers.GreenKnightsVow, "Green Knight's Vow");
    expect(vow.activity).toMatchObject({ name: "Brace Yourselves!", itemConsumeValue: "2", addScalingMode: "amount", addConsumptionScalingMax: "6" });
    expect(effect(vow, "Green Knight's Vow: Spectral Shield").statuses).toEqual(["coverHalf"]);
    expect(vow.additionalActivities[0].overrides).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "7" });
    const casts = await parsedCasts(ItemEnrichers.GreenKnightsVow, ["Hellish Rebuke"], { name: "Green Knight's Vow" });
    // dnd5e scales a linked cast from the spell's own 1st level: 3rd level is a scaling of 2, so -1 + 2 = 1 charge
    expect(casts["Hellish Rebuke"].consumption).toMatchObject({ targets: [{ type: "itemUses", value: "-1", scaling: { mode: "amount", formula: "1" } }], scaling: { allowed: true, max: "7" } });
    expect(casts["Hellish Rebuke"].spell).toMatchObject({ level: 3, challenge: { save: "15", override: true } });
  });

  it("transfers the reliquary's +3 saves and gives its final sacrifice a single use", async () => {
    const reliquary = named(ItemEnrichers.GuardiansReliquary, "Guardian's Reliquary");
    expect(reliquary.activity).toMatchObject({ name: "Transfer the Blessing", activationType: "bonus" });
    const blessing = effect(reliquary, "Guardian's Reliquary: Saint's Protection");
    expect(blessing.changes).toHaveLength(6);
    expect(blessing.changes[0]).toMatchObject({ key: "system.abilities.str.save.roll.bonus", value: "3" });
    const casts = await parsedCasts(ItemEnrichers.GuardiansReliquary, ["Mass Heal", "True Resurrection", "Remove Curse"], { name: "Guardian's Reliquary" });
    expect(casts["Mass Heal"]).toMatchObject({ uses: { max: "1", recovery: [] }, consumption: { targets: [{ type: "activityUses" }] }, activation: { type: "action" } });
    expect(casts["True Resurrection"].uses.max).toBe("1");
    expect(casts["Remove Curse"].uses).toBeUndefined();
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, H (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", sourceId = 156) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("splatters the quill's ink to blind until the end of the target's next turn", () => {
    const quill = named(ItemEnrichers.HadiyasHandyQuill, "Hadiya's Handy Quill", "weapon");
    expect(names(quill)).toEqual(["Ink Splatter", "Change Ink Color", "Transform"]);
    expect(effect(quill, "Ink Splatter: Blinded")).toMatchObject({ statuses: ["Blinded"], options: { transfer: false, durationSeconds: 6 } });
  });

  it("attacks fiends and undead with the dagger's own range and banishes a fiend on a 20", () => {
    const dagger = named(ItemEnrichers.HeavensEdge, "Heaven's Edge", "weapon");
    dagger.ddbParser.ddbDefinition = { ...dagger.ddbParser.ddbDefinition, range: 20, longRange: 60 };
    const [fiend, banish, resisted] = dagger.additionalActivities;
    expect(fiend.build).toMatchObject({ generateAttack: true, generateRange: false, generateTarget: false });
    expect(fiend.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 4, denomination: 4, types: ["radiant"] }] });
    // the rider reaches whatever the thrown dagger hit
    expect(banish.build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
    // dnd5e's onSave would also blind a fiend that failed, so a success has its own utility
    expect(resisted.init.name).toBe("Banishment Resisted");
    expect(effect(dagger, "Heaven's Edge: Blinded")).toMatchObject({ activityMatch: "Banishment Resisted", options: { transfer: false, expiry: "sourceStart" } });
    expect(effect(dagger, "Heaven's Edge: Blinded").onSave).toBeUndefined();
  });

  it("keeps the martyr's ignore rules, blinds the wearer beyond the armor and makes the backlash free", () => {
    const plate = named(ItemEnrichers.HalfPlateOfTheBlindMartyr, "Half Plate of the Blind Martyr", "armor");
    expect(plate).toBeInstanceOf(ItemEnrichers.IgnoreDamageReduction);
    expect(plate.activity).toMatchObject({ name: "Curse Backlash", noConsumeTargets: true, targetSelf: true });
    expect(plate.itemRule).toMatchObject({ types: "psychic", activity: "Curse Backlash" });
    // applied to the wearer, so unequipping the armor does not suppress the blindness
    expect(names(plate)).toEqual(["Blind Martyr's Curse"]);
    expect(effect(plate, "Blind Martyr's Curse")).toMatchObject({ statuses: ["Blinded"], options: { transfer: false } });
    // the ignore rule rides on the curse rather than on a passive armor effect
    expect(plate.effects.map((hint: any) => hint.name)).toEqual(["Blind Martyr's Curse"]);
    setDnd5e61Features(true);
    try {
      const curse = effect(plate, "Blind Martyr's Curse");
      expect(curse.changes.map((change: any) => change.type)).toEqual(["dnd5e.damage.ignore.resistance", "dnd5e.damage.ignore.immunity"]);
      expect(curse.changes[0]).toMatchObject({ value: "psychic" });
      // scoped to the armor's own backlash: the item identifier (resolved when the item is built) and the activity
      const scope = JSON.stringify(curse.changes[0]);
      expect(scope).toContain("item.identifier");
      expect(scope).toContain("ddbimporter-self-identifier");
      expect(scope).toContain("Curse Backlash");
    } finally {
      setDnd5e61Features(false);
    }
  });

  it("scales the hat's spat-out spell damage by spell level", () => {
    const hat = named(ItemEnrichers.HatOfOsnomnosis, "Hat of Osnomnosis");
    expect(hat.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, types: ["psychic"], scaling: { mode: "whole", number: 1 } });
    expect(hat.activity.data.consumption).toEqual({ targets: [], scaling: { allowed: true, max: "9" } });
  });

  it("casts the coven hat's death-save chill touch at +5, out of the spellbook", async () => {
    const hat = named(ItemEnrichers.HatOfTheSanguineCoven, "Hat of the Sanguine Coven");
    const [atWill, cast] = hat.additionalActivities;
    // the item parse drops DDB's cast once an enricher casts the spell, so the at-will one is built too
    expect(atWill.init.name).toBe("Chill Touch");
    expect(atWill.overrides.noConsumeTargets).toBe(true);
    expect(cast.init.id).not.toBe(atWill.init.id);
    expect(cast.init.name).toBe("Chill Touch (Death Save)");
    expect(cast.build.spellOverride.challenge).toMatchObject({ attack: "5", override: true });
    expect(cast.overrides.data).toMatchObject({ activation: { type: "special" }, range: { value: "30", units: "ft" } });
    const id = itemActivityId("Chill Touch (Death Save)");
    const data = { name: "Hat of the Sanguine Coven", system: { activities: { [id]: { type: "cast", name: "Chill Touch (Death Save)", spell: {} } } } };
    await build(ItemEnrichers.HatOfTheSanguineCoven, { name: data.name, data, ddbParser: { data } }).cleanup();
    expect(data.system.activities[id].spell).toEqual({ spellbook: false });
  });

  it("rolls the axe's extra damage as fire or lightning and its rage burst once a short rest", () => {
    const axe = named(ItemEnrichers.HatredTheWrathfulEdge, "Hatred, the Wrathful Edge", "weapon");
    expect(axe.addAutoAdditionalActivities).toBe(false);
    expect(names(axe)).toEqual(["Wrathful Vigor", "Explosive Rage", "Raging Retribution"]);
    const rage = axe.additionalActivities[1];
    expect(rage.build.damageParts[0]).toMatchObject({ number: 4, denomination: 6, types: ["fire", "lightning"] });
    expect(rage.overrides.data).toMatchObject({ uses: { max: "1", recovery: [{ period: "sr" }] }, duration: { units: "inst" } });
  });

  it("drops the headband's standing Constitution bonus for a once-a-dawn d4", () => {
    const headband = named(ItemEnrichers.HeadbandOfTheSweatless, "Headband of the Sweatless");
    expect(headband.clearAutoEffects).toBe(true);
    expect(headband.activity.data.roll).toMatchObject({ formula: "1d4" });
  });

  it("reduces poison damage by the Constitution modifier and limits animal messenger to snakes", async () => {
    const headdress = named(ItemEnrichers.HeaddressOfTheSerpentKing, "Headdress of the Serpent King");
    expect(headdress.effects[0].changes[0]).toMatchObject({ key: "system.traits.dm.amount.poison", value: "-@abilities.con.mod" });
    const casts = await parsedCasts(ItemEnrichers.HeaddressOfTheSerpentKing, ["Animal Messenger"], { name: "Headdress of the Serpent King" });
    expect(casts["Animal Messenger"].activation).toMatchObject({ type: "action", condition: "Can only target snakes", override: true });
  });

  it("lights the lantern without a duration and marks failed savers with dim light for a minute", () => {
    const lantern = named(ItemEnrichers.HeadhuntersBullseyeLantern, "Headhunter's Bullseye Lantern");
    expect(lantern.activity.data.target).toMatchObject({ affects: { type: "enemy" }, template: { type: "cone", size: "60" } });
    expect(effect(lantern, "Headhunter's Lantern Light").options).toMatchObject({ transfer: false, durationSeconds: null, expiry: null });
    expect(effect(lantern, "Marked")).toMatchObject({ activityMatch: "Marking Burst", options: { transfer: false, durationSeconds: 60 } });
    expect(effect(lantern, "Marked").ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.info", value: "enforceMode=normal; hasTransitDisadvantage; canSee; name=Marked" });
  });

  it("curses on attunement, channels damnation as a spell DC save and summons a devil by challenge rating", () => {
    const heart = named(ItemEnrichers.HeartOfDamnedIntervention, "Heart of Damned Intervention");
    // a cleric: only the cleric's pool is spent by identifier, so the paladin's missing pool raises no warning
    heart.hasClassFeature = ({ className }: { className: string }) => className === "Cleric";
    expect(heart.activity.data.damage.parts[0]).toMatchObject({ number: 15, denomination: 6, types: ["necrotic"] });
    expect(names(heart)).toEqual([
      "Channel Damnation (Cleric)", "Break the Chains (Cleric)",
      "Channel Damnation (Paladin)", "Break the Chains (Paladin)",
      "Searing Chains", "Summon Devil",
    ]);
    const [cleric, clericRepeat, paladin, , , devil] = heart.additionalActivities;
    expect(clericRepeat.build.saveOverride).toMatchObject({ ability: ["cha"], dc: { calculation: "wis" } });
    expect(clericRepeat.overrides).toMatchObject({ noeffect: true, data: { visibility: { identifier: "cleric", level: { min: 2 } } } });
    expect(cleric.build).toMatchObject({ saveOverride: { ability: ["cha"], dc: { calculation: "wis" } }, targetOverride: { template: { type: "radius", size: "10" } } });
    expect(cleric.overrides.data.damage.onSave).toBe("half");
    expect(cleric.build.damageParts[0].custom).toMatchObject({ enabled: true, formula: "1d12 + @classes.cleric.levels" });
    expect(cleric.overrides).toMatchObject({
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:channel-divinity-cleric", value: "1" }],
      data: { visibility: { identifier: "cleric", level: { min: 2 } } },
    });
    expect(paladin.build).toMatchObject({ saveOverride: { dc: { calculation: "cha" } } });
    expect(paladin.build.damageParts[0].custom.formula).toBe("1d12 + @classes.paladin.levels");
    expect(paladin.overrides.additionalConsumptionTargets).toBeUndefined();
    expect(paladin.build.activationOverride.condition).toContain("spend one use of Channel Divinity");
    expect(cleric.build.activationOverride.condition).not.toContain("spend one use");
    expect(effect(heart, "Bound by Hellish Chains").activitiesMatch).toEqual(["Channel Damnation (Cleric)", "Channel Damnation (Paladin)"]);
    expect(devil.overrides.data).toMatchObject({ summon: { mode: "cr" }, profiles: [{ cr: "6", types: ["fiend"] }], uses: { max: "1", recovery: [{ period: "dawn" }] } });
    expect(effect(heart, "Bound by Hellish Chains").changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0.5" });
  });

  it("summons the pendant's twelve skeletons and claims souls for temporary hit points", () => {
    const pendant = named(ItemEnrichers.HeartlessCagePendant, "Heartless Cage Pendant");
    expect(pendant).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(pendant.activity).toMatchObject({ name: "Release the Skeletons", noConsumeTargets: true });
    expect(pendant.profileKeys).toEqual([{ count: "12", name: "SRDCreatureSkeleton2014" }]);
    expect(names(pendant)).toEqual(["Claim the Soul"]);
    expect(pendant.additionalActivities[0].build.healingPart).toMatchObject({ number: 2, denomination: 6, bonus: "25", types: ["temphp"] });
    expect(pendant.override.uses).toMatchObject({ max: "12", recovery: [] });
  });

  it("makes the chalice and the vase wondrous items with their own activities", () => {
    const chalice = named(ItemEnrichers.HeavenlyChalice, "Heavenly Chalice");
    expect(chalice.documentStub).toMatchObject({ documentType: "equipment", systemType: { value: "wondrous" } });
    expect(chalice.additionalActivities[0].overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "day" }] });
    const vase = named(ItemEnrichers.HideawayVase, "Hideaway Vase");
    expect(names(vase)).toEqual(["Remove the Lid", "Leave the Vase", "Hold the Lid Shut", "Change Style"]);
    expect(vase.additionalActivities[2].build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "25" } });
    expect(effect(vase, "Inside the Vase")).toMatchObject({ statuses: ["Blinded"], options: { durationSeconds: 28800 } });
  });

  it("makes the golem armor's haste a bonus action without concentration, with an overheat roll", async () => {
    const armor = named(ItemEnrichers.HeavyGolemArmor, "Heavy Golem Armor");
    expect(armor.additionalActivities[0].overrides.data.roll).toMatchObject({ formula: "1d100" });
    expect(names(armor)).toEqual(["Overheat Chance", "Overheat"]);
    expect(armor.effects[0].changes[0]).toMatchObject({ key: "system.traits.size", value: "med" });
    const casts = await parsedCasts(ItemEnrichers.HeavyGolemArmor, ["Haste"], { name: "Heavy Golem Armor" });
    expect(casts.Haste.activation).toMatchObject({ type: "bonus", override: true });
    expect(casts.Haste.target).toMatchObject({ affects: { type: "self" }, override: true });
    expect(casts.Haste.spell.properties).toContain("concentration");
  });

  it("applies the broken dragon's bane to every save, per ability", () => {
    const helm = named(ItemEnrichers.HelmOfTheBrokenDragon, "Helm of the Broken Dragon");
    expect(helm.stopDefaultActivity).toBe(true);
    // the failed save is the breath weapon's own, so the whispers apply without a second one
    expect(helm.additionalActivities.map((activity: any) => activity.init.type)).toEqual(["utility", "save"]);
    expect(helm.additionalActivities[1].build.saveOverride).toMatchObject({ ability: ["wis"], dc: { calculation: "con" } });
    const whispers = effect(helm, "Maddening Whispers");
    expect(whispers.changes).toHaveLength(11);
    expect(whispers.changes.map((change: any) => change.key)).toContain("system.attributes.death.roll.bonus");
    expect(whispers.changes.map((change: any) => change.key)).toContain("system.abilities.wis.save.roll.bonus");
    expect(helm.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.check.disadvantage", value: "skill.ins" });
  });

  it("rolls one chromatic d6 of the chosen type and scales the Justicars' reaction by charges", () => {
    const chromatic = named(ItemEnrichers.HelmOfTheChromaticDragon, "Helm of the Chromatic Dragon");
    expect(chromatic.activity.data.damage.parts).toHaveLength(1);
    expect(chromatic.activity.data.damage.parts[0].types).toEqual(["acid", "cold", "fire", "lightning", "poison"]);
    const justicars = named(ItemEnrichers.HelmOfTheJusticars, "Helm of the Justicars");
    expect(justicars.activity).toMatchObject({ activationType: "reaction", addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "12" });
    // DDB's effect carries the save Advantage, so only the spell attack Disadvantage is added
    expect(justicars.effects[0].ac5eChanges.map((change: any) => change.value)).toEqual(["actionType.msak || actionType.rsak"]);
    expect(justicars.effects[0].midiChanges.map((change: any) => change.key)).not.toContain("flags.midi-qol.magicResistance.all");
  });

  it("moves the platinum helm's save bonus onto each ability", () => {
    const helm = named(ItemEnrichers.HelmOfThePlatinumDragon, "Helm of the Platinum Dragon");
    expect(helm.effects[0].changes.map((change: any) => change.key)).toContain("system.abilities.con.save.roll.bonus");
    expect(helm.effects[0].changes.map((change: any) => change.key)).toContain("system.attributes.death.roll.bonus");
    const data = {
      name: "Helm of the Platinum Dragon",
      effects: [{ name: "Helm of the Platinum Dragon", system: { changes: [{ key: "system.rolls.ability.save.bonus", value: "1" }, { key: "system.attributes.ac.bonus", value: "1" }] } }],
    };
    helm.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.attributes.ac.bonus"]);
  });

  it("motivates one roll through AC5e and midi opt-ins rather than standing bonuses", () => {
    const whip = named(ItemEnrichers.HedonicMotivator, "Hedonic Motivator", "weapon");
    const motivation = effect(whip, "Hedonic Motivation");
    expect(motivation.changes ?? []).toEqual([]);
    expect(motivation.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.attack.bonus",
      "flags.automated-conditions-5e.check.bonus",
      "flags.automated-conditions-5e.save.bonus",
    ]);
    expect(motivation.ac5eChanges[0].value).toContain("once; optin");
    expect(motivation.midiOptionalChanges[0].data).toMatchObject({ count: "1", "save.all": "1d4 + 2" });
  });

  it("drops the haul's frightened and flying effects", () => {
    expect(named(ItemEnrichers.HoardersHaul, "Hoarder's Haul (Very Rare)").clearAutoEffects).toBe(true);
  });

  it("gives the Book Two horn a war elk and a stampede, and leaves the other book's horn alone", async () => {
    const horn = named(ItemEnrichers.HornOfTheWildHunt, "Horn of the Wild Hunt");
    expect(horn.activity).toMatchObject({ name: "Summon War Elk", itemConsumeValue: "1", data: { creatureSizes: ["lg"], creatureTypes: ["celestial", "fey", "fiend"] } });
    expect(horn.summons.bonuses.hp).toBe("-5");
    expect(horn.profileKeys).toEqual([{ count: "1", name: "SRDCreatureGiantElk2014" }]);
    const stampede = horn.additionalActivities.find((activity: any) => activity.init.name === "Spectral Stampede");
    expect(stampede.build).toMatchObject({ saveOverride: { ability: ["dex"], dc: { formula: "15" } }, targetOverride: { template: { type: "line", size: "60", width: "15" } } });
    expect(effect(horn, "Trampled").statuses).toEqual(["Prone"]);
    const casts = await parsedCasts(ItemEnrichers.HornOfTheWildHunt, ["Find Steed"], { name: "Horn of the Wild Hunt", ddbParser: { ddbDefinition: { sources: [{ sourceId: 156, sourceType: 1 }] } } });
    expect(casts["Find Steed"]).toBeUndefined();

    const other = named(ItemEnrichers.HornOfTheWildHunt, "Horn of the Wild Hunt", "wondrous", 238);
    expect(other.activity).toBeNull();
    expect(other.additionalActivities).toBeNull();
    expect(other.effects).toEqual([]);
  });

  it("splits Hour's slow and Minute's haste between the records, with both on the group record", async () => {
    const hour = named(ItemEnrichers.HourAndMinute, "Hour and Minute (Dagger)", "weapon");
    expect(names(hour)).toEqual(["Hour's Slow", "Locate the Pair", "Tell the Time"]);
    expect(effect(hour, "Hour: Slowed")).toMatchObject({ options: { transfer: false, expiry: "sourceEnd" } });
    const minute = named(ItemEnrichers.HourAndMinute, "Hour and Minute (Shortsword)", "weapon");
    expect(names(minute)).toEqual(["Minute's Haste", "Locate the Pair", "Tell the Time"]);
    expect(effect(minute, "Minute: Hasted")).toMatchObject({ options: { transfer: false, expiry: "sourceStart" } });
    const minuteData = {
      name: "Hour and Minute (Shortsword)",
      effects: [{ name: "Hour and Minute (Shortsword)", system: { changes: [{ key: "system.attributes.ac.bonus", value: "1" }] } }],
    };
    // the pair's +1 AC is one bonus, kept on the dagger
    minute.override.func({ enricher: { data: minuteData } });
    expect(minuteData.effects).toEqual([]);
    const group = named(ItemEnrichers.HourAndMinute, "Hour and Minute");
    expect(group.stopDefaultActivity).toBe(true);
    expect(group.additionalActivities[0].build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
    expect(hour.stopDefaultActivity).toBe(false);
    expect(group.effects.map((hint: any) => hint.name)).toEqual(["Hour: Slowed", "Minute: Hasted"]);
    const casts = await parsedCasts(ItemEnrichers.HourAndMinute, ["Haste"], { name: "Hour and Minute (Dagger)" });
    expect(casts.Haste).toBeUndefined();
  });

  it("casts the hourglass's sleep at 3rd level for 1 charge, scaling to 3, and drops the other activities", async () => {
    const activities: Record<string, { type: string; name: string; consumption?: unknown; spell?: unknown }> = {
      utility: { type: "utility", name: "" },
      cast: { type: "cast", name: "Sleep (Hourglass of Slumber)", consumption: { targets: [] }, spell: { level: 3 } },
    };
    const data = { name: "Hourglass of Slumber", system: { activities } };
    await build(ItemEnrichers.HourglassOfSlumber, { name: data.name, data, ddbParser: { data } }).cleanup();
    expect(Object.keys(data.system.activities)).toEqual(["cast"]);
    expect(activities.cast.consumption).toEqual({
      targets: [{ type: "itemUses", target: "", value: "-1", scaling: { mode: "amount", formula: "1" } }],
      scaling: { allowed: true, max: "3" },
    });
  });

  it("spends the ring's use on the aura and silences failed savers until their next turn", () => {
    const ring = named(ItemEnrichers.HushedRing, "Hushed Ring");
    expect(ring.activity).toMatchObject({ name: "Hushed Save", noConsumeTargets: true });
    expect(ring.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, data: { duration: { value: "1", units: "minute", concentration: true } } });
    expect(effect(ring, "Hushed")).toMatchObject({ statuses: ["Silenced"], options: { expiry: "targetStart" } });
  });

  it("gives each hydra charm benefit its own long rest use", () => {
    const charm = named(ItemEnrichers.HydraCharm, "Hydra Charm");
    expect(charm.activity).toMatchObject({ noConsumeTargets: true, addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "lr" }] } } });
    expect(charm.additionalActivities).toHaveLength(4);
    expect(charm.additionalActivities.every((activity: any) => activity.overrides.data.uses.recovery[0].period === "lr")).toBe(true);
    expect(charm.override.uses).toEqual({ spent: 0, max: "", recovery: [] });
  });

  it("starts the flail at +2 damage and grows heads to +4 and +6", () => {
    const flail = named(ItemEnrichers.HydraFlail, "Hydra Flail", "weapon");
    expect(flail.addAutoAdditionalActivities).toBe(false);
    expect(flail.effects.map((hint: any) => hint.changes[1].value)).toEqual(["4", "6"]);
    const data = { type: "weapon", system: { damage: { base: {} } } };
    flail.override.func({ enricher: { data } });
    expect(data.system.damage.base).toEqual({ bonus: "2" });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, I to K (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("spends one of the silverware's three charges per poisoned dish, with no recovery period", () => {
    const silverware = named(ItemEnrichers.InspectorsSilverware, "Inspector's Silverware");
    expect(silverware.activity).toMatchObject({ name: "Detect Poison", addItemConsume: true });
    expect(silverware.override.uses).toMatchObject({ max: "3", recovery: [] });
  });

  it("enervates at the bard's spell save DC and rolls the inspiration die as the reaction", () => {
    const instrument = named(ItemEnrichers.InstrumentOfRosesAndThorns, "Instrument of Roses and Thorns");
    expect(instrument.stopDefaultActivity).toBe(true);
    expect(names(instrument)).toEqual(["Enervate", "Roll Enervation Dice", "Enervation Backlash", "Unattuned Play"]);
    const [enervate, roll, backlash, unattuned] = instrument.additionalActivities;
    expect(enervate.build.saveOverride).toMatchObject({ ability: ["cha"], dc: { calculation: "cha" } });
    expect(roll.overrides.data.roll.formula).toMatch(/^@scale\.[a-z-]+\.inspiration$/);
    expect(backlash.build.damageParts[0]).toMatchObject({ number: 6, denomination: 6, types: ["necrotic"] });
    expect(unattuned.build).toMatchObject({ saveOverride: { ability: ["con"], dc: { formula: "16" } }, targetOverride: { affects: { type: "self" } } });
    // shown to the unattuned creatures it applies to
    expect(unattuned.overrides.data.visibility).toEqual({ requireMagic: false });
    expect(effect(instrument, "Enervation Die")).toMatchObject({ activityMatch: "Enervate", options: { transfer: false, durationSeconds: 60 } });
  });

  it("bursts the impaler at the weapon's range, or the attack's target on the parent record", () => {
    const javelin = named(ItemEnrichers.IronleafImpaler, "Ironleaf Impaler (Javelin)", "weapon");
    javelin.ddbParser.ddbDefinition = { ...javelin.ddbParser.ddbDefinition, range: 30, longRange: 120 };
    const [shrapnel] = javelin.additionalActivities;
    expect(shrapnel.build).toMatchObject({
      saveOverride: { ability: ["dex"], dc: { formula: "15" } },
      targetOverride: { template: { type: "sphere", size: "10" } },
      rangeOverride: { value: "120", units: "ft" },
    });
    expect(shrapnel.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", data: { damage: { onSave: "half" } } });
    const parent = named(ItemEnrichers.IronleafImpaler, "Ironleaf Impaler", "ammunition");
    expect(parent.stopDefaultActivity).toBe(true);
    expect(parent.additionalActivities[0].build.rangeOverride).toMatchObject({ units: "spec" });
  });

  it("offers the denier's save of the wielder's choice, one per ability", () => {
    const sword = named(ItemEnrichers.JoCatianDenier, "Jo'Catian Denier (Longsword)", "weapon");
    expect(names(sword)).toEqual(["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"].map((label) => `Debilitating Strike (${label})`));
    const [strength, , constitution] = sword.additionalActivities;
    expect(strength.build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "13" } });
    expect(strength.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", noeffect: false });
    // the push has no effect to apply
    expect(constitution.overrides.noeffect).toBe(true);
    expect(sword.effects.map((hint: any) => hint.name)).toEqual(["Strength", "Dexterity", "Intelligence", "Wisdom", "Charisma"].map((label) => `Jo'Catian Denier: ${label}`));
    expect(effect(sword, "Jo'Catian Denier: Strength").changes).toHaveLength(4);
    expect(effect(sword, "Jo'Catian Denier: Strength").options).toMatchObject({ transfer: false, expiry: "targetEnd" });
    expect(effect(sword, "Jo'Catian Denier: Intelligence").ac5eChanges[0].value).toContain("once;");
    expect(effect(sword, "Jo'Catian Denier: Intelligence").daeSpecialDurations).toEqual(["1Attack:msak", "1Attack:rsak"]);
    expect(effect(sword, "Jo'Catian Denier: Wisdom").midiChanges).toHaveLength(1);
    expect(effect(sword, "Jo'Catian Denier: Wisdom").ac5eChanges).toHaveLength(1);
    expect(effect(sword, "Jo'Catian Denier: Charisma").ac5eChanges[0].value).toContain("opponentActorUuid !== effectOriginActor.actorUuid");
  });

  it("rebukes with a 1d6 reduction and one save Disadvantage effect per ability", () => {
    const shield = named(ItemEnrichers.JoCatianRebuker, "Jo'Catian Rebuker", "armor");
    const [rebuke] = shield.additionalActivities;
    expect(rebuke.init.name).toBe("Rebuke");
    expect(rebuke.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", noeffect: false, data: { roll: { formula: "1d6" }, midiProperties: { chooseEffects: true } } });
    expect(shield.effects).toHaveLength(6);
    expect(effect(shield, "Rebuked: Dexterity")).toMatchObject({
      changes: [{ key: "system.abilities.dex.save.roll.mode", value: "-1" }],
      options: { transfer: false, expiry: "targetEnd" },
    });
  });

  it("spends the spoon's dawn use on Seera and gives Tox its own utility", () => {
    const spoon = named(ItemEnrichers.KestrasBentSpoon, "Kestra's Bent Spoon");
    expect(spoon.activity).toMatchObject({ name: "Seera", addItemConsume: true });
    expect(names(spoon)).toEqual(["Tox"]);
  });

  it("spends the monk's pool for a second deflection only when the character has it", () => {
    const blade = named(ItemEnrichers.KiBlade, "Ki Blade", "weapon");
    expect(names(blade)).toEqual(["Strike the Missile", "Deflect Again"]);
    expect(blade.additionalActivities[0].overrides.data.roll).toMatchObject({ formula: "1d10" });
    blade.hasClassFeature = () => false;
    expect(blade.additionalActivities[1].overrides.additionalConsumptionTargets).toBeUndefined();
    expect(blade.additionalActivities[1].build.activationOverride.condition).toContain("spend 1 ki (Focus) point");
    blade.hasClassFeature = ({ featureName }: { featureName: string }) => featureName === "Ki";
    expect(blade.additionalActivities[1].overrides).toMatchObject({
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: "feat:monks-focus", value: "1" }],
    });
  });

  it("strings a nonmagical ranged weapon and adds a weapon-die rider", () => {
    const string = named(ItemEnrichers.KineticBowstring, "Kinetic Bowstring");
    expect(string.type).toBe("enchant");
    expect(string.activity.data.restrictions).toEqual({ type: "weapon", categories: ["simpleR", "martialR"], allowMagical: false });
    const [shot] = string.additionalActivities;
    expect(shot.overrides.data.damage.parts).toMatchObject([{ custom: { enabled: true, formula: "1d@item.damage.base.denomination" }, types: ["piercing", "bludgeoning"] }]);
    expect(shot.overrides.allowCritical).toBe(true);
    const enchant = effect(string, "Kinetic Bowstring");
    expect(enchant.data.flags.ddbimporter.activityRiders).toEqual([shot.init.id]);
  });

  it("enchants the unarmed strike with the band's tentacle lash rider", () => {
    const band = named(ItemEnrichers.KrakenBand, "Kraken Band");
    expect(band.type).toBe("enchant");
    expect(band.activity.data.restrictions).toMatchObject({ type: "weapon", categories: ["natural"] });
    expect(names(band)).toEqual(["Tentacle Lash", "Tentacle Grapple"]);
    const [lash, grapple] = band.additionalActivities;
    expect(lash.init.type).toBe("attack");
    expect(lash.overrides.data.attack.type).toEqual({ value: "melee", classification: "unarmed" });
    expect(lash.overrides.data).toMatchObject({ range: { value: "15", units: "ft" }, damage: { includeBase: true, parts: [{ number: 1, denomination: 6, types: ["acid"] }] } });
    expect(grapple.build.rangeOverride).toMatchObject({ value: "15", units: "ft" });
    expect(effect(band, "Kraken Band").data.flags.ddbimporter.activityRiders).toEqual([lash.init.id]);
    expect(effect(band, "Kraken Band: Tentacle Reach").ac5eChanges[0].value).toBe("reach=15; activity.name === 'Tentacle Lash'");
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, L (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("calls the ghost ship without DDB's template and sends it back by command phrase", () => {
    const anchor = named(ItemEnrichers.LadyPhantasmasMaterialAnchor, "Lady Phantasma's Material Anchor");
    expect(anchor.activity).toMatchObject({ name: "Call the Lady Phantasma", activationType: "action", noTemplate: true });
    expect(names(anchor)).toEqual(["Until the Tides Call Once More"]);
  });

  it("steals a face with a disguise self cast and a Wisdom save against every check", () => {
    const dagger = named(ItemEnrichers.LamianFacestealer, "Lamian Facestealer", "weapon");
    expect(dagger.addAutoAdditionalActivities).toBe(false);
    expect(names(dagger)).toEqual(["Cast Disguise Self", "Disguise Self", "Stolen Face", "See Through the Stolen Face"]);
    expect(dagger.additionalActivities[3].build.checkOverride).toMatchObject({ ability: "int", associated: ["inv"], dc: { formula: "15" } });
    // the dagger's check carries the DC 15, so the cast sets none
    expect(dagger.additionalActivities[1].build.spellOverride.challenge).toMatchObject({ override: false });
    const stolen = dagger.additionalActivities[2];
    expect(stolen.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "15" } });
    const face = effect(dagger, "Lamian Facestealer: Stolen Face");
    expect(face.activityMatch).toBe("Stolen Face");
    // six ability check modes and the Wisdom save mode
    expect(face.changes).toHaveLength(7);
    expect(face.changes.map((change: any) => change.key)).toContain("system.abilities.wis.save.roll.mode");
  });

  it("lashes a caster as a reaction and recovers a spell slot of up to 3rd level from the dusk use", () => {
    const whip = named(ItemEnrichers.LashOfTheSpelldrinker, "Lash of the Spelldrinker", "weapon");
    expect(whip.clearAutoEffects).toBe(true);
    expect(effect(whip, "Lash of the Spelldrinker: Proficiency").changes).toMatchObject([{ key: "system.traits.weaponProf.value", value: "whip" }]);
    expect(names(whip)).toEqual(["Spellcasting Attack", "Spelldrinker Lash", "Spelldrinker Lash (Spellcasting)", "Drink the Spell", "Recover a Spell Slot"]);
    const [spellcasting, lash, lashSpellcasting, drink, recover] = whip.additionalActivities;
    expect(spellcasting.build.attackData).toEqual({ ability: "spellcasting" });
    expect(spellcasting.overrides.data.visibility).toEqual({ requireMagic: true });
    expect(lash.build.activationOverride.type).toBe("reaction");
    expect(lashSpellcasting.build).toMatchObject({ attackData: { ability: "spellcasting" }, activationOverride: { type: "reaction" } });
    expect(drink.build.saveOverride).toMatchObject({ ability: ["int", "wis", "cha"], dc: { calculation: "spellcasting" } });
    expect(recover.overrides).toMatchObject({
      addItemConsume: true,
      addConsumptionScalingMax: "3",
      additionalConsumptionTargets: [{ type: "spellSlots", target: "1", value: "-1", scaling: { mode: "level" } }],
    });
  });

  it("spends the ankh once and destroys it", () => {
    const ankh = named(ItemEnrichers.LifeTetherAnkh, "Life Tether Ankh");
    expect(ankh.activity).toMatchObject({ activationType: "special", addItemConsume: true });
    expect(ankh.override.uses).toMatchObject({ max: "1", recovery: [], autoDestroy: true });
  });

  it("turns a life once with a heal of the user's current hit points", () => {
    const hourglass = named(ItemEnrichers.LifeTurner, "Life Turner");
    expect(hourglass.activity).toMatchObject({ activationType: "reaction", rangeValue: 120, addItemConsume: true });
    expect(hourglass.override.uses).toMatchObject({ max: "1", recovery: [] });
    const [life] = hourglass.additionalActivities;
    expect(life.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "@attributes.hp.value" } });
  });

  it("heals 5 per flower spent and blooms once per dawn for 3 flowers", () => {
    const branch = named(ItemEnrichers.LifesFlowerRestorative, "Life's Flower Restorative");
    expect(branch.override.uses).toMatchObject({ max: "10", recovery: [{ period: "dawn", type: "formula", formula: "1d6 + 4" }] });
    const [flowering, bloom] = branch.additionalActivities;
    expect(flowering.build.healingPart.custom.formula).toBe("min(5 * @scaling, max(0, floor(@attributes.hp.max / 2) - @attributes.hp.value))");
    expect(flowering.overrides).toMatchObject({ itemConsumeValue: "1", addConsumptionScalingMax: "10" });
    expect(bloom.overrides).toMatchObject({ itemConsumeValue: "3", addActivityConsume: true });
  });

  it("sticks a ball of light to the target on a hit or a failed save", async () => {
    const sling = named(ItemEnrichers.LightSling, "Light Sling", "weapon");
    await sling.cleanup();
    // the ball is no ammunition: dnd5e would preselect the first stack
    expect(sling.data.flags.dnd5e.last[sling.additionalActivities[0].init.id].ammunition).toBe("");
    expect(names(sling)).toEqual(["Ball of Light", "Ball of Light: Unwilling Target"]);
    const light = effect(sling, "Light Sling: Ball of Light");
    expect(light.activitiesMatch).toEqual(["Ball of Light", "Ball of Light: Unwilling Target"]);
    expect(light.tokenChanges.map((change: any) => [change.key, change.value])).toEqual([["token.light.bright", "20"], ["token.light.dim", "40"]]);
  });

  it("hovers with a small light and spends the boots' single use on the lightscreen dash", () => {
    const boots = named(ItemEnrichers.LightscreenHoverBoots, "Lightscreen Hover Boots");
    expect(boots.activity).toMatchObject({ name: "Hover", activationType: "bonus" });
    expect(boots.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(effect(boots, "Lightscreen Hover Boots: Lightscreen").options).toMatchObject({ durationSeconds: null, expiry: "turnEnd" });
    expect(effect(boots, "Lightscreen Hover Boots: Hover").options).toMatchObject({ durationSeconds: null, expiry: null });
    expect(boots.additionalActivities[0].overrides.data.duration).toMatchObject({ units: "spec", special: "Until the end of your turn" });
  });

  it("makes the locket's curse save the wearer's own, visible unattuned", () => {
    const locket = named(ItemEnrichers.LocketOfTheStolenHeart, "Locket of the Stolen Heart");
    expect(locket.activity).toMatchObject({ targetType: "self", data: { visibility: { requireMagic: false } } });
  });

  it("spends up to five leaves for the luckleaf's bonus and destroys the stem", () => {
    const leaf = named(ItemEnrichers.Luckleaf, "Luckleaf");
    expect(leaf.activity).toMatchObject({ addItemConsume: true, addConsumptionScalingMax: "5", data: { roll: { formula: "@scaling" } } });
    expect(leaf.override.uses).toMatchObject({ max: "5", autoDestroy: true });
  });

  it("gives the lupine mask AC5e opt-in Advantage on Perception and Animal Handling", () => {
    const mask = named(ItemEnrichers.LupineMask, "Lupine Mask");
    expect(effect(mask, "Lupine Mask").ac5eChanges.map((change: any) => change.value.split(";")[0])).toEqual(["skill.prc", "skill.ani"]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, M (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("telescopes the priest's mace into a quarterstaff", () => {
    const mace = named(ItemEnrichers.MaceOfThePriest, "Mace of the Priest", "weapon");
    expect(names(mace)).toEqual(["Telescoping Haft"]);
    const staff = effect(mace, "Mace of the Priest: Quarterstaff");
    expect(staff).toMatchObject({ type: "enchant", activityMatch: "Telescoping Haft" });
    expect(staff.changes.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["system.type.baseItem", "quarterstaff"],
      ["system.properties", "ver"],
    ]));
  });

  it("lights the pumpkin king's mace for 1d4 fire and frightens on a 20", () => {
    const mace = named(ItemEnrichers.MaceOfThePumpkinKing, "Mace of the Pumpkin King", "weapon");
    expect(names(mace)).toEqual(["Pumpkin Flame", "Frightful Flame"]);
    expect(mace.additionalActivities[1].build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "13" } });
    expect(effect(mace, "Mace of the Pumpkin King: Lit").changes[0].value).toBe("1d4[fire]");
    expect(effect(mace, "Mace of the Pumpkin King: Frightened")).toMatchObject({ statuses: ["Frightened"], options: { expiry: "sourceStart" } });
  });

  it("spends 2 to 4 Hit Dice for the mage eater's extra dice and 5 for its barrier", () => {
    const scythe = named(ItemEnrichers.MageEaterScythe, "Mage Eater Scythe", "weapon");
    expect(names(scythe)).toEqual(["Devour", "Devour Magic", "Spell Barrier"]);
    const [devour, magic, barrier] = scythe.additionalActivities;
    expect(devour.overrides).toMatchObject({
      addConsumptionScalingMax: "3",
      additionalConsumptionTargets: [{ type: "hitDice", value: "2", scaling: { mode: "amount", formula: "1" } }],
    });
    expect(devour.build.damageParts[0]).toMatchObject({ number: 2, denomination: 6, scaling: { mode: "whole", number: 1 } });
    expect(magic.build.damageParts[0]).toMatchObject({ number: 2, denomination: 10 });
    expect(barrier.overrides.additionalConsumptionTargets).toMatchObject([{ type: "hitDice", value: "5" }]);
  });

  it("splits the magebane poison into a plain and a spellcaster dose", () => {
    const poison = named(ItemEnrichers.MagebanePoison, "Magebane Poison", "consumable");
    expect(names(poison)).toEqual(["Ingest", "Ingest (Spellcaster)"]);
    const [plain, caster] = poison.additionalActivities;
    expect(plain.build.damageParts.map((part: any) => part.types[0])).toEqual(["poison"]);
    expect(caster.build.damageParts.map((part: any) => part.types[0])).toEqual(["poison", "psychic"]);
    expect(caster.overrides.data.damage.onSave).toBe("half");
  });

  it("gives the mageplate ring one armor per charge count", () => {
    const ring = named(ItemEnrichers.MageplateRing, "Mageplate Ring");
    expect(names(ring)).toEqual(["Illusory Armor (AC 16)", "Illusory Armor (AC 17)", "Illusory Armor (AC 18)"]);
    expect(ring.additionalActivities.map((activity: any) => activity.overrides.itemConsumeValue)).toEqual(["1", "2", "3"]);
    expect(effect(ring, "Mageplate Ring: Illusory Armor (AC 18)").changes).toMatchObject([{ key: "system.attributes.ac.formulas", value: "18" }]);
  });

  it("disguises with the vanity's 3 uses and carries its own DC 13 check", () => {
    const vanity = named(ItemEnrichers.MagnificentPocketVanity, "Magnificent Pocket Vanity");
    expect(names(vanity)).toEqual(["Cast Disguise Self", "Disguise Self", "Random Appearance", "See Through the Disguise"]);
    expect(vanity.override.uses).toMatchObject({ max: "3", recovery: [] });
    expect(vanity.additionalActivities[3].build.checkOverride).toMatchObject({ ability: "int", associated: ["inv"], dc: { formula: "13" } });
  });

  it("grips with the mandible bident and clamps down on the held creature", () => {
    const bident = named(ItemEnrichers.MandibleBident, "Mandible Bident", "weapon");
    expect(names(bident)).toEqual(["Mandible Grip", "Pry Free", "Clamp Down"]);
    expect(bident.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["str", "dex"], dc: { formula: "13" } });
    expect(effect(bident, "Mandible Bident: Grappled").statuses).toEqual(["Grappled"]);
  });

  it("adds a disabled blanket effect for the mantle's passive Perception", () => {
    const mantle = named(ItemEnrichers.MantleOfSecurity, "Mantle of Security");
    expect(effect(mantle, "Mantle of Security: Blanket")).toMatchObject({
      changes: [{ key: "system.skills.prc.bonuses.passive", value: "3" }],
      options: { disabled: true },
    });
  });

  it("restores a spell slot from the mug by spending Hit Dice equal to its level", () => {
    const mug = named(ItemEnrichers.MatronsMug, "Matron's Mug");
    expect(names(mug)).toEqual(["Fill the Mug", "Recover a Spell Slot"]);
    expect(mug.additionalActivities[1].overrides).toMatchObject({
      addConsumptionScalingMax: "5",
      additionalConsumptionTargets: [
        { type: "spellSlots", value: "-1", scaling: { mode: "level" } },
        { type: "hitDice", value: "1", scaling: { mode: "amount", formula: "1" } },
      ],
    });
  });

  it("builds each mask of the sacred beasts from its own record", async () => {
    const lion = named(ItemEnrichers.MasksOfTheSacredBeasts, "Masks of the Sacred Beasts (Lion)");
    expect(lion.masks).toEqual(["Lion"]);
    expect(names(lion)).toEqual(["Change Masks", "Lion Claws"]);
    expect(lion.additionalActivities[1].overrides.data.restrictions).toMatchObject({ type: "weapon", categories: ["natural"] });
    // above Martial Arts' custom die (priority 10), as Amulet of the Lycanthrope
    expect(effect(lion, "Lion Claws").changes.slice(0, 2).map((change: any) => [change.key, change.value, change.priority])).toEqual([
      ["system.damage.base.custom.enabled", "true", 30],
      ["system.damage.base.custom.formula", "1d6 + @mod", 30],
    ]);
    const mule = named(ItemEnrichers.MasksOfTheSacredBeasts, "Masks of the Sacred Beasts (Mule)");
    expect(names(mule)).toEqual(["Change Masks", "Knock Prone"]);
    expect(effect(mule, "Mule Mask: Powerful Build").changes[0].key).toBe("flags.dnd5e.powerfulBuild");
    const jackal = named(ItemEnrichers.MasksOfTheSacredBeasts, "Masks of the Sacred Beasts (Jackal)");
    expect(names(jackal)).toEqual(["Change Masks", "Deathly Beam", "Raise Mummy", "Dismiss Mummy"]);
    expect(jackal.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk" }] });
    expect(findSRDItemSummon("Masks of the Sacred Beasts (Jackal)")?.profiles).toEqual([{ creature: "Mummy" }]);
    const root = named(ItemEnrichers.MasksOfTheSacredBeasts, "Masks of the Sacred Beasts");
    expect(root.masks).toHaveLength(5);
    expect(names(root)).toContain("Raise Mummy");
    // the summon actors are looked up under the jackal mask's name, which the root does not carry
    vi.stubGlobal("DDBImporter", { lib: { DDBSummonsInterface: { getSRDItemSummons: async ({ ddbParser }: any) => [ddbParser.originalName, ddbParser.is2014] } } });
    try {
      expect(jackal.summonsFunction).toBe(DDBImporter.lib.DDBSummonsInterface.getSRDItemSummons);
      const data = { ddbParser: { originalName: "Masks of the Sacred Beasts", is2014: true }, document: {}, raw: "", text: { value: "", chat: "" } };
      await expect(root.summonsFunction(data)).resolves.toEqual(["Masks of the Sacred Beasts (Jackal)", true]);
    } finally {
      vi.unstubAllGlobals();
    }
    const hawk = named(ItemEnrichers.MasksOfTheSacredBeasts, "Masks of the Sacred Beasts (Hawk)");
    expect(effect(hawk, "Hawk Mask: Long Range").ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.range", value: "noLongDisadvantage" });
  });

  it("caps the stone form at three uses without destroying the signet before it wakes you", () => {
    const signet = named(ItemEnrichers.MedusanSignet, "Medusan Signet");
    expect(signet.override.uses).toMatchObject({ max: "3" });
    expect(signet.override.uses.autoDestroy).toBeFalsy();
    expect(effect(signet, "Medusan Signet: Stone Form").statuses).toEqual(["Petrified"]);
  });

  it("deals 3d4 from Medzo's crossbow without critical dice", () => {
    const crossbow = named(ItemEnrichers.MedzosCrossbow, "Medzo's Crossbow", "weapon");
    expect(effect(crossbow, "Medzo's Crossbow: No Critical Dice").ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.noCritical",
      value: "item.identifier === 'ddbimporter-self-identifier'",
    });
    expect(crossbow.additionalActivities[0].overrides.noeffect).toBe(false);
    crossbow.override.func({ enricher: crossbow });
    expect(crossbow.data.system.damage.base).toMatchObject({ number: 3, denomination: 4 });
    expect(names(crossbow)).toEqual(["Matching Dice", "Jammed"]);
  });

  it("spends the wearer's sorcery points on the meta mantle's options", () => {
    const mantle = named(ItemEnrichers.MetaMantle, "Meta Mantle");
    expect(names(mantle)).toEqual(["Delayed Spell", "Emergency Spell", "Expanded Spell"]);
    expect(mantle.additionalActivities.map((activity: any) => activity.overrides.additionalConsumptionTargets[0].value)).toEqual(["3", "6", "2"]);
    expect(mantle.override.replaceActivityUses).toBe(true);
  });

  it("replaces the monocle's utility with a 3-charge mental assault check", () => {
    const cloak = named(ItemEnrichers.Mimicloak, "Mimicloak");
    expect(cloak.additionalActivities[1].build.targetOverride.affects.type).toBe("creatureOrObject");
    const monocle = named(ItemEnrichers.MindmastersMonocle, "Mindmaster's Monocle");
    expect(monocle.additionalActivities[0].overrides.data.range).toMatchObject({ value: "60", units: "ft" });
    expect(monocle.additionalActivities[0]).toMatchObject({ init: { name: "Mental Assault" }, overrides: { itemConsumeValue: "3" } });
  });

  it("flies the monarch mantle until the end of the turn without a charge", () => {
    const mantle = named(ItemEnrichers.MonarchMantle, "Monarch Mantle");
    expect(mantle.clearAutoEffects).toBe(true);
    const [wings, flourish] = mantle.additionalActivities;
    expect(wings.overrides.addItemConsume).toBe(false);
    expect(flourish.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(effect(mantle, "Monarch Mantle: Butterfly Wings").options).toMatchObject({ durationSeconds: null, expiry: "turnEnd" });

    expect(effect(mantle, "Monarch Mantle: Butterfly Flourish").options).toMatchObject({ durationSeconds: null, expiry: "turnEnd" });
  });

  it("teleports the mistwalker's fog step up to the walking speed", () => {
    const armor = named(ItemEnrichers.MistwalkerArmor, "Mistwalker Armor");
    expect(armor.additionalActivities[0].overrides.data.teleport).toEqual({ override: true, units: "ft", value: "@attributes.movement.walk" });
  });

  it("captures, releases and heals a creature with the monster tamer's sword", () => {
    const sword = named(ItemEnrichers.MonsterTamersSword, "Monster Tamer's Longsword", "weapon");
    expect(names(sword)).toEqual(["Capture", "Release Creature", "Recall Creature", "Restore Captive"]);
    expect(sword.override.uses).toMatchObject({ max: "6", recovery: [{ period: "dawn", formula: "1d4 + 2" }] });
    const restore = sword.additionalActivities[3];
    expect(restore.build.healingPart.custom.formula).toBe("10 * @scaling");
    expect(restore.overrides.addConsumptionScalingMax).toBe("6");
  });

  it("protects a captured creature with the monster tamer's shield", () => {
    const shield = named(ItemEnrichers.MonsterTamersShield, "Monster Tamer's Shield");
    expect(effect(shield, "Monster Tamer's Shield: Tamer's Protection").changes.map((change: any) => change.key))
      .toEqual(["system.attributes.ac.bonus", "system.traits.ci.value"]);
  });

  it("turns the moonstone bracers' polymorph into a wolf transform once per dusk", () => {
    const bracers = named(ItemEnrichers.MoonstoneBracers, "Moonstone Bracers");
    const [wolf] = bracers.additionalActivities;
    expect(wolf.overrides.data.profiles[0].name).toBe("Wolf#17062");
    expect(wolf.overrides.data.settings.keep).toContain("mental");
    expect(wolf.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dusk" }] });
  });

  it("summons a will-o'-wisp beside the ghost candle's blink", () => {
    const candle = named(ItemEnrichers.MourningsteelGhostCandle, "Mourningsteel Ghost Candle");
    expect(names(candle)).toEqual(["Ghostly Stand-In"]);
    expect(findSRDItemSummon("Mourningsteel Ghost Candle")?.profiles).toEqual([{ creature: "Will-o'-Wisp" }]);
  });

  it("poisons and incapacitates with the murk blowgun and swings it as a club", () => {
    const blowgun = named(ItemEnrichers.MurkBlowgun, "Murk Blowgun", "weapon");
    expect(names(blowgun)).toEqual(["Murk Venom", "Club Strike"]);
    expect(effect(blowgun, "Murk Blowgun: Murk Venom").statuses).toEqual(["Poisoned", "Incapacitated"]);
    expect(effect(blowgun, "Murk Blowgun: Murk Venom").data.system.conditions).toBeDefined();
    blowgun.data.system = { activities: {} };
    blowgun.cleanup();
    expect(blowgun.data.flags.dnd5e.last[itemActivityId("Club Strike")]).toEqual({ ammunition: "" });
  });

  it("blooms temporary hit points and withdraws Constitution from myceliaweave", () => {
    const armor = named(ItemEnrichers.MyceliaweaveArmor, "Myceliaweave Leather Armor");
    expect(names(armor)).toEqual(["Fungal Bloom", "Fungal Withdrawal"]);
    expect(armor.additionalActivities[1].overrides.data.visibility).toEqual({ requireMagic: false });
    expect(effect(armor, "Myceliaweave Armor: Fungal Withdrawal").changes[0]).toMatchObject({ key: "system.abilities.con.value", type: "subtract", value: "2>=1" });
  });
});

describe("casts spending the wielder's spell slots", () => {
  it("MonsterHuntersWeapon: hunter's mark on a hit spends a slot of 1st level or higher", async () => {
    const casts = await parsedCasts(ItemEnrichers.MonsterHuntersWeapon, ["Hunter's Mark"]);
    const mark = casts["Hunter's Mark"];
    expect(mark.consumption.targets).toEqual([
      { type: "spellSlots", target: "1", value: "1", scaling: { mode: "level", formula: "" } },
    ]);
    expect(mark.consumption.scaling).toEqual({ allowed: true, max: "" });
    expect(mark.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(mark.activation).toMatchObject({ type: "special", override: true });
    expect(mark.duration).toMatchObject({ value: "1", units: "minute", concentration: false, override: true });
  });

  it("MonsterHuntersWeapon: the cast is visible only to a ranger", async () => {
    const casts = await parsedCasts(ItemEnrichers.MonsterHuntersWeapon, ["Hunter's Mark"]);
    expect(casts["Hunter's Mark"].visibility).toEqual({ identifier: "ranger", level: { min: 1, max: null } });
  });

  it("TomeOfLivingMemories: shrouded spells take 10 minutes; the knowing tome's spend the wizard's slots", async () => {
    const casts = await parsedCasts(ItemEnrichers.TomeOfLivingMemories, ["Identify", "Detect Thoughts", "Guidance"]);
    expect(casts.Identify.activation).toMatchObject({ type: "minute", value: 10, override: true });
    expect(casts.Identify.consumption.targets).toEqual([]);
    expect(casts["Detect Thoughts"].consumption.targets).toEqual([
      { type: "spellSlots", target: "2", value: "1", scaling: { mode: "level", formula: "" } },
    ]);
    expect(casts["Detect Thoughts"].activation).toMatchObject({ type: "action", override: true });
    expect(casts.Guidance.consumption.targets).toEqual([]);
    expect(casts.Guidance.activation.condition).toMatch(/wizard attuned/);
    expect(casts["Detect Thoughts"].spell).toMatchObject({ ability: "int", properties: [], challenge: { save: null, override: false } });
    expect(casts.Identify.spell.ability).toBeUndefined();
    expect(casts["Detect Thoughts"].visibility).toEqual({ requireAttunement: true, identifier: "wizard", level: { min: 1, max: null } });
    expect(casts.Identify.visibility).toBeUndefined();
    // anyone can try a shrouded spell, so attunement is optional
    const data = { name: "Tome of Living Memories", system: { attunement: "required", activities: {} } };
    await build(ItemEnrichers.TomeOfLivingMemories, { data, ddbParser: { data } }).cleanup();
    expect(data.system.attunement).toBe("optional");
  });

  it("TomeOfLivingMemories: the records naming Slkvol say who answers a shrouded spell", async () => {
    const definition = { description: "<p>it is the disembodied voice of Slkvol the broodmother that answers.</p>" };
    const voiced = await parsedCasts(ItemEnrichers.TomeOfLivingMemories, ["Divination"], { ddbParser: { ddbDefinition: definition } });
    expect(voiced.Divination.activation.condition).toMatch(/Slkvol the broodmother answers$/);
    const plain = await parsedCasts(ItemEnrichers.TomeOfLivingMemories, ["Identify"]);
    expect(plain.Identify.activation.condition).not.toMatch(/Slkvol/);
  });

  it("DiamondStaff: tongues is cast on yourself only", async () => {
    const casts = await parsedCasts(ItemEnrichers.DiamondStaff, ["Tongues", "Knock"]);
    expect(casts.Tongues.range).toMatchObject({ units: "self", override: true });
    expect(casts.Tongues.target).toMatchObject({ affects: { type: "self" }, override: true });
    expect(casts.Tongues.activation).toBeUndefined();
    expect(casts.Knock.target).toBeUndefined();
  });
});

describe("item spell pools and rarity casts", () => {
  it("LovesEmbrace: fire shield spends one of the weapon's two dawn uses", async () => {
    const casts = await parsedCasts(ItemEnrichers.LovesEmbrace, ["Fire Shield"]);
    expect(casts["Fire Shield"].consumption.targets).toEqual([
      { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    expect(casts["Fire Shield"].activation.condition).toMatch(/once each day/);
    expect(build(ItemEnrichers.LovesEmbrace, { ddbParser: {} }).override.uses).toMatchObject({ max: "2", recovery: [{ period: "dawn", type: "recoverAll" }] });
  });

  it("Tarrobe: only the legendary robe has 12 charges and the two 5-charge casts", () => {
    const legendary = build(ItemEnrichers.Tarrobe, { ddbParser: { ddbName: "Tarrobe (Legendary)" } });
    expect(legendary.override.uses).toMatchObject({ max: "12", recovery: [{ period: "dawn", type: "formula", formula: "1d8 + 4" }] });
    expect(legendary.additionalActivities.map((activity: any) => [activity.init.name, activity.overrides.itemConsumeValue]))
      .toEqual([["Create or Destroy Water", "2"], ["Bone Cage", "5"], ["Conjure Elemental", "5"]]);
    const rare = build(ItemEnrichers.Tarrobe, { ddbParser: { ddbName: "Tarrobe (Rare)" } });
    expect(rare.override).toBeNull();
    expect(rare.additionalActivities.map((activity: any) => activity.init.name)).toEqual(["Create or Destroy Water"]);
  });
});

describe("InfestedCultistsSkull", () => {
  const PETALS = "<p>The skull contains 7 petals. While holding it, you can use an action to pluck a petal to cast the guiding bolt spell (+5 to hit), dealing necrotic damage instead of radiant.</p>";

  it("replaces the guiding bolt cast with the skull's own necrotic attack spending a petal", async () => {
    const options = { ddbParser: { ddbDefinition: { description: PETALS } } };
    const skull = build(ItemEnrichers.InfestedCultistsSkull, options);
    const [attack] = skull.additionalActivities;
    expect(attack.init.name).toBe("Guiding Bolt");
    expect(attack.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(attack.overrides.data.attack).toMatchObject({ bonus: "5", flat: true });
    expect(attack.build.damageParts[0]).toMatchObject({ number: 4, denomination: 6, types: ["necrotic"] });
    const casts = await parsedCasts(ItemEnrichers.InfestedCultistsSkull, ["Guiding Bolt"], options);
    expect(casts["Guiding Bolt"]).toBeUndefined();
  });

  it("makes the very rare skull's blight spend a petal at DC 16", async () => {
    const description = "<p>While holding it, you can use an action to pluck a petal to cast the blight spell (save DC 16).</p>";
    const options = { ddbParser: { ddbDefinition: { description } } };
    expect(build(ItemEnrichers.InfestedCultistsSkull, options).additionalActivities).toEqual([]);
    const casts = await parsedCasts(ItemEnrichers.InfestedCultistsSkull, ["Blight"], options);
    expect(casts.Blight.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(casts.Blight.spell.challenge).toMatchObject({ save: "16", override: true });
    expect(casts.Blight.activation.condition).toMatch(/last petal destroys the skull/);
  });
});

describe("item casts reshaped from the description", () => {
  it("AstralBracelet: only the casts with a 100+ GP material component keep it", async () => {
    const casts = await parsedCasts(ItemEnrichers.AstralBracelet, ["Identify", "Find Familiar"]);
    casts.Identify.spell.properties = ["vocal", "somatic", "material"];
    casts["Find Familiar"].spell.properties = ["vocal", "somatic", "material"];
    const data = { name: "Astral Bracelet of Knowledge Spells", system: { activities: { a: casts.Identify, b: casts["Find Familiar"] } } };
    await build(ItemEnrichers.AstralBracelet, { data, ddbParser: { data } }).cleanup();
    expect(casts.Identify.spell.properties).toEqual(["vocal", "somatic"]);
    expect(casts["Find Familiar"].spell.properties).toEqual(["vocal", "somatic", "material"]);
  });

  it("OrlassksReach: the petrifying touch is a free touch-range flesh to stone without concentration", async () => {
    const casts = await parsedCasts(ItemEnrichers.OrlassksReach, ["Flesh to Stone", "Dominate Monster"]);
    expect(casts["Flesh to Stone"]).toMatchObject({
      uses: { max: "", recovery: [] },
      consumption: { targets: [] },
      range: { units: "touch", override: true },
      duration: { value: "1", units: "minute", concentration: false, override: true },
    });
    expect(casts["Flesh to Stone"].spell.challenge).toMatchObject({ save: "18", override: true });
    expect(casts["Dominate Monster"].activation.condition).toMatch(/Aberration/);
    const enricher = build(ItemEnrichers.OrlassksReach);
    expect(enricher.stopDefaultActivity).toBe(true);
    const [stone] = enricher.additionalActivities;
    expect(stone.init).toMatchObject({ name: "Stone Speaking", type: "utility" });
    expect(stone.build.activationOverride).toMatchObject({ type: "action", value: 1 });
    expect(stone.overrides.noConsumeTargets).toBe(true);
    expect(stone.overrides.data.target.template).toMatchObject({ type: "radius", size: "30", stationary: true });
  });

  it("MorathScepterOfTheSoulVortex: the skull is one ranged spell attack beside its siphon heal", () => {
    const enricher = build(ItemEnrichers.MorathScepterOfTheSoulVortex, { name: "Morath, Scepter of the Soul Vortex" });
    expect(enricher.type).toBe("attack");
    expect(enricher.activity).toMatchObject({ name: "Phantasmal Skull", rangeValue: 30, removeDamageParts: true, noConsumeTargets: true });
    expect(enricher.activity.damageParts).toHaveLength(1);
    expect(enricher.activity.data.attack).toEqual({ ability: "spellcasting", type: { value: "ranged", classification: "spell" } });
    const names = enricher.additionalActivities.map((activity: any) => activity.init.name);
    expect(names).toEqual(expect.arrayContaining(["Phantasmal Skull: Siphon", "Bestow Greater Curse", "Regain Charge"]));
  });

  it("LuckBlade and WandOfTheAlicorn: the non-casting properties are their own activities", () => {
    const luck = build(ItemEnrichers.LuckBlade, { name: "Luck Blade Rapier" }).additionalActivities
      .find((activity: any) => activity.init.name === "Luck");
    expect(luck.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    const wand = build(ItemEnrichers.WandOfTheAlicorn, { name: "Wand of the Alicorn" });
    expect(wand.activity.name).toBe("Healing Light");
    const names = wand.additionalActivities.map((activity: any) => activity.init.name);
    expect(names).toEqual(expect.arrayContaining(["Sacred Flame", "Create Wings", "Create Wings (Another Creature)"]));
  });

  it("GiantRune: the item keeps no pool beside the properties' own short rest uses", () => {
    expect(build(ItemEnrichers.GiantRune, { name: "Shard of the Ise Rune" }).override.uses).toEqual({ spent: 0, max: "", recovery: [] });
  });

  it("Houseward and ManorKey: the cast alone spends the daily use, with the item's casting time", async () => {
    expect(build(ItemEnrichers.Houseward).stopDefaultActivity).toBe(true);
    expect(build(ItemEnrichers.ManorKey).stopDefaultActivity).toBe(true);
    const ward = await parsedCasts(ItemEnrichers.Houseward, ["Guards and Wards"]);
    expect(ward["Guards and Wards"].activation).toMatchObject({ type: "minute", value: 10, override: true });
    expect(ward["Guards and Wards"].duration).toMatchObject({ value: "24", units: "day", override: true });
    const key = await parsedCasts(ItemEnrichers.ManorKey, ["Mordenkainen's Magnificent Mansion"]);
    expect(key["Mordenkainen's Magnificent Mansion"].activation).toMatchObject({ type: "action", value: 1, override: true });
  });

  it("FamiliarFigurine: the item's action replaces the spell's long casting time", async () => {
    const figurine = await parsedCasts(ItemEnrichers.FamiliarFigurine, ["Find Familiar"]);
    expect(figurine["Find Familiar"].activation).toMatchObject({ type: "action", value: 1, override: true });
  });

  it("WandOfTheAlicorn: find steed is a pegasus summon for a charge and an action, replacing the cast", async () => {
    const wand = build(ItemEnrichers.WandOfTheAlicorn, { name: "Wand of the Alicorn", ddbParser: { originalName: "Wand of the Alicorn" }, is2014: true });
    const steed = wand.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Find Steed (Pegasus)");
    expect(steed.init.type).toBe("summon");
    expect(steed.build.activationOverride).toMatchObject({ type: "action", value: 1 });
    expect(steed.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", profileKeys: [{ count: "1", name: "SRDCreaturePegasus2014" }] });
    expect(steed.overrides.data.creatureTypes).toEqual(["celestial", "fey", "fiend"]);
    expect(wand.generateSummons).toBe(true);
    const casts = await parsedCasts(ItemEnrichers.WandOfTheAlicorn, ["Find Steed", "Guiding Bolt"], { name: "Wand of the Alicorn" });
    expect(casts["Find Steed"]).toBeUndefined();
    expect(casts["Guiding Bolt"].spell.challenge).toMatchObject({ attack: "10" });
    expect(casts["Guiding Bolt"].spell.level).toBe(6);
  });

  it("HearthfireBreastplate: the guilt applies at once, and its save only ends it", () => {
    const plate = build(ItemEnrichers.HearthfireBreastplate);
    expect(plate.activity).toMatchObject({ name: "Dreadful Guilt: Save", noeffect: true });
    const guilt = plate.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Dreadful Guilt");
    expect(guilt.init.type).toBe("utility");
    expect(plate.effects.filter((effect: IDDBEffectHint) => effect.activityMatch === "Dreadful Guilt")).toHaveLength(2);
  });

  it("GorgetOfTheHolySoldier: the sorcerer's and warlock's saves use Charisma, whatever the wearer's main casting ability", () => {
    const gorget = build(ItemEnrichers.GorgetOfTheHolySoldier, { name: "Gorget of the Holy Soldier" });
    for (const name of ["Luminous Soul", "Pact of Veracious Awareness"]) {
      const save = gorget.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);
      expect(save.build.saveOverride?.dc?.calculation ?? save.overrides?.data?.save?.dc?.calculation).toBe("cha");
    }
  });

  it("HearthfireBreastplate and UnderworldAsphodelRegalia: formula uses on the cast", async () => {
    const shield = await parsedCasts(ItemEnrichers.HearthfireBreastplate, ["Shield"]);
    expect(shield.Shield.uses).toEqual({ spent: 0, max: "@prof", recovery: [{ period: "lr", type: "recoverAll" }] });
    expect(shield.Shield.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    const regalia = await parsedCasts(ItemEnrichers.UnderworldAsphodelRegalia, ["Animate Dead", "Sanctuary"]);
    expect(regalia["Animate Dead"].uses).toEqual({ spent: 0, max: "@attributes.spell.mod", recovery: [{ period: "dusk", type: "recoverAll" }] });
    // always on: at will, whatever DDB ships
    expect(regalia.Sanctuary.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(regalia.Sanctuary.consumption.targets).toEqual([]);
  });

  it("GiantRune: each spell property has its own short rest use and the transferred feather fall is ignored", async () => {
    expect(build(ItemEnrichers.GiantRune).override.retainActivityUseSpent).toBe(true);
    expect(build(ItemEnrichers.HearthfireBreastplate).override.retainActivityUseSpent).toBe(true);
    expect(build(ItemEnrichers.UnderworldAsphodelRegalia).override.retainActivityUseSpent).toBe(true);
    const casts = await parsedCasts(ItemEnrichers.GiantRune, ["Levitate", "Sleet Storm"]);
    expect(casts.Levitate.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll" }] });
    expect(casts.Levitate.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(casts.Levitate.activation).toMatchObject({ type: "bonus", value: 1, override: true });
    expect(casts["Sleet Storm"].uses.max).toBe("1");
    expect(casts["Sleet Storm"].activation).toBeUndefined();
    expect(build(ItemEnrichers.GiantRune).ignoredDescriptionSpells).toEqual(["Feather Fall"]);
  });

  it("UnderworldAsphodelRegalia: the sanctuary is on the wearer, against undead", async () => {
    const casts = await parsedCasts(ItemEnrichers.UnderworldAsphodelRegalia, ["Sanctuary"]);
    expect(casts.Sanctuary.range).toMatchObject({ units: "self", override: true });
    expect(casts.Sanctuary.target).toMatchObject({ affects: { type: "self" }, override: true });
    expect(casts.Sanctuary.activation.condition).toMatch(/undead only/);
  });

  it("GatewayRing and HomewardBoots: one cast restored by hand after days, kept across a re-import", async () => {
    const ring = await parsedCasts(ItemEnrichers.GatewayRing, ["Gate"]);
    expect(ring.Gate.uses).toEqual({ spent: 0, max: "1", recovery: [] });
    expect(ring.Gate.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(ring.Gate.activation.condition).toMatch(/10 days/);
    expect(ring.Gate.activation.condition).toMatch(/any plane/);
    expect(ring.Gate.range).toMatchObject({ value: "10", units: "ft", override: true });
    const boots = await parsedCasts(ItemEnrichers.HomewardBoots, ["Teleportation Circle"]);
    expect(boots["Teleportation Circle"].uses).toEqual({ spent: 0, max: "1", recovery: [] });
    expect(boots["Teleportation Circle"].activation.condition).toMatch(/1d3 days/);
    expect(build(ItemEnrichers.GatewayRing).override.retainActivityUseSpent).toBe(true);
    expect(build(ItemEnrichers.HomewardBoots).override.retainActivityUseSpent).toBe(true);
  });

  it("LuckBlade: three charges never regained, wish spends one beside its dawn use", async () => {
    expect(build(ItemEnrichers.LuckBlade).override.uses).toMatchObject({ max: "3", recovery: [], autoDestroy: false });
    const activities: Record<string, any> = {
      wish: {
        type: "cast",
        name: "Wish (Luck Blade Longsword)",
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
        consumption: { targets: [{ type: "activityUses", target: "", value: "1", scaling: {} }] },
        spell: { uuid: "x", challenge: {} },
      },
    };
    const data = { name: "Luck Blade Longsword", system: { activities } };
    await build(ItemEnrichers.LuckBlade, { data, ddbParser: { data } }).cleanup();
    expect(activities.wish.consumption.targets).toEqual([
      { type: "activityUses", target: "", value: "1", scaling: {} },
      { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
    ]);
    expect(activities.wish.uses.max).toBe("1");
  });

  it("StormsEyeShield: the reaction thunderwave and a hand-restored augury ritual", async () => {
    const casts = await parsedCasts(ItemEnrichers.StormsEyeShield, ["Thunderwave", "Augury"]);
    expect(casts.Augury.uses).toEqual({ spent: 0, max: "1", recovery: [] });
    expect(casts.Augury.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(casts.Augury.activation).toMatchObject({ type: "minute", value: 1, override: true });
    expect(casts.Thunderwave.activation).toMatchObject({ type: "reaction", override: true });
    expect(casts.Thunderwave.uses).toBeUndefined();
    expect(build(ItemEnrichers.StormsEyeShield).override.retainActivityUseSpent).toBe(true);
  });

  it("HomewardBoots: drawing the circle is a named utility beside the limited teleport", async () => {
    const activities: Record<string, any> = {
      utility: { type: "utility", name: "", consumption: { targets: [] } },
      cast: { type: "cast", name: "Teleportation Circle (Homeward Boots)", consumption: { targets: [] }, spell: { uuid: "x", challenge: {} } },
    };
    const data = { name: "Homeward Boots", system: { activities } };
    await build(ItemEnrichers.HomewardBoots, { data, ddbParser: { data } }).cleanup();
    expect(activities.utility.name).toBe("Draw Home Circle");
    expect(activities.utility.uses).toBeUndefined();
    expect(activities.cast.uses.max).toBe("1");
  });

  it("MorathScepterOfTheSoulVortex: the curse's magic jar is no cast", () => {
    expect(build(ItemEnrichers.MorathScepterOfTheSoulVortex).ignoredDescriptionSpells).toEqual(["Magic Jar"]);
  });

  it("ProtectiveVerses: locking the book is no arcane lock cast", () => {
    expect(build(ItemEnrichers.ProtectiveVerses).ignoredDescriptionSpells).toEqual(["Arcane Lock"]);
  });

  it("OilOfSlipperiness: both uses last 8 hours, coating takes 10 minutes", async () => {
    const casts = await parsedCasts(ItemEnrichers.OilOfSlipperiness, ["Freedom of Movement", "Grease"]);
    expect(casts["Freedom of Movement"].activation).toMatchObject({ type: "minute", value: 10, override: true });
    expect(casts.Grease.activation).toMatchObject({ type: "action", override: true });
    for (const cast of Object.values(casts)) expect(cast.duration).toMatchObject({ value: "8", units: "hour", concentration: false, override: true });
  });

  it("RobeOfStars: six stars, 1d6 back at dusk, each a magic missile; the Astral Plane trip is free", async () => {
    const robe = build(ItemEnrichers.RobeOfStars);
    expect(robe.override.uses).toMatchObject({ max: "6", recovery: [{ period: "dusk", type: "formula", formula: "1d6" }] });
    expect(robe.activity).toMatchObject({ name: "Enter/Exit Astral Plane", activationType: "action", noConsumeTargets: true });
    const casts = await parsedCasts(ItemEnrichers.RobeOfStars, ["Magic Missile"]);
    expect(casts["Magic Missile"].consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
  });

  it("OilOfSlipperiness: both casts spend the vial, even when DDB ships one with no cost", async () => {
    const casts = await parsedCasts(ItemEnrichers.OilOfSlipperiness, ["Freedom of Movement", "Grease"]);
    for (const cast of Object.values(casts)) {
      expect(cast.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    }
  });

  it("OilOfSlipperiness: drops the parse's own activity only when both casts are there", async () => {
    const parsed = async (spells: string[]) => {
      const activities: Record<string, any> = {
        apply: { type: "utility", name: "Apply" },
        ...Object.fromEntries(spells.map((spell, index) => [`cast${index}`, { type: "cast", name: `${spell} (Test Item)`, consumption: { targets: [] }, spell: { uuid: `Compendium.test.spells.Item.cast${index}` } }])),
      };
      const data = { name: "Oil of Slipperiness", system: { activities } };
      await build(ItemEnrichers.OilOfSlipperiness, { data, ddbParser: { data } }).cleanup();
      return Object.keys(activities);
    };
    expect(await parsed(["Freedom of Movement", "Grease"])).toEqual(["cast0", "cast1"]);
    expect(await parsed(["Grease"])).toEqual(["apply", "cast0"]);
  });

  describe("HelmOfTelepathy", () => {
    const itemUse = () => ({ consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }] } });
    const helm = async (is2014: boolean, spells: string[]) => {
      const activities: Record<string, any> = {
        use: { type: "utility", name: "", ...itemUse() },
        ...Object.fromEntries(spells.map((spell, index) => [`cast${index}`, { type: "cast", name: `${spell} (Test Item)`, ...itemUse(), spell: { challenge: {} } }])),
      };
      const data = { name: "Helm of Telepathy", system: { uses: { spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] }, activities } };
      await build(ItemEnrichers.HelmOfTelepathy, { is2014, data, ddbParser: { data } }).cleanup();
      return data.system;
    };

    it("2014: detect thoughts at will, suggestion once per dawn carrying the spent pool, and no item uses", async () => {
      const system = await helm(true, ["Detect Thoughts", "Suggestion"]);
      expect(Object.keys(system.activities)).toEqual(["cast0", "cast1"]);
      expect(system.activities.cast0.consumption.targets).toEqual([]);
      expect(system.activities.cast0.uses).toEqual({ spent: 0, max: "", recovery: [] });
      expect(system.activities.cast1.uses).toEqual({ spent: 1, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
      expect(system.activities.cast1.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
      for (const cast of [system.activities.cast0, system.activities.cast1]) expect(cast.spell.challenge).toMatchObject({ save: "13", override: true });
      expect(system.uses).toEqual({ spent: 0, max: "", recovery: [] });
    });

    it("2024: each spell once per dawn on its own, and no item uses", async () => {
      const system = await helm(false, ["Detect Thoughts", "Suggestion"]);
      expect(Object.keys(system.activities)).toEqual(["cast0", "cast1"]);
      for (const cast of [system.activities.cast0, system.activities.cast1]) {
        expect(cast.uses).toEqual({ spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
      }
      expect(system.uses).toEqual({ spent: 0, max: "", recovery: [] });
    });

    it("keeps DDB's pool and activity when neither cast was built", async () => {
      const system = await helm(true, []);
      expect(Object.keys(system.activities)).toEqual(["use"]);
      expect(system.uses.max).toBe("1");
    });
  });

  describe("PotionOfAnimalFriendship", () => {
    const potion = async (is2014: boolean, spells: string[]) => {
      const activities: Record<string, any> = {
        drink: { type: "utility", name: "Drink", consumption: { targets: [] } },
        ...Object.fromEntries(spells.map((spell, index) => [`cast${index}`, { type: "cast", name: `${spell} (Test Item)`, consumption: { targets: [] }, spell: { challenge: {} } }])),
      };
      const data = { name: "Potion of Animal Friendship", system: { activities } };
      await build(ItemEnrichers.PotionOfAnimalFriendship, { is2014, data, ddbParser: { data } }).cleanup();
      return activities;
    };

    it("2014: one action cast at DC 13 that spends the potion, its charm lasting an hour", async () => {
      const activities = await potion(true, ["Animal Friendship"]);
      expect(Object.keys(activities)).toEqual(["cast0"]);
      expect(activities.cast0.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
      expect(activities.cast0.activation).toMatchObject({ type: "action", value: 1, override: true });
      expect(activities.cast0.duration).toMatchObject({ value: "1", units: "hour", concentration: false, override: true });
      expect(activities.cast0.spell.challenge).toMatchObject({ save: "13", override: true });
    });

    it("keeps the drink without a cast, and leaves the 2024 potion's parsed cast alone", async () => {
      expect(Object.keys(await potion(true, []))).toEqual(["drink"]);
      const modern = await potion(false, ["Animal Friendship"]);
      expect(Object.keys(modern)).toEqual(["drink", "cast0"]);
      expect(modern.cast0.duration).toBeUndefined();
    });
  });

  it("HelmOfBrilliance: each gem spell has its own uses, capped at the most its gems can roll", async () => {
    const casts = await parsedCasts(ItemEnrichers.HelmOfBrilliance, ["Fireball", "Prismatic Spray"]);
    expect(casts.Fireball.uses).toEqual({ spent: 0, max: "30", recovery: [] });
    expect(casts.Fireball.consumption.targets).toEqual([{ type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
    expect(casts.Fireball.activation.condition).toMatch(/3d10 fire opals/);
    expect(casts["Prismatic Spray"].uses.max).toBe("10");
    expect(casts["Prismatic Spray"].spell.challenge).toMatchObject({ save: "18", override: true });
  });
});

describe("Jack's item rulings, second round (2026-12-05)", () => {
  const names = (enricher: any): string[] => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);

  it("ScrollOfTheJester: reading it is a self-enchant giving the scroll a use per jester, its activities riders", () => {
    const scroll = build(ItemEnrichers.ScrollOfTheJester, { name: "Scroll of the Jester" });
    const spells = ItemEnrichers.ScrollOfTheJester.JESTER_SPELLS.map(([spell]) => spell);
    expect(names(scroll)).toEqual(["Cast", "Enthrall", "Place Jester", "Jester Swap", "Jester Swap (Reaction)", ...spells]);
    expect(spells).not.toContain("Enthrall");

    const [cast, enthrall, place, swap, reaction] = scroll.additionalActivities;
    expect(cast.init.type).toBe("enchant");
    expect(cast.overrides.data.enchant.self).toBe(true);
    expect(cast.overrides.data.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    expect(enthrall.init.type).toBe("save");
    expect(enthrall.build.saveOverride ?? enthrall.overrides.data.save).toBeDefined();
    expect(place.init.type).toBe("summon");
    expect(place.overrides.noConsumeTargets).toBe(true);
    expect(place.overrides.profileKeys).toEqual([{ count: 1, name: "IllusionaryDuplicate" }]);
    expect([swap.init.type, reaction.init.type]).toEqual(["teleport", "teleport"]);

    const enchant = scroll.effects.find((effect: IDDBEffectHint) => effect.type === "enchant");
    expect(enchant.changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "system.uses.max", value: `${ItemEnrichers.ScrollOfTheJester.JESTERS}` }),
    ]));
    expect(ItemEnrichers.ScrollOfTheJester.JESTERS).toBe(9);
    // every activity but Cast only exists while the jesters do
    const riderIds = scroll.additionalActivities.slice(1).map((activity: IDDBAdditionalActivity) => activity.init?.id);
    expect(enchant.data.flags.ddbimporter.activityRiders.sort()).toEqual(riderIds.sort());
  });

  it("ScrollOfTheJester: each spell spends its jesters at DC 15 without concentration", () => {
    const scroll = build(ItemEnrichers.ScrollOfTheJester, { name: "Scroll of the Jester" });
    const confusion = scroll.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Confusion");
    expect(confusion.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "4" });
    expect(confusion.build.spellOverride.challenge).toMatchObject({ save: "15", override: true });
    expect(confusion.build.spellOverride.properties).toContain("concentration");
  });

  it("GorgetOfTheHolySoldier: one enchant profile per class, from character level 10, carrying its effect and activities", () => {
    const gorget = build(ItemEnrichers.GorgetOfTheHolySoldier, { name: "Gorget of the Holy Soldier" });
    expect(names(gorget)[0]).toBe("Holy Soldier Property");
    const profiles = gorget.effects.filter((effect: IDDBEffectHint) => effect.type === "enchant");
    expect(profiles).toHaveLength(12);
    for (const profile of profiles) {
      expect(profile.activityMatch).toBe("Holy Soldier Property");
      expect(profile.data.flags.ddbimporter.effectIdLevel).toEqual({ min: 10, max: null });
      expect(profile.data.flags.ddbimporter.effectRiders).toHaveLength(1);
    }
    const cleric = profiles.find((profile: IDDBEffectHint) => profile.name?.endsWith(": Cleric"));
    const clericCasts = cleric.data.flags.ddbimporter.activityRiders;
    expect(clericCasts.length).toBeGreaterThan(0);
    // the prepared spells are casts on the wearer's slots, in the spellbook
    const raiseDead = gorget.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Raise Dead");
    expect(clericCasts).toContain(raiseDead.init.id);
    expect(raiseDead.overrides).toMatchObject({ addSpellSlotConsume: true, spellSlotConsumeTarget: "5" });
    expect(raiseDead.build.spellOverride.spellbook).toBe(true);
  });

  it("WandOfWonder: the creature result summons the table's rhinoceros, elephant or rat, not under your control", () => {
    const wand = (is2014: boolean) => build(ItemEnrichers.WandOfWonder, { name: "Wand of Wonder", ddbParser: { originalName: "Wand of Wonder" }, is2014 });
    const creature = (is2014: boolean) => wand(is2014).creatureResult();
    expect(creature(false).init.name).toBe("Creature Appears");
    expect(creature(false).overrides.profileKeys.map((key: any) => key.name))
      .toEqual(["SRDCreatureRhinoceros2024", "SRDCreatureElephant2024", "SRDCreatureRat2024"]);
    expect(creature(false).overrides.summons.match.disposition).toBe(false);
    expect(creature(true).init.name).toBe("Animal Appears");
    expect(creature(true).overrides.profileKeys[0].name).toBe("SRDCreatureRhinoceros2014");
    expect(wand(false).generateSummons).toBe(true);
  });

  it("EyeOfVecna: the pair's passives are a switched-off effect for the bearer of both", () => {
    for (const is2014 of [false, true]) {
      const together = build(ItemEnrichers.EyeOfVecna, { name: "Eye of Vecna", is2014 }).effects
        .find((effect: IDDBEffectHint) => effect.name === "Eye and Hand Together");
      expect(together.options).toMatchObject({ transfer: true, disabled: true });
      expect(together.changes.length).toBeGreaterThan(0);
    }
  });

  it("EyeAndHandOfVecna: Regeneration is a turn start on the pair, special on the eye alone", () => {
    const paired = ItemEnrichers.EyeAndHandOfVecna.regeneration();
    expect(paired.overrides?.activationType).toBe("turnStart");
    const alone = ItemEnrichers.EyeAndHandOfVecna.regeneration("While attuned to both");
    expect(alone.overrides?.activationType).toBe("special");
    expect(alone.overrides?.activationCondition).toContain("While attuned to both");
  });

  it("GiantRune: Icy Mantle and Hold Ground apply their effects instead of carrying them on the holder", () => {
    const shard = build(ItemEnrichers.GiantRune, { name: "Shard of the Ise Rune" });
    expect(shard.effects.find((effect: IDDBEffectHint) => effect.name === "Icy Mantle").options.transfer).toBe(false);
    const orb = build(ItemEnrichers.GiantRune, { name: "Orb of the Stein Rune" });
    expect(names(orb)).toEqual(["Indomitable Stand: Hold Ground"]);
    expect(orb.effects[0]).toMatchObject({ activityMatch: "Indomitable Stand: Hold Ground", options: { transfer: false } });
  });

  it("GorgetOfTheHolySoldier: prepared and learned spells keep their components; the quick Raise Dead drops the material", async () => {
    const castNames = ["Raise Dead", "Raise Dead (Action)", "Guiding Bolt", "Invisibility"];
    const activities: Record<string, any> = Object.fromEntries(castNames.map((name) => [
      itemCastId(name),
      { type: "cast", name, spell: { properties: ["vocal", "somatic", "material"] } },
    ]));
    const data = { name: "Gorget of the Holy Soldier", system: { activities } };
    await build(ItemEnrichers.GorgetOfTheHolySoldier, { name: data.name, data, ddbParser: { data } }).cleanup();
    expect(activities[itemCastId("Raise Dead")].spell.properties).toEqual([]);
    expect(activities[itemCastId("Raise Dead (Action)")].spell.properties).toEqual(["material"]);
    expect(activities[itemCastId("Guiding Bolt")].spell.properties).toEqual([]);
    // cast from the gorget, as any item cast
    expect(activities[itemCastId("Invisibility")].spell.properties).toEqual(["vocal", "somatic", "material"]);
  });

  it("GorgetOfTheHolySoldier: without the wearer's pool feature the cost stays in the condition, so no rider warns of a missing target", () => {
    const gorget = build(ItemEnrichers.GorgetOfTheHolySoldier, { name: "Gorget of the Holy Soldier" });
    const caress = gorget.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Caress of Life");
    expect(caress.overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false });
    expect(caress.overrides.itemConsumeTargetName).toBeUndefined();
    expect(caress.build.activationOverride.condition).toMatch(/Lay on Hands pool/);
  });

  it("GorgetOfTheHolySoldier: a paladin's Lay on Hands pool pays, under either of DDB's spellings", () => {
    for (const featureName of ["Lay on Hands", "Lay On Hands"]) {
      const ddbData = {
        character: {
          classes: [{ level: 10, definition: { name: "Paladin" }, classFeatures: [{ definition: { name: featureName, requiredLevel: 1 } }] }],
        },
      };
      const gorget = build(ItemEnrichers.GorgetOfTheHolySoldier, { name: "Gorget of the Holy Soldier", ddbParser: { ddbData, isMuncher: false } });
      const caress = gorget.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Caress of Life");
      expect(caress.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "10", itemConsumeTargetName: "feat:lay-on-hands" });
      // no sorcerer levels, so the sorcery point costs stay in the conditions
      const bolt = gorget.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Guiding Bolt (Sorcery Points)");
      expect(bolt.overrides.addItemConsume).toBe(false);
    }
  });

  it("MorathScepterOfTheSoulVortex: the skull adds proficiency and needs attunement", () => {
    const morath = build(ItemEnrichers.MorathScepterOfTheSoulVortex);
    expect(morath.override.data.system.proficient).toBe(1);
    expect(morath.activity.data.visibility).toEqual({ requireMagic: true });
  });

  it("WandOfWonder: the invisibility result is on the wielder", async () => {
    const casts = await parsedCasts(ItemEnrichers.WandOfWonder, ["Invisibility", "Polymorph"], { name: "Wand of Wonder" });
    expect(casts.Invisibility.range).toMatchObject({ units: "self", override: true });
    expect(casts.Invisibility.target.affects.type).toBe("self");
    expect(casts.Polymorph.activation.condition).toMatch(/Black Bear/);
  });

  it("WandOfWonder: the spell results are Use Wand results, kept out of the spellbook", async () => {
    const casts = await parsedCasts(ItemEnrichers.WandOfWonder, ["Fireball", "Invisibility", "Polymorph"], { name: "Wand of Wonder" });
    for (const cast of Object.values(casts)) {
      expect(cast.spell?.spellbook).toBe(false);
      expect(cast.activation).toMatchObject({ type: "special", override: true });
      expect(cast.activation?.condition).toMatch(/Use Wand result/);
    }
  });

  it("LightseersGaze: Calming Words reaches a creature that hears you", () => {
    expect(build(ItemEnrichers.LightseersGaze).activity.data.range).toMatchObject({ units: "spec", override: true });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, N and O (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("starts the nightmare flask empty and gains a nightmare as a negative spend", () => {
    const flask = named(ItemEnrichers.NightmareFlask, "Nightmare Flask");
    expect(names(flask)).toEqual(["Throw Flask", "Nightmare Torment", "Dream Ward", "Nightmare Check", "Collect Nightmare"]);
    expect(flask.override.uses).toMatchObject({ max: "10", spent: 10 });
    const [thrown, , ward, check, collect] = flask.additionalActivities;
    // the d4 spends nothing: only a 1 calls for the gain
    expect(check.overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false });
    expect(check.overrides.data.roll).toMatchObject({ formula: "1d4" });
    expect(check.build.activationOverride.type).toBe("longRest");
    expect(thrown.build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "13" } });
    expect(ward.build.damageParts[0].custom).toMatchObject({ enabled: true, formula: "(@item.uses.value)d10" });
    expect(collect.overrides).toMatchObject({ noConsumeTargets: false, additionalConsumptionTargets: [{ type: "itemUses", value: "-min(1, @item.uses.spent)" }] });
    expect(effect(flask, "Nightmare Flask: Asleep")).toMatchObject({ statuses: ["Unconscious"], activityMatch: "Throw Flask" });
  });

  it("enchants the nightstalker armor's unarmed strikes with cold", () => {
    const armor = named(ItemEnrichers.NightstalkersArmorOfTheNortheasternWind, "Nightstalker's Armor of the Northeastern Wind");
    expect(names(armor)).toContain("Freezing Fog Strikes");
    const enchant = armor.effects.find((candidate: any) => candidate.type === "enchant");
    expect(enchant.changes.map((change: any) => [change.key, change.value])).toEqual(expect.arrayContaining([
      ["system.damage.base.custom.formula", "1d6 + @mod"],
      ["system.damage.base.types", "cold"],
      ["system.damage.base.types", "-bludgeoning"],
    ]));
  });

  it("leaps the novanite armor 30 feet with its wake and blocked arrival", () => {
    const armor = named(ItemEnrichers.NovaniteArmor, "Novanite Chain Mail");
    expect(names(armor)).toEqual(["Astral Leap", "Planar Wake", "Occupied Arrival"]);
    expect(armor.additionalActivities[0].overrides.data.teleport).toEqual({ override: true, units: "ft", value: "30" });
    expect(armor.additionalActivities[1].build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "15" } });
    expect(armor.override.uses).toMatchObject({ max: "1", recovery: [] });
  });

  it("splits the iced tea's sips by table and gates the very rare spellcasting bonuses", () => {
    const common = named(ItemEnrichers.OrosteadIcedTea, "Orostead Iced Tea (Common)", "consumable");
    expect(names(common)).toEqual(["Sip (Common)"]);
    expect(common.effects).toEqual([]);
    const rare = named(ItemEnrichers.OrosteadIcedTea, "Orostead Iced Tea (Very Rare)", "consumable");
    expect(names(rare)).toEqual(["Sip (Very Rare)", "Refreshing Vigor", "Spell Slot Recovery", "Fireball"]);
    expect(rare.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "10", autoDestroy: false } });
    expect(rare.additionalActivities[1].overrides.data.duration).toMatchObject({ units: "inst" });
    expect(rare.additionalActivities[3].build.spellOverride).toMatchObject({ level: 6, challenge: { save: "16" } });
    const wisdom = effect(rare, "Orostead Iced Tea: Wisdom (5)");
    expect(wisdom.changes.find((change: any) => change.key === "system.bonuses.spell.dc")).toMatchObject({
      value: "2",
      conditions: JSON.stringify({ k: "attributes.spellcasting", o: "exact", v: "wis" }),
    });
    const strength = effect(rare, "Orostead Iced Tea: Strength (1)");
    expect(strength.changes.map((change: any) => change.key)).toEqual(expect.arrayContaining([
      "system.abilities.str.check.roll.bonus",
      "system.abilities.str.save.roll.bonus",
    ]));
    expect(names(named(ItemEnrichers.OrosteadIcedTea, "Orostead Iced Tea", "consumable"))).toHaveLength(5);
  });

  it("scales the spade's excavation from its eight daily cubes", () => {
    const spade = named(ItemEnrichers.OverseersSpade, "Overseer's Spade");
    expect(spade.activity).toMatchObject({ addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "min(8, @item.uses.value)" });
    expect(spade.activity.data.target.template).toMatchObject({ type: "cube", size: "5", count: "@scaling", contiguous: true });
    expect(spade.override.uses).toMatchObject({ max: "8", recovery: [{ period: "day" }] });
  });

  it("spends the owlbear armor's dawn use on a failed Constitution save", () => {
    const armor = named(ItemEnrichers.OwlbearLeatherArmor, "Owlbear Leather Armor");
    expect(names(armor)).toEqual(["Owlbear Tenacity"]);
    expect(armor.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("gates Nimbus's variant properties by level and summons its roc at 20th-level ranger", () => {
    const staff = named(ItemEnrichers.NimbusFirstStaffOfTheThunderbirds, "Nimbus, First Staff of the Thunderbirds", "weapon");
    expect(staff).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(names(staff)).toEqual(["Gale Strike", "Gale Strike (d8)", "Gale Strike (d10)", "Storm Strike", "Wind Spirits", "Summon Roc"]);
    // DDB parses the staff's own attack as a spell attack
    expect(staff.activity.data).toMatchObject({ attack: { type: { value: "melee", classification: "weapon" } }, damage: { includeBase: true, parts: [] } });
    const [gale, galeD8, galeD10] = staff.additionalActivities;
    expect(gale.overrides.data.visibility).toEqual({ requireMagic: true });
    // the staff's +1 reaches damage only on a base part
    expect(gale.overrides.data.damage.parts[0].bonus).toBe("@mod + @item.magicalBonus");
    expect(staff.override).toEqual({ retainActivityUseSpent: ["Summon Roc"] });
    expect(galeD8.overrides.data).toMatchObject({ damage: { parts: [{ denomination: 8 }] }, visibility: { level: { min: 9, max: 16 } } });
    expect(galeD10.overrides.data).toMatchObject({ damage: { parts: [{ denomination: 10 }] }, visibility: { level: { min: 17, max: null } } });
    const roc = staff.additionalActivities[5];
    expect(roc.build.activationOverride).toMatchObject({ type: "hour", value: 8 });
    expect(roc.overrides).toMatchObject({
      noConsumeTargets: true,
      addActivityConsume: true,
      data: { uses: { max: "1", recovery: [] }, visibility: { identifier: "ranger", level: { min: 20 } } },
    });
    expect(staff.additionalActivities[3].overrides.data.visibility.level).toEqual({ min: 9, max: null });
    expect(findSRDItemSummon("Nimbus, First Staff of the Thunderbirds")).toMatchObject({ activationType: "hour", activationValue: 8, profiles: [{ creature: "Roc" }] });
    // an additional summon takes the table's activation length
    const plain = named(ItemEnrichers.SRDSummonItem, "Nimbus, First Staff of the Thunderbirds", "weapon");
    expect(plain.additionalActivities[0].build.activationOverride).toMatchObject({ type: "hour", value: 8 });
    const might = effect(staff, "Nimbus: Storm's Might");
    expect(might.options).toMatchObject({ transfer: true, disabled: true });
    // +1 over DDB's +1 at 9th to 16th level, +2 from 17th, none before
    expect(might.changes[0].value).toBe("min(2, floor(max(0, @details.level - 1) / 8))");
  });

  it("puts Ol' Stumpy's extra poison on the maul's own attack and drops DDB's restricted copy", () => {
    const maul = named(ItemEnrichers.OlStumpy, "Ol' Stumpy", "weapon");
    expect(maul.activity.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 4, types: ["poison"] }] });
    const data = { system: { activities: { a: { name: "Restriction: Fey" }, b: { name: "Maul" } } } };
    maul.override.func({ enricher: { data } });
    expect(Object.keys(data.system.activities)).toEqual(["b"]);
  });

  it("builds the remaining N and O items' activities", () => {
    expect(names(named(ItemEnrichers.NightOwlsHalfMoonSpectacles, "Night Owl's Half-Moon Spectacles"))).toEqual(["Spectral Copy"]);
    const mask = named(ItemEnrichers.NightstalkersMask, "Nightstalker's Mask");
    expect(names(mask)).toEqual(["Shadow Veil", "Nightmare Strike"]);
    expect(effect(mask, "Nightstalker's Mask: Shadow Veil")).toMatchObject({ statuses: ["Invisible"], daeSpecialDurations: ["1Attack", "1Spell"], options: { expiry: "sourceEnd" } });
    const stones = named(ItemEnrichers.NoStones, "No-Stones");
    expect(names(stones)).toEqual(["Project Map (First Half)", "Project Map (Second Half)", "Pry Loose"]);
    // each half has its own dawn use
    for (const half of stones.additionalActivities.slice(0, 2)) {
      expect(half.overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    }
    expect(stones.override).toMatchObject({ retainActivityUseSpent: true, uses: { max: "" } });
    expect(effect(named(ItemEnrichers.OakenCandle, "Oaken Candle"), "Oaken Candle: Green Flame")).toBeDefined();
    const resolve = named(ItemEnrichers.OathkeepersResolve, "Oathkeeper's Resolve");
    expect(names(resolve)).toEqual(["Radiant Aura"]);
    expect(effect(named(ItemEnrichers.OgramausGraveyard, "Ogramau's Graveyard"), "Ogramau's Graveyard: Ward Against Undead")).toMatchObject({ ac5eOnly: true });
    expect(names(named(ItemEnrichers.OrbOfRemembrance, "Orb of Remembrance"))).toEqual(["Capture Diorama"]);
    expect(names(named(ItemEnrichers.OreliasTomeOfBeastFamiliars, "Orelia's Tome of Beast Familiars"))).toEqual(["Find Familiar"]);
    const crossbow = named(ItemEnrichers.OrnersVenomousCrossbow, "Orner's Venomous Crossbow", "weapon");
    expect(names(crossbow)).toEqual(["Venomous Shot", "Venomous Bolt", "Last Charge Check", "Vessels Burst"]);
    // the charge is spent on the attack, hit or miss; the save after a hit is free
    const [shot, bolt] = crossbow.additionalActivities;
    expect(shot.overrides).toMatchObject({ noConsumeTargets: false, addItemConsume: true, itemConsumeValue: "1" });
    // not overridden, so dnd5e takes the crossbow's range
    expect(shot.overrides.data.range.override).toBe(false);
    expect(shot.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 6, types: ["poison"] }] });
    expect(bolt.overrides).toMatchObject({ noConsumeTargets: true, addItemConsume: false });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, P and Q (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("throws six revisibility bombs that reveal the invisible", () => {
    const pack = named(ItemEnrichers.PackOfRevisibilityBombs, "Pack of Revisibility Bombs");
    expect(names(pack)).toEqual(["Throw Bomb"]);
    // equipment has no autoDestroy in dnd5e, so the pack is deleted by hand
    expect(pack.override.uses).toMatchObject({ max: "6", autoDestroy: false });
    expect(pack.additionalActivities[0].build.saveOverride).toMatchObject({ ability: ["dex"], dc: { formula: "20" } });
    expect(effect(pack, "Revisibility Bomb: Revealed").changes).toEqual([
      expect.objectContaining({ key: "system.traits.ci.value", value: "invisible" }),
    ]);
  });

  it("shoots coins from the slingshot with no ammunition of the sling's own", async () => {
    const slingshot = named(ItemEnrichers.PennypuncherSlingshot, "Pennypuncher Slingshot", "weapon");
    expect(names(slingshot)).toEqual(["Coin Shot (1 cp)", "Coin Shot (1 sp)", "Coin Shot (1 ep)", "Coin Shot (1 gp)", "Coin Shot (1 pp)"]);
    const gold = slingshot.additionalActivities[3];
    expect(gold.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ number: 1, denomination: 8, types: ["bludgeoning"] }] });
    expect(gold.overrides).toMatchObject({ noConsumeTargets: false, additionalConsumptionTargets: [{ type: "attribute", target: "currency.gp", value: "1" }] });
    await slingshot.cleanup();
    const last = foundry.utils.getProperty(slingshot.data, "flags.dnd5e.last") as Record<string, { ammunition: string }>;
    expect(Object.values(last).map((entry) => entry.ammunition)).toEqual(["", "", "", "", ""]);
    const data = { type: "weapon", system: { properties: ["amm"] } };
    slingshot.override.func({ enricher: { data } });
    expect(data.system.properties).toEqual(["amm", "two"]);
  });

  it("scales the peregrine spear's soaring throw to 12 steps", () => {
    const spear = named(ItemEnrichers.PeregrineSpear, "Peregrine Spear", "weapon");
    const [soar] = spear.additionalActivities;
    expect(soar.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", addConsumptionScalingMax: "12" });
    expect(soar.overrides.data.damage.parts).toEqual([expect.objectContaining({ number: 1, denomination: 4, types: ["piercing"] })]);
  });

  it("phase steps within each weapon's normal range", () => {
    const crossbow = named(ItemEnrichers.PhasingWeapon, "Phasing Heavy Crossbow", "weapon", { range: 100 });
    expect(names(crossbow)).toEqual(["Phasing Shot", "Phase Step"]);
    const [shot, step] = crossbow.additionalActivities;
    expect(shot.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(step.overrides).toMatchObject({ itemConsumeValue: "3", data: { teleport: { value: "100" } } });
    expect(shot.overrides.data.damage.parts.map((part: any) => part.number)).toEqual([1, 3]);
    // DDB's root is ammunition whose base damage is the 1d4 force, with no range of its own: it takes
    // the longest normal range of the family
    const root = named(ItemEnrichers.PhasingWeapon, "Phasing Bow", "ammunition");
    const [rootShot, rootStep] = root.additionalActivities;
    expect(rootShot.overrides.data.damage.parts.map((part: any) => part.number)).toEqual([3]);
    expect(rootShot.overrides.data.range).toMatchObject({ value: "150", long: "600", override: true });
    expect(rootStep.overrides.data.teleport.value).toBe("150");
  });

  it("bursts the phoenix breastplate once with a level-free heal", () => {
    const breastplate = named(ItemEnrichers.PhoenixBreastplate, "Phoenix Breastplate", "armor");
    expect(names(breastplate)).toEqual(["Phoenix Burst", "Phoenix Renewal"]);
    expect(breastplate.override.uses).toMatchObject({ max: "1" });
    expect(breastplate.additionalActivities[1].build.healingPart.custom).toMatchObject({ enabled: true, formula: "0" });
  });

  it("gives pick and pocket a thieves' tools opt-in in place of DDB's dexterity bonus", () => {
    const dagger = named(ItemEnrichers.PickAndPocket, "Pick and Pocket", "weapon");
    expect(dagger.clearAutoEffects).toBe(true);
    expect(names(dagger)).toEqual(["Pocket Object", "Retrieve Object"]);
    const [optin, native] = dagger.effects;
    expect(optin.ac5eChanges[0].value).toContain("tool.thief");
    expect(native).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(native.changes[0].key).toBe("system.tools.thief.roll.bonus");
  });

  it("sprays poison from the amphibios armor and poisons on a failed save", () => {
    const armor = named(ItemEnrichers.PoisonArmorOfAmphibios, "Poison Studded Leather Armor of Amphibios", "armor");
    expect(armor.activity).toMatchObject({ name: "Toxic Spray", activationType: "reaction" });
    expect(effect(armor, "Poison Armor of Amphibios: Poisoned")).toMatchObject({ statuses: ["Poisoned"], activityMatch: "Toxic Spray" });
  });

  it("flies on the carapace's wings for an hour only", () => {
    const carapace = named(ItemEnrichers.PollinatorCarapace, "Pollinator Carapace (Hide)", "armor");
    expect(carapace.clearAutoEffects).toBe(true);
    expect(names(carapace)).toEqual(["Pollinator Wings", "Enchanting Pollen"]);
    const wings = effect(carapace, "Pollinator Carapace: Wings");
    expect(wings.options).toMatchObject({ transfer: false, durationSeconds: 3600 });
    expect(wings.changes.map((change: any) => change.key)).toEqual(["system.attributes.movement.speeds.fly", "system.attributes.movement.hover"]);
  });

  it("stings through the pants' unarmed strike rider with a venom save on a 20", async () => {
    const pants = named(ItemEnrichers.PollinatorPants, "Pollinator Pants");
    expect(names(pants)).toEqual(["Beekeeper's Stinger", "Sting", "Sting Venom"]);
    const enchant = effect(pants, "Pollinator Pants: Sting");
    expect(enchant.type).toBe("enchant");
    expect(enchant.data.flags.ddbimporter.activityRiders).toHaveLength(2);
    const venom = pants.additionalActivities[2];
    expect(venom.build.damageParts[0]).toMatchObject({ bonus: "10", types: ["poison"] });
    expect(effect(pants, "Pollinator Pants: Poisoned").options.expiry).toBe("sourceEnd");
  });

  it("raises and lowers the visor with a perception opt-in and the bug property", () => {
    const visor = named(ItemEnrichers.PollinatorVisor, "Pollinator Visor");
    expect(visor.activity.name).toBe("Raise or Lower the Mask");
    expect(names(visor)).toEqual(["Bug"]);
    expect(visor.effects[0].ac5eChanges[0].value).toContain("skill.prc");
  });

  it("enlarges the collar's bonded creature once per manual reset", () => {
    const collar = named(ItemEnrichers.PowerCollar, "Power Collar");
    expect(collar.activity).toMatchObject({ name: "Bond", activationType: "action" });
    expect(names(collar)).toEqual(["Enlarge/Reduce"]);
    expect(collar.override).toMatchObject({ retainActivityUseSpent: true });
  });

  it("splits the quick change ring into binding, storing and donning", () => {
    const ring = named(ItemEnrichers.QuickChangeRing, "Quick Change Ring");
    expect(names(ring)).toEqual(["Bind Armor", "Store Armor", "Don Stored Armor"]);
    expect(ring.additionalActivities[0].build.activationOverride.type).toBe("hour");
    expect(ring.additionalActivities[1].build.targetOverride.affects).toMatchObject({ type: "object", count: "1" });
    expect(names(named(ItemEnrichers.PryingMace, "Prying Mace", "weapon"))).toEqual(["Pry the Lie"]);
    expect(names(named(ItemEnrichers.PhantomWalkers, "Phantom Walkers"))).toEqual(["Spot the False Trail"]);
    expect(names(named(ItemEnrichers.PiscesShield, "Pisces Shield", "armor"))).toEqual(["Wake the Koi", "Lucky Koi"]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, R (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("restores spent hit dice by rarity with a negative hit dice spend", () => {
    const rare = named(ItemEnrichers.RejuvenatingDraft, "Rejuvenating Draft (Rare)", "potion");
    expect(names(rare)).toEqual(["Drink"]);
    expect(rare.additionalActivities[0].overrides.additionalConsumptionTargets).toEqual([
      expect.objectContaining({ type: "hitDice", target: "largest", value: "-(1d4 + 3)" }),
    ]);
    const root = named(ItemEnrichers.RejuvenatingDraft, "Rejuvenating Draft", "potion");
    expect(names(root)).toEqual(["Drink (Uncommon)", "Drink (Rare)", "Drink (Very Rare)", "Drink (Legendary)"]);
    expect(root.additionalActivities[3].overrides.additionalConsumptionTargets[0].value).toBe("-(@details.level)");
  });

  it("counts the reliquary's bones by rarity and strikes as a mace", () => {
    const reliquary = named(ItemEnrichers.ReliquaryOfHolyMemories, "Reliquary of Holy Memories (Very Rare)", "rod");
    expect(reliquary.type).toBe("attack");
    expect(reliquary.activity).toMatchObject({ name: "Mace Strike", data: { attack: { bonus: "@attributes.prof - @item.prof.flat" } } });
    expect(names(reliquary)).toEqual(["Holy Memories"]);
    expect(reliquary.additionalActivities[0].build.activationOverride.condition).toContain("4 additional spells");
  });

  it("adds the wielder's Proficiency Bonus once to item attacks, never the item's own @prof term", () => {
    const bonus = "@attributes.prof - @item.prof.flat";
    expect(named(ItemEnrichers.IronBandsOfBinding, "Iron Bands of Binding").activity.data.attack.bonus).toBe(bonus);
    expect(named(ItemEnrichers.Tongueworm, "Tongueworm").additionalActivities[0].overrides.data.attack.bonus).toBe(bonus);
    const scarab = named(ItemEnrichers.ThrowingScarab, "Throwing Scarab");
    expect(scarab.additionalActivities.map((activity: any) => activity.overrides.data.attack.bonus)).toEqual([bonus, bonus]);
    const guide = named(ItemEnrichers.HelianasGuideToMonsterHunting, "Heliana's Guide to Monster Hunting");
    expect(guide.activity.data.attack.bonus).toMatch(/\) \* @attributes\.prof - @item\.prof\.flat$/);
  });

  it("splits the rift sheath's forms between the staff and the swords", () => {
    const staff = named(ItemEnrichers.RiftSheath, "Rift Sheath (Quarterstaff)", "weapon");
    expect(names(staff)).toEqual(["Sheathe or Unsheathe", "Spatial Rift"]);
    const swords = named(ItemEnrichers.RiftSheath, "Rift Sheath (Shortsword)", "weapon");
    expect(names(swords)).toEqual(["Sheathe or Unsheathe", "Rift Step"]);
    expect(swords.additionalActivities[1].overrides.data).toMatchObject({ uses: { max: "1", recovery: [] }, teleport: { value: "35" } });
    const data = { type: "weapon", system: { properties: ["thr"], range: { value: 5 } } };
    swords.override.func({ enricher: { data } });
    expect(data.system.properties).toContain("ret");
    expect(data.system.range).toMatchObject({ value: 15, long: 30, units: "ft" });
  });

  it("gives the red queen's glaive its commands, pillar and missing +1", () => {
    const glaive = named(ItemEnrichers.RedQueensBurden, "Red Queen's Burden", "weapon");
    expect(names(glaive)).toEqual(["Cower", "Execute", "Survive", "Unyielding Pillar", "Pillar Strike", "Pillar Hold", "Hotheaded"]);
    const pillar = glaive.additionalActivities[3];
    // optional at the start of a turn, so not a turnStart activation
    expect(pillar.build.activationOverride.type).toBe("special");
    // applied to the actor: an item effect would be suppressed on unattuning, which does not end the curse
    expect(effect(glaive, "Red Queen's Burden: Hotheaded")).toMatchObject({ activityMatch: "Hotheaded", options: { transfer: false } });
    const data = { type: "weapon", system: {} };
    glaive.override.func({ enricher: { data } });
    expect(data.system).toMatchObject({ magicalBonus: 1 });
  });

  it("rolls the war pick's and glaive's extra dice only while attuned", () => {
    const attuned = { canAttune: true };
    const cases: [TEnricher, string, string, string][] = [
      [ItemEnrichers.RadiantWarPick, "Radiant War Pick", "Radiant War Pick: Radiant Damage", "1d8[radiant]"],
      [ItemEnrichers.RedQueensBurden, "Red Queen's Burden", "Red Queen's Burden: Fire Damage", "1d6[fire]"],
    ];
    for (const [Enricher, name, effectName, value] of cases) {
      const weapon = named(Enricher, name, "weapon", attuned);
      expect(weapon.activity.data.damage).toEqual({ includeBase: true, parts: [] });
      const enchant = effect(weapon, effectName);
      expect(enchant).toMatchObject({ type: "enchant", options: { transfer: true } });
      expect(enchant.changes[0].value).toBe(value);
      expect(JSON.parse(enchant.changes[0].conditions)).toContainEqual({ k: "item.attuned", o: "exact", v: true });
    }
    const pillar = named(ItemEnrichers.RedQueensBurden, "Red Queen's Burden", "weapon", attuned).additionalActivities[4];
    expect(pillar.overrides.data).toMatchObject({ damage: { parts: [] }, visibility: { requireMagic: true } });
  });

  it("guards with the reverberation rod and saves against the backlash", () => {
    const rod = named(ItemEnrichers.RodOfReverberation, "Rod of Reverberation", "rod");
    expect(names(rod)).toEqual(["Reverberating Guard", "Reverberation"]);
    const [guard, backlash] = rod.additionalActivities;
    expect(guard.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(backlash.build.damageParts.map((part: any) => part.types[0])).toEqual(["lightning", "thunder"]);
    expect(effect(rod, "Rod of Reverberation: Reeling").options.expiry).toBe("targetEnd");
  });

  it("redirects lightning without a charge", () => {
    const rod = named(ItemEnrichers.RodOfStorms, "Rod of Storms", "rod");
    expect(names(rod)).toEqual(["Redirect Lightning"]);
    const [redirect] = rod.additionalActivities;
    expect(redirect.overrides.noConsumeTargets).toBe(true);
    expect(redirect.build.damageParts[0].custom).toMatchObject({ enabled: true, formula: "0" });
  });

  it("borrows senses through the thought projection rod, blind and deaf to your own", () => {
    const rod = named(ItemEnrichers.RodOfThoughtProjection, "Rod of Thought Projection", "rod");
    expect(names(rod)).toEqual(["Mental Connection", "Unwilling Connection", "Borrow Senses"]);
    expect(rod.additionalActivities[0].overrides.data.duration).toMatchObject({ concentration: true });
    expect(rod.additionalActivities[1].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    expect(effect(rod, "Rod of Thought Projection: Borrowed Senses")).toMatchObject({ statuses: ["Blinded", "Deafened"], options: { expiry: "sourceStart" } });
    // concentration starts on use, before the save, so the unwilling save does not start it
    expect(rod.additionalActivities[1].overrides.data.duration.concentration).toBeUndefined();
  });

  it("scales the water rod's torrent by tens of gallons", () => {
    const rod = named(ItemEnrichers.RodOfWaterAbsorption, "Rod of Water Absorption", "rod");
    expect(names(rod)).toEqual(["Absorb Water", "Torrent"]);
    const torrent = rod.additionalActivities[1];
    expect(torrent.overrides).toMatchObject({ addConsumptionScalingMax: "4" });
    expect(torrent.build.damageParts[0]).toMatchObject({ number: 2, denomination: 6, scaling: { mode: "whole", number: 2 } });
  });

  it("spends the refstophobia rod's minutes by scaling", () => {
    const rod = named(ItemEnrichers.RodOfRefstophobia, "Rod of Refstophobia", "rod");
    expect(rod.activity).toMatchObject({ name: "Repel Liquids", addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "60" });
    expect(rod.override.uses).toMatchObject({ max: "60" });
  });

  it("lights the endless light rod for an hour", () => {
    const rod = named(ItemEnrichers.RodOfEndlessLight, "Rod of Endless Light", "rod");
    expect(rod.activity).toMatchObject({ name: "Endless Light", activationType: "action" });
    expect(names(rod)).toEqual(["Shift Colour"]);
    expect(effect(rod, "Rod of Endless Light: Light").options).toMatchObject({ durationSeconds: 3600 });
  });

  it("splits concentration with the ring, which cancels its own advantage", () => {
    const ring = named(ItemEnrichers.RingOfTheSplitMind, "Ring of the Split Mind", "ring");
    const [focused, split] = ring.effects;
    expect(focused.options?.transfer ?? true).toBe(true);
    expect(split.activityMatch).toBe("Split Concentration");
    expect(split.changes.map((change: any) => change.key)).toEqual([
      "system.traits.dv.value",
      "system.attributes.concentration.limit",
      "system.attributes.concentration.roll.mode",
    ]);
    // a subtract removes only the ring's Advantage, not other sources
    expect(split.changes[2].type).toBe("subtract");
  });

  it("keeps the rope caster's escape check and drops its ammunition", () => {
    const caster = named(ItemEnrichers.RopeCaster, "Rope Caster", "weapon");
    expect(caster.activity.name).toBe("Fire Rope");
    expect(names(caster)).toEqual(["Load Rope", "Escape Check"]);
    expect(caster.additionalActivities[1].build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "10" } });
    expect(caster.additionalActivities[1].overrides.data.range).toMatchObject({ units: "spec", override: true });
    const data = { type: "weapon", system: { properties: ["amm", "lgt", "lod"] } };
    caster.override.func({ enricher: { data } });
    expect(data.system.properties).toEqual(["lgt", "lod"]);
  });

  it("lets unattuned true companions hold on and scales the vigor by charges", () => {
    const ring = named(ItemEnrichers.RingsOfTheTrueCompanions, "Rings of the True Companions", "ring");
    expect(ring.activity.data.visibility).toEqual({ requireMagic: false });
    const [vigor] = ring.additionalActivities;
    expect(vigor.build.healingPart.custom).toMatchObject({ enabled: true, formula: "(@scaling)d4 + @scaling" });
    expect(vigor.overrides).toMatchObject({ addConsumptionScalingMax: "4" });
  });

  it("applies the assassin lord's fifty marks to the actor and gates the berserker's concentration on rage", () => {
    const ring = named(ItemEnrichers.RingOfTheAssassinLord, "Ring of the Assassin Lord", "ring");
    expect(names(ring)).toEqual(["Second Sneak Attack", "Fifty Marks"]);
    expect(effect(ring, "Ring of the Assassin Lord: Fifty Marks")).toMatchObject({ activityMatch: "Fifty Marks", options: { transfer: false } });
    const berserker = named(ItemEnrichers.RingOfTheArcaneBerserker, "Ring of the Arcane Berserker", "ring");
    expect(JSON.parse(berserker.effects[0].changes[0].conditions)).toEqual({ k: "statuses.raging", o: "gte", v: 1 });
  });

  it("names the remaining R items' activities", () => {
    expect(names(named(ItemEnrichers.RodOfTheMagicycle, "Rod of the Magicycle", "rod"))).toEqual(["Form the Magicycle", "Rod Form", "Evasive Ride", "Magicycle Repair"]);
    expect(names(named(ItemEnrichers.RiffsDimensionalRipper, "Riff's Dimensional Ripper", "weapon"))).toEqual(["Planar Tear", "Tear Strike", "Shunted"]);
    expect(names(named(ItemEnrichers.RoyalBladeOfAmphibios, "Royal Blade of Amphibios", "weapon"))).toEqual(["Frog Tongue", "Tongue Lash", "Tongue Pull"]);
    expect(names(named(ItemEnrichers.RingsOfTheTrueCompanions, "Rings of the True Companions", "ring"))).toEqual(["Companion's Vigor"]);
    expect(names(named(ItemEnrichers.RingOfChangingShapes, "Ring of Changing Shapes", "ring"))).toEqual(["Shift Spell", "Spell Surge"]);
    expect(names(named(ItemEnrichers.RedsmithCrucibleSet, "Redsmith Crucible Set"))).toEqual(["Reforge Weapon"]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, S part 1 (2026-12-06)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", extra: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] }, ...extra },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("keeps the sagittarian vestments' touch unattuned and curses the wearer on attuning", async () => {
    const vestments = named(ItemEnrichers.SagittarianVestments, "Sagittarian Vestments (Plate)", "armor");
    expect(vestments.activity).toMatchObject({ name: "Stabilize", activationType: "bonus", data: { roll: { formula: "1d20" } } });
    expect(names(vestments)).toEqual(["Stabilize: Natural 20", "Curse"]);
    expect(vestments.clearAutoEffects).toBe(true);
    expect(effect(vestments, "Sagittarian Vestments").changes.map((change: any) => change.key)).toEqual(["system.skills.med.roll.mode"]);
    // applied to the actor: the curse lasts until remove curse, armor or no armor
    expect(effect(vestments, "Sagittarian Vestments: Curse")).toMatchObject({ activityMatch: "Curse", options: { transfer: false } });
    const activities: Record<string, any> = {
      cast: { type: "cast", name: "Spiritual Weapon (Sagittarian Vestments)", spell: { challenge: {} } },
      touch: { type: "utility", name: "Stabilize", visibility: { requireMagic: true } },
      curse: { type: "utility", name: "Curse", visibility: { requireMagic: true } },
    };
    const data = { name: "Sagittarian Vestments", system: { attunement: "required", activities } };
    await build(ItemEnrichers.SagittarianVestments, { data, ddbParser: { data } }).cleanup();
    expect(data.system.attunement).toBe("optional");
    expect(activities.cast).toMatchObject({ activation: { type: "bonus" }, visibility: { requireAttunement: true } });
    expect(activities.cast.spell.challenge).toMatchObject({ attack: "5", override: true });
    expect(activities.touch.visibility).toEqual({ requireMagic: false, requireAttunement: false });
    expect(activities.curse.visibility).toEqual({ requireMagic: false, requireAttunement: true });
  });

  it("burns unarmed strikes and throws the salamander's fiery spear", async () => {
    const gauntlets = named(ItemEnrichers.SalamanderFlameGauntlets, "Salamander Flame Gauntlets");
    expect(gauntlets.stopDefaultActivity).toBe(true);
    expect(names(gauntlets)).toEqual(["Fiery Spear"]);
    expect(gauntlets.additionalActivities[0].overrides.data).toMatchObject({
      attack: { ability: "spellcasting", type: { value: "ranged", classification: "spell" } },
      range: { value: "30" },
    });
    const rule = effect(gauntlets, "Salamander Flame Gauntlets").changes[0];
    expect(rule.value).toBe("1d4[fire]");
    // hands only: natural weapons (bites, horns) share UNARMED_FILTER
    expect(JSON.parse(rule.conditions)).toEqual({ k: "roll.attack.classification", o: "exact", v: "unarmed" });
    expect(gauntlets.additionalActivities[0].overrides.data.visibility).toEqual({ requireMagic: true });
    const item = { name: "Salamander Flame Gauntlets", type: "equipment", system: { activities: {} } };
    await build(ItemEnrichers.SalamanderFlameGauntlets, { data: item, ddbParser: { data: item } }).cleanup();
    expect(item.system).toMatchObject({ proficient: 1 });
    const casts = await parsedCasts(ItemEnrichers.SalamanderFlameGauntlets, ["Flame Blade"]);
    expect(casts["Flame Blade"]).toMatchObject({ activation: { type: "bonus" }, spell: { level: 4 } });
    expect(casts["Flame Blade"].spell.properties).toContain("concentration");
  });

  it("spends the sash's charges as sorcery points for an ally's metamagic", () => {
    const sash = named(ItemEnrichers.SashOfSorcerousSynergy, "Sash of Sorcerous Synergy");
    expect(sash.activity).toMatchObject({
      name: "Shared Metamagic",
      activationType: "reaction",
      targetType: "ally",
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: "5",
      data: { range: { value: "60", units: "ft" } },
    });
  });

  it("feeds beast chow from ten servings, charming for an hour", () => {
    const satchel = named(ItemEnrichers.SatchelOfBeastChow, "Satchel of Beast Chow");
    expect(satchel.override.uses).toMatchObject({ max: "10", recovery: [], autoDestroy: false });
    expect(satchel.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", targetType: "creature" });
    expect(satchel.clearAutoStatusEffect).toBe(true);
    // only damage from the feeder's side ends it, so no isDamaged
    expect(effect(satchel, "Satchel of Beast Chow: Charmed")).toMatchObject({ statuses: ["Charmed"], options: { durationSeconds: 3600 } });
    expect(effect(satchel, "Satchel of Beast Chow: Charmed").daeSpecialDurations).toBeUndefined();
  });

  it("fills the scarlet scourge with blood charges and spends them all to heal", () => {
    const scourge = named(ItemEnrichers.ScarletScourge, "Scarlet Scourge", "weapon");
    expect(names(scourge)).toEqual(["Siphon Blood", "Blood Heal"]);
    const [siphon, heal] = scourge.additionalActivities;
    expect(siphon.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-1" });
    // scaled to every charge: dnd5e 6.1 rolls the heal from the item after the spend, the scaling survives
    expect(heal.build.healingPart.custom).toMatchObject({ enabled: true, formula: "2 * @scaling" });
    expect(heal.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1", addConsumptionScalingMax: "@item.uses.value" });
    // found without charges: a munch and a character import both start empty
    expect(scourge.override).toMatchObject({ retainUseSpent: true, uses: { max: "10", spent: 10, recovery: [{ period: "sr", type: "loseAll" }] } });
    const munched = named(ItemEnrichers.ScarletScourge, "Scarlet Scourge", "weapon", { isMuncher: true });
    expect(munched.override.uses.spent).toBe(10);
  });

  it("casts the scepter's spells at their printed speeds and shields allies by reaction", async () => {
    const scepter = named(ItemEnrichers.ScepterOfFaith, "Scepter of Faith", "rod");
    expect(scepter.stopDefaultActivity).toBe(true);
    expect(names(scepter)).toEqual(["Spectral Shield"]);
    const casts = await parsedCasts(ItemEnrichers.ScepterOfFaith, ["Shield of Faith", "Guardian of Faith", "Find the Path"]);
    expect(casts["Shield of Faith"].activation).toMatchObject({ type: "bonus" });
    expect(casts["Find the Path"].activation).toMatchObject({ type: "action", condition: expect.stringContaining("holy site") });
  });

  it("raises the scorned heart's AC with allies, rebukes at DC 15 and curses on attuning", async () => {
    const plate = named(ItemEnrichers.ScornedHeartBreastplate, "Scorned Heart Breastplate", "armor");
    expect(plate.stopDefaultActivity).toBe(true);
    expect(names(plate)).toEqual(["Curse"]);
    const bonuses = plate.effects.filter((hint: any) => hint.options.disabled).map((hint: any) => hint.changes[0].value);
    expect(bonuses).toEqual(["1", "2"]);
    const curses = plate.effects.filter((hint: any) => hint.name === "Scorned Heart Breastplate: Curse");
    expect(curses.map((hint: any) => [hint.activityMatch, hint.options.transfer, Boolean(hint.ac5eOnly)])).toEqual([["Curse", false, true], ["Curse", false, false]]);
    expect(curses[0].ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.save.disadvantage",
      "flags.automated-conditions-5e.check.disadvantage",
    ]);
    const casts = await parsedCasts(ItemEnrichers.ScornedHeartBreastplate, ["Hellish Rebuke"]);
    expect(casts["Hellish Rebuke"]).toMatchObject({ activation: { type: "reaction" }, spell: { level: 3, challenge: { save: "15", override: true } } });
  });

  it("gives scorpio armor its unattuned sunlight penalty and an attuned pulse", async () => {
    const armor = named(ItemEnrichers.ScorpioArmor, "Scorpio Plate Armor", "armor");
    expect(armor.activity).toMatchObject({ name: "Pulse of Awareness", activationType: "bonus", targetType: "self" });
    expect(effect(armor, "Scorpio Armor: In Sunlight")).toMatchObject({ options: { transfer: true, disabled: true } });
    expect(armor.effects.filter((hint: any) => hint.name === "Scorpio Armor: Poison Resilience")).toHaveLength(2);
    expect(effect(armor, "Scorpio Armor: Shadowed Stealth")).toMatchObject({
      type: "enchant",
      options: { transfer: true, disabled: true },
      changes: [{ key: "system.properties", type: "subtract", value: "stealthDisadvantage" }],
    });
    const activities: Record<string, any> = { pulse: { type: "utility", name: "Pulse of Awareness" } };
    const data = { name: "Scorpio Plate Armor", system: { attunement: "required", activities } };
    await build(ItemEnrichers.ScorpioArmor, { data, ddbParser: { data } }).cleanup();
    expect(data.system.attunement).toBe("optional");
    expect(activities.pulse.visibility).toEqual({ requireMagic: false, requireAttunement: true });
  });

  it("keeps the mapping scroll and locates on the very rare map once per 12 hours", () => {
    const uncommon = named(ItemEnrichers.ScrollOfMapping, "Scroll of Mapping (Uncommon)", "scroll");
    expect(names(uncommon)).toEqual(["Read the Scroll"]);
    expect(names(named(ItemEnrichers.ScrollOfMapping, "Scroll of Mapping", "scroll"))).toEqual(["Read the Scroll"]);
    const veryRare = named(ItemEnrichers.ScrollOfMapping, "Scroll of Mapping (Very Rare)", "scroll");
    expect(names(veryRare)).toEqual(["Read the Scroll", "Locate on Map"]);
    expect(veryRare.additionalActivities[1].overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false, data: { uses: { max: "1", recovery: [] } } });
    expect(veryRare.override).toMatchObject({ uses: { max: "1", autoDestroy: false }, retainActivityUseSpent: ["Locate on Map"] });
  });

  it("frightens up to ten with the nightmare scroll until they take damage", () => {
    const scroll = named(ItemEnrichers.ScrollOfNightmares, "Scroll of Nightmares", "scroll");
    expect(scroll.activity).toMatchObject({ targetCount: "10", data: { range: { value: "60" }, damage: { onSave: "half" } } });
    expect(effect(scroll, "Scroll of Nightmares: Frightened")).toMatchObject({ statuses: ["Frightened"], daeSpecialDurations: ["isDamaged"] });
  });

  it("pools the stiletto's 20 hit points for healing and radiant damage", () => {
    const stiletto = named(ItemEnrichers.SeraphimsStiletto, "Seraphim's Stiletto", "weapon");
    expect(names(stiletto)).toEqual(["Healing Touch", "Radiant Purge"]);
    const [touch, purge] = stiletto.additionalActivities;
    expect(touch.overrides).toMatchObject({ addConsumptionScalingMax: "20" });
    expect(purge.build.damageParts[0].custom.formula).toBe("2 * @scaling");
    expect(stiletto.override.uses).toMatchObject({ max: "20", recovery: [{ period: "dawn" }] });
  });

  it("tags a shadow, then steps to it or pulls it in", () => {
    const tag = named(ItemEnrichers.ShadowTag, "Shadow Tag");
    expect(tag.stopDefaultActivity).toBe(true);
    expect(names(tag)).toEqual(["Tag Shadow", "Shadow Step", "Shadow Pull"]);
    expect(tag.additionalActivities[1].init.type).toBe("teleport");
    expect(tag.additionalActivities[2].build.saveOverride).toMatchObject({ ability: ["cha"], dc: { formula: "15" } });
    // tossing the coin spends its one use; destroying the dark copy deletes the item by hand
    expect(tag.additionalActivities.map((activity: any) => Boolean(activity.overrides.addItemConsume))).toEqual([true, false, false]);
    expect(tag.override.uses).toMatchObject({ max: "1", autoDestroy: false });
  });

  it("shifts the shadowscale wearer into resistant invisibility, at a cost before dusk", () => {
    const shroud = named(ItemEnrichers.ShadowscaleShroud, "Shadowscale Shroud", "armor");
    expect(shroud.activity).toMatchObject({ name: "Shadow Shift", addActivityConsume: true, data: { uses: { recovery: [{ period: "dusk" }] } } });
    expect(names(shroud)).toEqual(["Strained Shadow Shift", "Shadow Step"]);
    expect(shroud.additionalActivities[0].overrides.data.roll).toMatchObject({ formula: "@consumed.hd" });
    expect(shroud.additionalActivities[0].overrides.additionalConsumptionTargets).toEqual([
      expect.objectContaining({ type: "hitDice", target: "largest", value: "6" }),
    ]);
    const shift = effect(shroud, "Shadowscale Shroud: Shadow Shift");
    const types = shift.changes.map((change: any) => change.value);
    expect(types).not.toContain("force");
    expect(types).not.toContain("radiant");
    expect(types).toContain("necrotic");
    expect(shift.activitiesMatch).toEqual(["Shadow Shift", "Strained Shadow Shift"]);
    const data = {
      name: "Shadowscale Shroud",
      effects: [{ name: "Shadowscale Shroud", system: { changes: [{ key: "system.traits.dr.value", value: "necrotic" }, { key: "system.skills.ste.roll.bonus", value: "5" }] } }],
    };
    shroud.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change) => change.key)).toEqual(["system.traits.dr.value"]);
  });

  it("weakens a caster's spells for the turn with the justicars' pulse", () => {
    const shield = named(ItemEnrichers.ShieldOfTheJusticars, "Shield of the Justicars", "armor");
    expect(shield.activity).toMatchObject({ name: "Discordant Pulse", activationType: "reaction", data: { range: { value: "30" } } });
    const [ac5e, native] = shield.effects;
    expect(ac5e).toMatchObject({ ac5eOnly: true, activityMatch: "Discordant Pulse", options: { expiry: "turnEnd" } });
    expect(ac5e.changes.map((change: any) => change.key)).toEqual(["system.rolls.attack.msak.bonus", "system.rolls.attack.rsak.bonus"]);
    // spells only with AC5e; dnd5e's spell DC bonus also reaches non-spell DCs
    expect(ac5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.modifyDC", value: "bonus=-2; isSpell" });
    expect(native).toMatchObject({ ac5eNever: true, activityMatch: "Discordant Pulse" });
    expect(native.changes.map((change: any) => change.key)).toContain("system.bonuses.spell.dc");
  });

  it("spends a common shine on drinking and an uncommon one on its alter self", async () => {
    const common = named(ItemEnrichers.ShiftersShine, "Shifter's Shine (Common)", "potion");
    expect(common.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    for (const name of ["Shifter's Shine (Uncommon)", "Shifter's Shine"]) {
      const uncommon = named(ItemEnrichers.ShiftersShine, name, "potion");
      expect(uncommon.additionalActivities[0].overrides).toMatchObject({ addItemConsume: false, noConsumeTargets: true });
      expect(uncommon.additionalActivities[0].build.activationOverride.type).toBe("special");
    }
    const casts = await parsedCasts(ItemEnrichers.ShiftersShine, ["Alter Self"]);
    expect(casts["Alter Self"].spell.properties).toContain("concentration");
    expect(casts["Alter Self"].duration).toMatchObject({ value: "1", units: "hour" });
  });

  it("names the remaining S activities and lights the spectacles", async () => {
    const spectacles = named(ItemEnrichers.ShimmeringSpectacles, "Shimmering Spectacles");
    expect(spectacles.activity).toMatchObject({ name: "Shine", activationType: "bonus", noTemplate: true });
    expect(effect(spectacles, "Shimmering Spectacles: Shine")).toMatchObject({ options: { expiry: "turnEnd" } });
    const fiddle = named(ItemEnrichers.SecondFiddle, "Second Fiddle");
    expect(fiddle.activity).toMatchObject({ name: "Encore Note", activationType: "reaction" });
    expect(fiddle.effects.map((hint: any) => Boolean(hint.ac5eOnly))).toEqual([true, false]);
    expect(fiddle.clearAutoEffects).toBe(true);
    expect(named(ItemEnrichers.ShadowWeaversGuise, "Shadow Weaver's Guise").activity.activationCondition).toContain("necrotic");
    const compass = await parsedCasts(ItemEnrichers.SeekersCompass, ["Locate Object"]);
    expect(compass["Locate Object"]).toMatchObject({ duration: { value: "1", units: "hour" } });
    expect(compass["Locate Object"].spell.properties).toContain("concentration");
    const cloak = await parsedCasts(ItemEnrichers.SeersStarlightCloak, ["Guidance", "Augury"]);
    expect(cloak.Guidance.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(cloak.Augury.activation.condition).toContain("night sky");
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, S part 2 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  const runFunc = (enricher: any, activities: Record<string, any>, system: Record<string, any> = {}): any => {
    const data = { name: enricher.name, system: { ...system, activities } };
    enricher.override.func({ enricher: { data } });
    return data;
  };

  it("turns critical hits on the cuirass into normal hits and rolls the wings' damage reduction", () => {
    const cuirass = named(ItemEnrichers.SilverEagleStuddedCuirass, "Silver Eagle Studded Cuirass", "armor");
    expect(cuirass.activity).toMatchObject({ name: "Eagle Wings", activationType: "reaction", data: { roll: { formula: "2d6" } } });
    const crits = effect(cuirass, "Silver Eagle Studded Cuirass");
    expect(crits.midiChanges[0].key).toBe("flags.midi-qol.grants.noCritical.all");
    expect(crits.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.noCritical");
  });

  it("offers silverwind's variant properties, its cantrips at will, and renames its parsed saves", async () => {
    const sword = named(ItemEnrichers.SilverwindTheCleansingBreeze, "Silverwind, the Cleansing Breeze", "weapon");
    expect(sword.keepParsedActivities).toBe(true);
    expect(names(sword)).toEqual(["Illusory Copy"]);
    // the parser's restricted attack shares its activation with the primary attack
    const activation = { type: "action", value: 1, condition: "" };
    const activities: Record<string, any> = {
      attack: { type: "attack", name: "", activation },
      fiend: { type: "attack", name: "Restriction: When you hit a fiend", activation, visibility: {} },
      cha: { type: "save", name: "Cha Save" },
      con: { type: "save", name: "Con Save" },
    };
    runFunc(sword, activities);
    expect(activities.attack.activation.condition).toBe("");
    expect(activities.fiend).toMatchObject({ name: "Against Fiends", visibility: { requireMagic: true } });
    expect(activities.cha).toMatchObject({ name: "Read Emotions", range: { units: "touch" }, target: { affects: { type: "creature", count: "1" } } });
    expect(activities.cha.visibility.requireMagic).toBe(true);
    expect(activities.con).toMatchObject({ name: "Natural 20", activation: { type: "special" }, visibility: { requireMagic: true }, midiProperties: { chooseEffects: true } });
    // the conditions link by the parser's name, before the rename
    expect(effect(sword, "Silverwind: Petrified")).toMatchObject({ activityMatch: "Con Save", statuses: ["Petrified"], options: { expiry: "sourceEnd" } });
    expect(effect(sword, "Silverwind: Immune to Disease").options.disabled).toBe(true);
    const casts = await parsedCasts(ItemEnrichers.SilverwindTheCleansingBreeze, ["Dancing Lights", "True Strike", "Disguise Self"]);
    expect(casts["Dancing Lights"]).toMatchObject({ uses: { max: "" }, consumption: { targets: [] }, spell: { challenge: { save: "13" } } });
    expect(casts["True Strike"].activation.type).toBe("bonus");
    expect(casts["Disguise Self"]).toMatchObject({ uses: { max: "" }, spell: { challenge: { save: "16" } } });
  });

  it("summons sir varion's giant toad in place of the find steed cast", async () => {
    const mantle = named(ItemEnrichers.SirVarionsMantle, "Sir Varion's Mantle");
    expect(mantle.stopDefaultActivity).toBe(true);
    const [summon] = mantle.additionalActivities;
    expect(summon.init).toMatchObject({ name: "Find Steed (Giant Toad)", type: "summon" });
    expect(summon.build.activationOverride).toMatchObject({ type: "minute", value: 10 });
    expect(summon.overrides).toMatchObject({ noConsumeTargets: true, data: { creatureTypes: ["celestial", "fey", "fiend"] } });
    expect(mantle.effects[0].ac5eChanges[0].value).toContain("skill.per");
    const casts = await parsedCasts(ItemEnrichers.SirVarionsMantle, ["Find Steed"], { name: "Sir Varion's Mantle" });
    expect(casts["Find Steed"]).toBeUndefined();
  });

  it("pours the oasis, shelters friends in it and calls a snake swarm when the alarm goes off", () => {
    const oasis = named(ItemEnrichers.SreamsStopperedOasis, "Sream's Stoppered Oasis", "potion");
    expect(oasis.activity).toMatchObject({ name: "Pour Out the Oasis", activationType: "action", data: { duration: { value: "24", units: "hour" } } });
    const [shelter, summon] = oasis.additionalActivities;
    expect(shelter.init.name).toBe("Oasis Shelter");
    expect(shelter.build.targetOverride.affects.type).toBe("creature");
    expect(summon.init).toMatchObject({ name: "Oasis Guardians", type: "summon" });
    expect(summon.overrides).toMatchObject({ noConsumeTargets: true, data: { range: { units: "spec" } } });
    expect(effect(oasis, "Sream's Oasis")).toMatchObject({ activityMatch: "Oasis Shelter", options: { durationSeconds: 86400 } });
    // the spent decanter stays at quantity 0 so the summon can still be used
    expect(oasis.override.spendOwnQuantity).toBe(true);
  });

  it("lodges the sky anchor, dislodges it for damage and keeps the parsed strength check", () => {
    const spear = named(ItemEnrichers.SkyAnchor, "Sky Anchor", "weapon");
    expect(spear.keepParsedActivities).toBe(true);
    expect(names(spear)).toEqual(["Anchor Chain", "Spear Dislodged"]);
    expect(spear.additionalActivities[0].overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    const activities: Record<string, any> = {
      lodged: { type: "attack", name: "Restriction: When the spear is dislodged" },
      check: { type: "check", name: "Strength Check" },
    };
    const data = runFunc(spear, activities, { range: { value: 20, long: 60 } });
    expect(activities.lodged).toBeUndefined();
    expect(activities.check.name).toBe("Pull Out the Spear");
    expect(data.system.range.value).toBe(40);
  });

  it("splinters at 3d8 unattuned and 5d8 attuned, once a day", async () => {
    const armor = named(ItemEnrichers.Splinterguard, "Splinterguard", "armor");
    expect(armor.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(armor.activity).toMatchObject({ name: "Splinter", addItemConsume: true, data: { damage: { onSave: "half" }, target: { template: { type: "radius", size: "10" } } } });
    expect(armor.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 5, denomination: 8 });
    expect(armor.activity.data.target.affects.choice).toBe(false);
    expect(armor.additionalActivities[0].overrides.data.target.affects.choice).toBe(true);
    const panels = effect(armor, "Splinterguard: Cracked Panels");
    expect(panels).toMatchObject({ type: "enchant", options: { transfer: true, disabled: true } });
    expect(panels.activitiesMatch).toBeUndefined();
    expect(panels.changes[0]).toMatchObject({ key: "system.armor.value", value: "-2" });
    expect(effect(armor, "Splinterguard: Attuned")).toMatchObject({ type: "enchant", options: { disabled: true } });
    expect(effect(armor, "Splinterguard: Attuned").changes.map((change: any) => change.key)).toEqual(["system.proficient", "system.properties"]);
    const activities: Record<string, any> = {
      splinter: { type: "save", name: "Splinter" },
      attuned: { type: "save", name: "Splinter: Attuned" },
    };
    const data = { name: "Splinterguard", system: { attunement: "required", activities } };
    await build(ItemEnrichers.Splinterguard, { data, ddbParser: { data } }).cleanup();
    expect(data.system.attunement).toBe("optional");
    expect(activities.splinter.visibility).toEqual({ requireMagic: false, requireAttunement: false });
    expect(activities.attuned.visibility).toEqual({ requireMagic: false, requireAttunement: true });
  });

  it("starts the stormbrewer bracers empty and spends all five charges in a burst", () => {
    const bracers = named(ItemEnrichers.StormbrewerBracers, "Stormbrewer Bracers");
    expect(bracers.override.uses).toMatchObject({ max: "5", spent: 5, recovery: [{ period: "sr", type: "loseAll" }] });
    expect(bracers.override.retainUseSpent).toBe(true);
    expect(bracers.activity).toMatchObject({ name: "Lightning Burst", itemConsumeValue: "5", targetCount: "3" });
    expect(names(bracers)).toEqual(["Gather Charge", "Absorb Lightning"]);
    expect(bracers.additionalActivities.map((activity: any) => activity.overrides.itemConsumeValue)).toEqual(["-1", "-1"]);
  });

  it("spends the vineyard staff's grapes from the item, not from a per-spell use", async () => {
    const staff = named(ItemEnrichers.StaffOfTheVineyard, "Staff of the Vineyard", "weapon");
    expect(staff.override.uses).toMatchObject({ max: "10", recovery: [{ period: "dawn", type: "formula", formula: "1d10" }] });
    const activities: Record<string, any> = {
      grape: { type: "heal", name: "Eat a Grape", uses: { max: "1" }, consumption: { targets: [{ type: "activityUses", value: "1" }] } },
    };
    const data = { name: "Staff of the Vineyard", system: { activities } };
    await build(ItemEnrichers.StaffOfTheVineyard, { data, ddbParser: { data } }).cleanup();
    expect(activities.grape.uses.max).toBe("");
    expect(activities.grape.consumption.targets).toEqual([{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }]);
  });

  it("gives every starmetal nova part the burst and repulsion, and donning only where the text has it", () => {
    const half = named(ItemEnrichers.StarmetalNovaArmor, "Starmetal Nova Half Plate Armor", "armor", { description: "<p>you can don or doff the half plate</p>" });
    expect(half.activity).toMatchObject({ name: "Supernova Burst", activationType: "action", data: { damage: { onSave: "half" }, target: { template: { size: "30" } } } });
    expect(names(half)).toEqual(["Polarity Repulsion", "Don or Doff Half Plate"]);
    const shirt = named(ItemEnrichers.StarmetalNovaArmor, "Starmetal Nova Chain Shirt", "armor");
    expect(names(shirt)).toEqual(["Polarity Repulsion"]);
  });

  it("recalls up to three shards and grows the geode's damage die", async () => {
    const spear = named(ItemEnrichers.StarmetalShardSpear, "Starmetal Shard Spear", "weapon");
    const [recall, all] = spear.additionalActivities;
    expect(recall.build.damageParts[0].custom).toMatchObject({ enabled: true, formula: "(@scaling)d6" });
    expect(recall.overrides.noeffect).toBe(true);
    expect(all.init.name).toBe("Recall Shards: All 3");
    expect(all.build.damageParts[0]).toMatchObject({ number: 3, denomination: 6 });
    expect([recall, all].map((activity: any) => activity.overrides.data.damage.critical.allow)).toEqual([false, false]);
    // the slowing effect only on the all-3 recall, or midi would apply it to every recall
    expect(effect(spear, "Starmetal Shards: Slowed")).toMatchObject({ activityMatch: "Recall Shards: All 3", options: { durationSeconds: 6, expiry: "sourceEnd" } });
    const activities: Record<string, any> = {
      recall: { type: "damage", name: "Recall Shards" },
      all: { type: "damage", name: "Recall Shards: All 3" },
    };
    const data = { name: "Starmetal Shard Spear", system: { activities } };
    await build(ItemEnrichers.StarmetalShardSpear, { data, ddbParser: { data } }).cleanup();
    expect(activities.recall.consumption.scaling).toEqual({ allowed: true, max: "3" });
    expect(activities.all.consumption).toBeUndefined();

    const geode = named(ItemEnrichers.StalagmightGeode, "Stalagmight Geode", "weapon");
    expect(geode.keepParsedActivities).toBe(true);
    expect(geode.effects.map((hint: any) => hint.changes[0].value)).toEqual(["10", "12"]);
    expect(geode.effects.every((hint: any) => hint.type === "enchant" && hint.activityMatch === "Crystal Growth")).toBe(true);
    const saves: Record<string, any> = { save: { type: "save", name: "Save" } };
    runFunc(geode, saves);
    expect(saves.save).toMatchObject({ name: "Crystal Shrapnel", range: { units: "self" } });
  });

  it("adds the dexterity harpoon shot, the wisdom strike and the orbiting strike as their own attacks", () => {
    const harpoon = named(ItemEnrichers.SteamHarpoon, "Steam Harpoon", "weapon");
    expect(harpoon.additionalActivities[0].overrides.data).toMatchObject({ attack: { ability: "dex", type: { value: "ranged" } }, range: { value: "20", long: null } });
    const saves: Record<string, any> = { save: { type: "save", name: "Save" } };
    runFunc(harpoon, saves);
    expect(saves.save.name).toBe("Harpoon Pull");
    const sheath = named(ItemEnrichers.SpiritSheath, "Spirit Sheath", "weapon");
    expect(sheath.additionalActivities[0].overrides.data).toMatchObject({ attack: { ability: "wis" }, visibility: { requireMagic: true } });
    const sliver = named(ItemEnrichers.StarmetalSliver, "Starmetal Sliver", "weapon");
    expect(names(sliver)).toEqual(["Toss into Orbit", "Orbiting Strike", "Gravitational Ward"]);
    expect(sliver.additionalActivities[1].build.activationOverride.type).toBe("bonus");
    expect(sliver.additionalActivities[1].overrides.data.range).toMatchObject({ value: "10", long: null });
    expect(sliver.additionalActivities[2].overrides.data).toMatchObject({ roll: { formula: "1d10 + 4" }, visibility: { requireMagic: true } });
  });

  it("moves the stonemason's bonus onto its tools and the soul pendant's onto a trapped soul", async () => {
    const tools = named(ItemEnrichers.StonemasonsCompanion, "Stonemason's Companion");
    expect(tools.clearAutoEffects).toBe(true);
    // the +1 is for this set only, so it rides on the item's own tool check, not on the actor
    expect(tools.effects).toEqual([]);
    expect(names(tools)).toEqual(["Use the Tools", "Find Familiar"]);
    expect(tools.additionalActivities[0].build.checkOverride).toMatchObject({ associated: ["mason"], bonus: "1" });
    const staff = named(ItemEnrichers.StalwartStaff, "Stalwart Staff", "weapon");
    expect(staff.effects[0].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.advantage" });
    expect(staff.effects[0].ac5eChanges[0].value).toContain("ability.con");
    expect(staff.effects[1]).toMatchObject({ ac5eNever: true, options: { disabled: true } });
    expect(staff.effects[1].changes.map((change: any) => change.key)).toEqual(["system.abilities.con.save.roll.mode"]);
    const casts = await parsedCasts(ItemEnrichers.StonemasonsCompanion, ["Find Familiar"]);
    expect(casts["Find Familiar"].activation).toMatchObject({ type: "hour", value: 8 });
    const pendant = named(ItemEnrichers.SoulPendant, "Soul Pendant");
    expect(pendant.clearAutoEffects).toBe(true);
    expect(effect(pendant, "Soul Pendant: Trapped Soul")).toMatchObject({ activityMatch: "Trap Soul", options: { transfer: false, durationSeconds: 86400 } });
    expect(effect(pendant, "Soul Pendant: Trapped Soul").changes.map((change: any) => change.key))
      .toEqual(["system.abilities.wis.check.roll.bonus", "system.abilities.wis.save.roll.bonus"]);
  });

  it("names the remaining S part 2 activities", async () => {
    const bow = named(ItemEnrichers.SpellfireBow, "Spellfire Bow", "weapon");
    const bowActivities: Record<string, any> = { attack: { type: "attack", attack: { type: { value: "ranged", classification: "spell" } } } };
    const bowData = runFunc(bow, bowActivities, { properties: ["amm", "hvy", "two", "mgc", "foc"] });
    expect(bowData.system.properties).toEqual(["hvy", "two", "mgc"]);
    expect(bowActivities.attack.attack.type.classification).toBe("weapon");
    expect(bow.clearAutoEffects).toBe(true);
    expect(effect(bow, "Spellfire Bow: Attuned")).toMatchObject({ options: { transfer: true, disabled: true } });
    expect(effect(bow, "Spellfire Bow: Attuned (Bow)")).toMatchObject({ type: "enchant", options: { disabled: true } });
    expect(effect(bow, "Spellfire Bow: Attuned (Bow)").changes.map((change: any) => [change.key, change.value]))
      .toEqual([["system.proficient", "1"], ["system.properties", "foc"]]);
    const bowItem = { name: "Spellfire Bow", system: { attunement: "required", activities: {} } };
    await build(ItemEnrichers.SpellfireBow, { name: bowItem.name, data: bowItem, ddbParser: { data: bowItem } }).cleanup();
    expect(bowItem.system.attunement).toBe("optional");
    expect(effect(named(ItemEnrichers.SirVarionsShield, "Sir Varion's Shield", "armor"), "Sir Varion's Shield").changes[0])
      .toMatchObject({ key: "system.attributes.movement.ignoredDifficultTerrain", value: "nonmagical" });
    expect(named(ItemEnrichers.SirVarionsHelm, "Sir Varion's Helm").activity).toMatchObject({ name: "Fearless", data: { roll: { formula: "1d6" } } });
    const shield = named(ItemEnrichers.SkygliderShield, "Skyglider Shield", "armor");
    expect(effect(shield, "Skyglider Shield").changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "poison" });
    expect(effect(shield, "Skyglider Shield: Wyvern Wings")).toMatchObject({ activityMatch: "Wyvern Wings", changes: [{ key: "system.attributes.movement.speeds.fly", value: "30", type: "override", priority: 100 }] });
    const stuffy = named(ItemEnrichers.SleepytimeSheepStuffy, "Sleepytime Sheep Stuffy");
    expect(stuffy.activity).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
    expect(stuffy.override.retainActivityUseSpent).toBe(true);
    expect(names(named(ItemEnrichers.SnakeCharmersFlute, "Snake Charmer's Flute"))).toEqual(["Charm Snake"]);
    const breastplate = named(ItemEnrichers.SpiritwalkerBreastplate, "Spiritwalker Breastplate", "armor");
    expect(names(breastplate)).toEqual(["Spirit Walk"]);
    expect(effect(breastplate, "Spiritwalker Breastplate: Spirit Walk").changes).toEqual([]);
    const lamp = named(ItemEnrichers.StormSeerLamp, "Storm Seer Lamp");
    expect(lamp.activity).toMatchObject({ name: "Glow", data: { uses: { recovery: [{ period: "dusk" }] } } });
    expect(effect(lamp, "Storm Seer Lamp: Glow").options.durationSeconds).toBe(28800);
    const cleaver = await parsedCasts(ItemEnrichers.SpiritCleaver, ["Etherealness"]);
    expect(cleaver.Etherealness.duration).toMatchObject({ value: "1", units: "minute" });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, T (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  const runFunc = (enricher: any, activities: Record<string, any>, system: Record<string, any> = {}): any => {
    const data = { name: enricher.name, system: { ...system, activities } };
    enricher.override.func({ enricher: { data } });
    return data;
  };

  it("resists spell damage in tarrasque plate and rolls the d6 to reflect a spell", () => {
    const plate = named(ItemEnrichers.TarrasquePlate, "Tarrasque Plate", "armor");
    expect(names(plate)).toEqual(["Reflect Spell"]);
    expect(plate.additionalActivities[0].overrides.data.roll.formula).toBe("1d6");
    expect(effect(plate, "Tarrasque Plate: Spell Resistance").changes[0]).toMatchObject({ key: "system.traits.dr.custom", value: "Damage dealt by spells" });
  });

  it("aims the bracers' plume at up to 3 creatures and the thread's charge at the creature hit", () => {
    const bracers = named(ItemEnrichers.TempestGriffonBracers, "Tempest Griffon Bracers");
    expect(bracers.activity).toMatchObject({ name: "Plume of Sparks", targetCount: "3", noTemplate: true, data: { range: { value: "60" } } });
    const thread = named(ItemEnrichers.ThalamusThread, "Thalamus Thread");
    expect(thread.activity).toMatchObject({ name: "Psychic Charge", activationType: "special", data: { damage: { onSave: "full" }, range: { units: "spec" } } });
    expect(thread.activity.data.effectConditionText).toBe("![\"construct\", \"undead\"].includes(typeOrRace)");
    expect(thread.clearAutoEffects).toBe(true);
    expect(effect(thread, "Thalamus Thread: Stunned")).toMatchObject({ statuses: ["Stunned"], options: { durationSeconds: 6, expiry: "sourceEnd" } });
  });

  it("gives the saddlebag a bag of holding's capacity and the trousers their pockets'", async () => {
    const bag: any = { name: "The Griffon's Saddlebag", type: "container", system: { properties: ["weightlessContents"] } };
    await build(ItemEnrichers.TheGriffonsSaddlebag, { name: bag.name, data: bag, ddbParser: { data: bag } }).cleanup();
    expect(bag.system.capacity).toEqual({ volume: { value: 64, units: "cubicFoot" }, weight: { value: 500, units: "lb" } });
    const trousers: any = { name: "Thomas's Dimensional Trousers", type: "container", system: { properties: ["weightlessContents"] } };
    await build(ItemEnrichers.ThomassDimensionalTrousers, { name: trousers.name, data: trousers, ddbParser: { data: trousers } }).cleanup();
    expect(trousers.system.capacity).toEqual({ volume: { value: 8, units: "cubicFoot" }, weight: { value: 80, units: "lb" } });
  });

  it("offers one advanced fighting style per study of the tome", () => {
    const tome = named(ItemEnrichers.TomeOfAdvancedFightingStyles, "Tome of Advanced Fighting Styles");
    expect(tome.activity).toMatchObject({ name: "Study the Tome", addItemConsume: true, data: { midiProperties: { chooseEffects: true } } });
    expect(tome.override.uses).toMatchObject({ max: "1", recovery: [] });
    expect(tome.effects).toHaveLength(6);
    expect(effect(tome, "Advanced Fighting Style: Advanced Simplicity").ac5eChanges[0])
      .toMatchObject({ key: "flags.automated-conditions-5e.attack.criticalThreshold" });
    expect(effect(tome, "Advanced Fighting Style: Crushing Blows").ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.damage.bonus",
      value: "bonus=(5 + @mod)[bludgeoning]; isCritical && actionType.mwak && itemProperties.hvy",
    });
    expect(tome.effects.every((style: any) => style.activityMatch === "Study the Tome" && style.options.transfer === false)).toBe(true);
  });

  it("splits the tome of lost knowledge into its properties and scales the curse to the spell's level", () => {
    const tome = named(ItemEnrichers.TomeOfLostKnowledge, "Tome of Lost Knowledge");
    expect(tome.stopDefaultActivity).toBe(true);
    expect(names(tome)).toEqual(["Absorb Knowledge", "Shift Knowledge", "Unknown Knowledge", "Curse: Another Spellbook"]);
    const [absorb, shift, unknown, curse] = tome.additionalActivities;
    expect(absorb.build.checkOverride).toMatchObject({ ability: "int", associated: ["arc"] });
    expect(absorb.overrides).toMatchObject({ addActivityConsume: true, noConsumeTargets: false, data: { uses: { max: "1", recovery: [] } } });
    expect(shift.build.activationOverride.type).toBe("shortRest");
    expect(unknown.overrides.data.uses.recovery[0].period).toBe("dawn");
    expect(curse.overrides.addConsumptionScalingMax).toBe("9");
    expect(curse.build.damageParts[0]).toMatchObject({ bonus: "1", types: ["psychic"], scaling: { mode: "whole", formula: "1" } });
  });

  it("enchants the unarmed strike and a held weapon with the traitor's gauntlet", () => {
    const gauntlet = named(ItemEnrichers.TraitorsGauntlet, "Traitor's Gauntlet");
    expect(gauntlet.activity).toMatchObject({ name: "Gauntlet Strikes", data: { restrictions: { type: "weapon" } } });
    expect(names(gauntlet)).toEqual(["Dark Flames"]);
    expect(gauntlet.additionalActivities[0].overrides.data.restrictions).toMatchObject({ allowMagical: false, categories: ["simpleM", "martialM"] });
    const strikes = effect(gauntlet, "Gauntlet Strikes");
    expect(strikes.changes.find((change: any) => change.key === "system.damage.base.custom.formula").value).toBe("1d8 + @mod");
    const flames = effect(gauntlet, "Dark Flames");
    expect(flames.changes.find((change: any) => change.key === "activities[attack].damage.parts").value).toContain("\"fire\"");
    const curses = gauntlet.effects.filter((candidate: any) => candidate.name === "Traitor's Gauntlet: Curse");
    expect(curses[0].ac5eChanges[0].key).toBe("flags.automated-conditions-5e.skill.disadvantage");
    expect(curses[1]).toMatchObject({ ac5eNever: true, options: { disabled: true } });
  });

  it("renames the crossbow's stampede and the axe's trample, and lets the axe rampage twice a day", () => {
    const crossbow = named(ItemEnrichers.TramplingCrossbow, "Trampling Crossbow", "weapon");
    const bolts: Record<string, any> = { attack: { type: "attack", name: "" }, save: { type: "save", name: "Save" } };
    runFunc(crossbow, bolts);
    expect(bolts.save).toMatchObject({
      name: "Spectral Stampede",
      activation: { type: "special" },
      target: { affects: { type: "creatureOrObject", count: "3", choice: false } },
      duration: { units: "inst" },
      damage: { critical: { allow: false } },
      midiProperties: { otherActivityCompatible: false },
    });
    const axe = named(ItemEnrichers.TyrannosaurusRax, "Tyrannosaurus Rax", "weapon");
    expect(axe.keepParsedActivities).toBe(true);
    expect(names(axe)).toEqual(["Rampage"]);
    expect(axe.override.retainActivityUseSpent).toEqual(["Rampage"]);
    expect(axe.additionalActivities[0].overrides.data).toMatchObject({ uses: { max: "2", recovery: [{ period: "dawn" }] }, midiProperties: { otherActivityCompatible: false } });
    const swings: Record<string, any> = { attack: { type: "attack", name: "" }, save: { type: "save", name: "Save" } };
    runFunc(axe, swings);
    expect(swings.save).toMatchObject({
      name: "Trample",
      duration: { units: "inst" },
      damage: { critical: { allow: false } },
      visibility: { requireMagic: true },
      midiProperties: { otherActivityCompatible: false },
    });
    // the prone effect links by the parser's name, before the rename
    expect(effect(axe, "Tyrannosaurus Rax: Trampled")).toMatchObject({ activityMatch: "Save", statuses: ["Prone"] });
    expect(effect(axe, "Tyrannosaurus Rax: Rampaging").ac5eChanges[0].value).toBe("set=min(baseValue, 19); opponentActor.statuses.prone && item.identifier === 'tyrannosaurus-rax'");
  });

  it("splits the tremor spike's standing, drumming and pushing over", () => {
    const spike = named(ItemEnrichers.TremorSpike, "Tremor Spike");
    expect(spike.activity).toMatchObject({ name: "Activate the Spike", activationType: "bonus", noTemplate: true });
    expect(names(spike)).toEqual(["Stand or Collapse", "Push Over"]);
    expect(spike.additionalActivities[1].build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "20" } });
  });

  it("enters torrdok's painting, fastens the mirror and examines the painting", () => {
    const mirror = named(ItemEnrichers.TorrdoksMagnificentForgery, "Torrdok's Magnificent Forgery");
    expect(mirror.activity).toMatchObject({ name: "Enter the Painting", activationType: "action", data: { duration: { units: "inst" } } });
    expect(names(mirror)).toEqual(["Fasten or Unfasten", "Examine the Painting"]);
    expect(mirror.additionalActivities[1].build.checkOverride).toMatchObject({ ability: "int", associated: ["arc", "inv"], dc: { formula: "15" } });
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, U and V (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", definition: Record<string, unknown> = {}) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : "equipment", system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }], ...definition } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  const changeValue = (hint: any, key: string) => hint.changes.find((change: any) => change.key === key)?.value;

  it("summons the urnblade's shadow, raises the blade's bonus while it exists and guards with it", () => {
    expect(findSRDItemSummon("Urnblade")).toMatchObject({ placement: "additional", range: { value: 10 }, profiles: [{ creature: "Shadow" }] });
    const urn = named(ItemEnrichers.Urnblade, "Urnblade", "weapon");
    expect(urn).toBeInstanceOf(ItemEnrichers.SRDSummonItem);
    expect(urn.type).toBeNull();
    expect(names(urn)).toEqual(["Shadow Ally", "Shadow Ally: Empowered Blade", "Shadow Guard", "Dismiss Shadow"]);
    expect(urn.additionalActivities[0].overrides.profileKeys).toEqual([{ name: "SRDCreatureShadow2014", count: "1" }]);
    const urn2024 = build(ItemEnrichers.Urnblade, {
      name: "Urnblade",
      is2014: false,
      data: { name: "Urnblade", type: "weapon", system: {} },
      ddbParser: { ...parser, originalName: "Urnblade" },
    });
    expect(urn2024.additionalActivities[0].overrides.profileKeys).toEqual([{ name: "SRDCreatureShadow2024", count: "1" }]);
    expect(urn.additionalActivities[2].build.activationOverride.type).toBe("reaction");
    expect(urn.additionalActivities[0].build.activationOverride.condition).toContain("doesn't create a new shadow");
    const empowered = effect(urn, "Shadow Ally: Empowered Blade");
    expect(empowered).toMatchObject({
      type: "enchant",
      magicalBonus: { nameAddition: "Shadow Ally", bonus: "1", mode: "add" },
    });
    expect(changeValue(empowered, "activities[enchant].name")).toBe("End Empowered Blade");
  });

  it("chooses a verax weapon's creature type with an enchantment profile and an AC5e rider per type", () => {
    const sword = named(ItemEnrichers.VeraxWeapon, "Verax Longsword", "weapon");
    expect(names(sword)).toEqual(["Choose Creature Type"]);
    const profiles = sword.effects.filter((hint: any) => hint.type === "enchant");
    const riders = sword.effects.filter((hint: any) => hint.type !== "enchant");
    expect(profiles).toHaveLength(10);
    expect(riders).toHaveLength(10);
    const dragon = effect(sword, "Verax: Dragon");
    expect(changeValue(dragon, "name")).toBe("{} (Dragon)");
    expect(changeValue(dragon, "activities[enchant].name")).toBe("Change Creature Type");
    const riderId = dragon.data.flags.ddbimporter.effectRiders[0];
    const hunts = effect(sword, "Verax: Hunts Dragon");
    expect(hunts.data._id).toBe(riderId);
    expect(hunts.options.transfer).toBe(true);
    expect(hunts.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.info" });
    // the attacking item must be the copy carrying the rider
    expect(hunts.ac5eChanges[0].value).toBe("enforceMode=normal; hasTransitDisadvantage; opponentActor.creatureType.includes('dragon') && item.id === originItem.id; name=Verax Weapon");
    // DDB's ammunition root: the launcher is the attack's item, so it keeps DDB's parse
    const root = build(ItemEnrichers.VeraxWeapon, {
      name: "Verax Weapon",
      data: { name: "Verax Weapon", type: "consumable", system: {} },
      ddbParser: { ...parser, originalName: "Verax Weapon" },
    });
    expect(root.additionalActivities).toEqual([]);
    expect(root.effects).toEqual([]);
  });

  it("splits the violet king's decrees and disables the flaw until it takes hold", () => {
    const rapier = named(ItemEnrichers.VioletKingsPromise, "Violet King's Promise", "weapon");
    expect(names(rapier)).toEqual(["Royal Protection", "Regain Charge", "Decree: Clemency", "Decree: Condemn", "Decree: Overrule"]);
    const [, regain, clemency, condemn, overrule] = rapier.additionalActivities;
    expect(regain.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "-1" });
    expect(clemency.overrides).toMatchObject({ itemConsumeValue: "2", addConsumptionScalingMax: "9", noeffect: false });
    // one die per step and no flat bonus: a 3rd-level spell heals 3d8
    expect(clemency.build.healingPart).toMatchObject({ number: 1, denomination: 8, scaling: { mode: "whole", number: 1, formula: "" } });
    expect(clemency.overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
    expect(condemn.overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
    expect(condemn.build.saveOverride).toMatchObject({ ability: ["dex"], dc: { calculation: "spellcasting" } });
    expect(condemn.overrides).toMatchObject({ itemConsumeValue: "2", data: { damage: { onSave: "half" } } });
    expect(overrule.overrides).toMatchObject({ itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "2" });
    expect(effect(rapier, "Decree: Condemned").ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.disadvantage", value: "once; 1" });
    const data: any = {
      name: "Violet King's Promise",
      system: { activities: { attack: { type: "attack", name: "" }, condemn: { type: "attack", name: "Restriction: See Condemn decree" } } },
      effects: [{ name: "Violet King's Promise", transfer: true, disabled: false }],
    };
    rapier.override.func({ enricher: { data } });
    expect(Object.keys(data.system.activities)).toEqual(["attack"]);
    expect(data.effects[0].disabled).toBe(true);
  });

  it("makes the viper khopesh's bite a half-damage save that poisons and incapacitates", () => {
    const khopesh = named(ItemEnrichers.ViperKhopesh, "Viper Khopesh", "weapon");
    expect(khopesh.clearAutoEffects).toBe(true);
    const activities: Record<string, any> = { attack: { type: "attack", name: "" }, save: { type: "save", name: "Save" } };
    khopesh.override.func({ enricher: { data: { name: "Viper Khopesh", system: { activities } } } });
    expect(activities.save).toMatchObject({
      name: "Viper's Bite",
      activation: { type: "special" },
      duration: { units: "inst" },
      damage: { onSave: "half", critical: { allow: false } },
      midiProperties: { otherActivityCompatible: false },
    });
    expect(effect(khopesh, "Viper Khopesh: Poisoned")).toMatchObject({
      activityMatch: "Save",
      statuses: ["Poisoned", "Incapacitated"],
      options: { expiry: "sourceStart" },
      data: { system: { conditions: JSON.stringify({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "poisoned" } }) } },
    });
  });

  it("enlarges the voyage collar's companion and turns vyra's cloak into a +3 longbow", () => {
    const collar = named(ItemEnrichers.VoyageCollar, "Voyage Collar");
    expect(names(collar)).toEqual(["Place the Collar", "Enlarge Companion"]);
    const enlarged = effect(collar, "Voyage Collar: Enlarged");
    expect(enlarged.options.durationSeconds).toBe(28800);
    expect(changeValue(enlarged, "system.traits.size")).toBe("lg");
    expect(changeValue(enlarged, "system.attributes.movement.speeds.walk")).toBe("10");
    const acChange = (hint: any) => hint.changes.find((change: any) => change.key === "system.attributes.ac.bonus");
    // before dnd5e 6.1 there is no armor gate: the bonus is a separate effect for an unarmored creature
    expect(acChange(enlarged)).toBeUndefined();
    const unarmored = effect(collar, "Voyage Collar: Enlarged (Unarmored)");
    expect(unarmored).toMatchObject({ activityMatch: "Enlarge Companion", options: { transfer: false } });
    expect(acChange(unarmored)).toMatchObject({ value: "2" });
    expect(acChange(unarmored).conditions).toBeUndefined();
    withSystemVersion("6.1.0", () => {
      const collar61 = named(ItemEnrichers.VoyageCollar, "Voyage Collar");
      expect(collar61.effects.map((hint: any) => hint.name)).toEqual(["Voyage Collar: Enlarged"]);
      const gated = acChange(effect(collar61, "Voyage Collar: Enlarged"));
      expect(gated.value).toBe("2");
      expect(JSON.parse(gated.conditions)).toEqual([{ o: "NOT", v: { k: "attributes.ac.equippedArmor.system.type.value", o: "in", v: ["light", "medium", "heavy"] } }]);
    });

    const cloak = named(ItemEnrichers.VyrasBrokenPath, "Vyra's Broken Path");
    expect(cloak.documentStub).toMatchObject({ documentType: "weapon", systemType: { value: "improv" } });
    expect(cloak.activity.data.visibility).toEqual({ level: { min: 1, max: 0 } });
    expect(names(cloak)).toEqual(["Transform", "Sense the Region"]);
    const bow = effect(cloak, "Longbow Form");
    expect(changeValue(bow, "system.type.baseItem")).toBe("longbow");
    expect(changeValue(bow, "system.magicalBonus")).toBe("3");
    expect(changeValue(bow, "system.proficient")).toBe("1");
    expect(changeValue(bow, "activities[attack].visibility.level.min")).toBe("0");
    expect(changeValue(bow, "activities[attack].attack.type.value")).toBe("ranged");
    const data: any = { name: "Vyra's Broken Path", effects: [{ name: "Vyra's Broken Path", system: { changes: [
      { key: "system.traits.weaponProf.custom", value: "Longbow" },
      { key: "system.skills.ste.roll.mode", value: "1" },
    ] } }] };
    cloak.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.skills.ste.roll.mode"]);
    // the Stealth Advantage lasts only while the item is still the improvised cloak
    expect(data.effects[0].system.conditions).toBe(JSON.stringify({ k: "item.type.value", o: "exact", v: "improv" }));
  });

  it("gives the vain virtuoso a d4 of their own and a curse dealing the die's number", () => {
    const violin = named(ItemEnrichers.VainVirtuososViolin, "Vain Virtuoso's Violin");
    expect(violin.stopDefaultActivity).toBe(true);
    expect(names(violin)).toEqual(["Curse of Doubt", "Virtuoso's Inspiration", "Curse: Lost Faith"]);
    expect(violin.additionalActivities[1].overrides.data.roll.formula).toBe("1d4");
    expect(violin.additionalActivities[2].build.damageParts[0]).toMatchObject({ bonus: "0", types: ["psychic"] });
    // the ignore rules ride on the applied curse, so unequipping the violin does not suppress them
    expect(violin.effects.map((hint: any) => [hint.name, hint.activityMatch, hint.options.transfer])).toEqual([["Curse of Doubt", "Curse of Doubt", false]]);
    setDnd5e61Features(true);
    try {
      const curse = effect(violin, "Curse of Doubt");
      expect(curse.changes.map((change: any) => change.type)).toEqual(["dnd5e.damage.ignore.resistance", "dnd5e.damage.ignore.immunity"]);
      // both rules: psychic damage, scoped to the violin's own identifier
      for (const change of curse.changes) {
        expect(change).toMatchObject({ value: "psychic" });
        expect(JSON.stringify(change)).toContain("item.identifier");
        expect(JSON.stringify(change)).toContain("ddbimporter-self-identifier");
      }
    } finally {
      setDnd5e61Features(false);
    }
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, W part 1 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("builds the wands' casts the description has lost, and their own properties", () => {
    const gilding = named(ItemEnrichers.WandOfGilding, "Wand of Gilding");
    expect(gilding.noDescriptionSpells).toBe(true);
    const casts = gilding.additionalActivities.filter((candidate: any) => candidate.init?.type === "cast");
    expect(casts.map((cast: any) => cast.init.name)).toEqual(["Alter Self", "Charm Person", "Enthrall", "Hypnotic Pattern"]);
    expect(casts[1].build.spellOverride).toMatchObject({ level: 2, challenge: { save: "15", override: true } });
    expect(casts.every((cast: any) => cast.overrides.itemConsumeValue === "1")).toBe(true);
    expect(activity(gilding, "Gild").overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(activity(gilding, "Gild").build.targetOverride.affects.type).toBe("creatureOrObject");
    expect(gilding.override.retainActivityUseSpent).toEqual(["Gild"]);
    expect(activity(gilding, "Silver Tongue").build.activationOverride.type).toBe("reaction");
    const tongue = gilding.effects.filter((hint: any) => hint.name === "Wand of Gilding: Silver Tongue");
    expect(tongue).toHaveLength(2);
    expect(tongue[0].ac5eChanges.map((change: any) => change.value)).toEqual(["once; ability.cha", "once; ability.cha"]);
    expect(tongue[1].changes.map((change: any) => change.key)).toEqual(["system.abilities.cha.check.roll.mode", "system.abilities.cha.save.roll.mode"]);
    expect(names(gilding)).toContain("Last Charge Check");

    const merriment = named(ItemEnrichers.WandOfMerriment, "Wand of Merriment");
    expect(merriment.override.uses).toMatchObject({ max: "10", recovery: [{ period: "dawn", formula: "1d6 + 4" }] });
    const merrimentCasts = merriment.additionalActivities.filter((candidate: any) => candidate.init?.type === "cast");
    expect(merrimentCasts.map((cast: any) => [cast.init.name, cast.overrides.itemConsumeValue])).toEqual([
      ["Create Food and Water", "3"],
      ["Goodberry", "1"],
      ["Tasha's Hideous Laughter", "1"],
      ["Otto's Irresistible Dance", "6"],
    ]);
    expect(activity(merriment, "Dashing through the Snow").overrides.itemConsumeValue).toBe("2");
    // DDB's +2 to the Charisma score is the +2 to Charisma checks
    const data: any = {
      name: "Wand of Merriment",
      effects: [{ name: "Wand of Merriment", system: { changes: [{ key: "system.abilities.cha.value", value: "2" }, { key: "system.abilities.cha.save.roll.bonus", value: "2" }] } }],
    };
    merriment.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.abilities.cha.check.roll.bonus", "system.abilities.cha.save.roll.bonus"]);

    const dowsing = named(ItemEnrichers.WandOfDowsing, "Wand of Dowsing");
    expect(dowsing.override.uses).toMatchObject({ max: "3", recovery: [{ formula: "1d3" }] });
  });

  it("gives the necrosis wand charge-gated resistance and both inflict wounds casts", () => {
    const wand = named(ItemEnrichers.WandOfNecrosis, "Wand of Necrosis");
    // DDB's flat 1-charge cast gives way to the built one, which scales a charge per level
    const touch = activity(wand, "Inflict Wounds");
    expect(touch.overrides).toMatchObject({ addSpellUuid: "Inflict Wounds", itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value" });
    expect(touch.build.spellOverride.spellbook).toBe(true);
    const ranged = activity(wand, "Inflict Wounds (30 Feet)");
    expect(ranged.init.type).toBe("cast");
    expect(ranged.init.id).not.toBe(touch.init.id);
    expect(ranged.build.spellOverride.spellbook).toBe(false);
    expect(ranged.overrides).toMatchObject({ addSpellUuid: "Inflict Wounds", itemConsumeValue: "2", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value - 1" });
    expect(ranged.overrides.data.range).toMatchObject({ value: "30", units: "ft" });
    // the fallback, kept when the spell does not link, scales its charges the same way
    expect(activity(wand, "Cast Inflict Wounds").overrides).toMatchObject({ itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value" });
    const resistance = effect(wand, "Wand of Necrosis: Necrotic Resistance");
    expect(resistance.options.transfer).toBe(true);
    expect(JSON.parse(resistance.data.system.conditions)).toEqual({ k: "item.uses.spent", o: "lt", v: 7 });
  });

  it("strings a puppet with one charge per string and an effect per strung place", () => {
    const wand = named(ItemEnrichers.WandOfPuppetry, "Wand of Puppetry");
    expect(wand.activity.name).toBe("Break Free");
    expect(names(wand)).toEqual(["Attach Strings", "Strung Arm", "Drop Items", "Force Speech", "Cast Dominate Person", "Last Charge Check"]);
    const attach = activity(wand, "Attach Strings");
    // as many strings as the target has limbs and charges allow; midi asks which effect to apply
    expect(attach.overrides).toMatchObject({ itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value", noeffect: false });
    expect(attach.overrides.data.midiProperties).toEqual({ chooseEffects: true });
    expect(activity(wand, "Strung Arm").overrides.data.duration).toMatchObject({ units: "inst" });
    expect(activity(wand, "Drop Items").build.saveOverride).toMatchObject({ ability: ["str"], dc: { formula: "16" } });
    expect(wand.effects.map((hint: any) => hint.name)).toEqual([
      "Wand of Puppetry: Strung Head",
      "Wand of Puppetry: Strung Leg",
      "Wand of Puppetry: Strung Legs",
      "Wand of Puppetry: Strung Arm",
    ]);
    expect(effect(wand, "Wand of Puppetry: Strung Head").changes.map((change: any) => change.key)).toContain("system.attributes.concentration.roll.mode");
    expect(effect(wand, "Wand of Puppetry: Strung Legs").changes[0]).toMatchObject({ key: "system.attributes.movement.bonus", value: "-30" });
  });

  it("adds the wager roll, the spear's bonus attack and the staff's orb", () => {
    const wager = named(ItemEnrichers.WarsWager, "War's Wager", "weapon");
    expect(names(wager)).toEqual(["Wager", "Ricochet"]);
    expect(activity(wager, "Wager").overrides.data.roll).toMatchObject({ formula: "1d20" });
    for (const name of ["Wager", "Ricochet"]) {
      expect(activity(wager, name).overrides.data.midiProperties, name).toEqual({ otherActivityCompatible: false });
    }

    const spear = named(ItemEnrichers.WardancersSpear, "Wardancer's Spear", "weapon");
    const bonus = activity(spear, "Bonus Attack");
    expect(bonus.build.activationOverride.type).toBe("bonus");
    // no ability modifier unless it is negative
    expect(bonus.overrides.data.damage).toMatchObject({ includeBase: false, parts: [{ number: 1, denomination: 6, bonus: "min(@mod, 0)" }] });

    const staff = named(ItemEnrichers.WardingStaff, "Warding Staff", "weapon");
    expect(names(staff)).toEqual(["Take the Orb", "Orb Teleport"]);
    expect(activity(staff, "Orb Teleport").init.type).toBe("teleport");
    expect(staff.additionalActivities.every((candidate: any) => candidate.overrides.data.midiProperties.otherActivityCompatible === false)).toBe(true);
    const bond = effect(staff, "Warding Staff: Warding Bond");
    expect(bond.changes[0]).toMatchObject({ key: "system.traits.dr.value", value: "ALL" });
    expect(bond.changes).toHaveLength(8);
    expect(effect(staff, "Warding Staff: Brazier Light").options.transfer).toBe(true);
    expect(effect(staff, "Warding Staff: Brazier Light").tokenChanges).toHaveLength(2);
    // the radiant die moves from the attack to an enchantment gated on attunement
    expect(staff.activity.data.damage).toEqual({ includeBase: true, parts: [] });
    expect(effect(staff, "Warding Staff: Radiant Damage").type).toBe("enchant");
  });

  it("gives the anchor's teleport a use restored by hand and the waterskin its servings", async () => {
    const anchor = named(ItemEnrichers.WarpAnchor, "Warp Anchor");
    expect(anchor.activity.name).toBe("Split or Recombine");
    expect(anchor.override.retainActivityUseSpent).toBe(true);
    expect(activity(anchor, "Cast Teleport").overrides.data.uses).toEqual({ spent: 0, max: "1", recovery: [] });
    // the fallback left when the spell is missing keeps the id a linked cast would have
    const anchorData: any = {
      name: "Warp Anchor",
      type: "equipment",
      system: { activities: { fallback0000000: { _id: "fallback0000000", type: "utility", name: "Cast Teleport", uses: { spent: 1, max: "1", recovery: [] } } } },
    };
    const unlinked = build(ItemEnrichers.WarpAnchor, { name: "Warp Anchor", is2014: true, data: anchorData, ddbParser: { ...parser, data: anchorData, originalName: "Warp Anchor" } });
    await unlinked.cleanup();
    const [stableId, survivor] = Object.entries(anchorData.system.activities)[0] as [string, any];
    expect(Object.keys(anchorData.system.activities)).toHaveLength(1);
    expect(survivor).toMatchObject({ _id: stableId, name: "Cast Teleport", uses: { spent: 1 } });
    expect(stableId).not.toBe("fallback0000000");

    const skin = named(ItemEnrichers.WaterskinOfVoices, "Waterskin of Voices");
    expect(skin.override.uses).toMatchObject({ max: "10", recovery: [] });
    expect(skin.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
  });

  it("crashes the wavecutter's wave from every record, and binds with the wasp needles", () => {
    for (const [name, type] of [["Wavecutter Greataxe", "weapon"], ["Wavecutter", "consumable"]]) {
      const axe = named(ItemEnrichers.Wavecutter, name, type === "weapon" ? "weapon" : "ammunition", type);
      const wave = activity(axe, "Crashing Wave");
      expect(wave.build.saveOverride).toMatchObject({ ability: ["dex"], dc: { formula: "15" } });
      expect(wave.build.targetOverride.template).toMatchObject({ type: "cone", size: "30" });
      expect(wave.overrides).toMatchObject({ itemConsumeValue: "1" });
      expect(wave.overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
      expect(effect(axe, "Status: Prone").activityMatch).toBe("Crashing Wave");
      expect(axe.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    }

    const needles = named(ItemEnrichers.WeavingWaspNeedles, "Weaving Wasp Needles", "weapon");
    expect(names(needles)).toEqual(["Bind", "Release", "Escape Check", "Sew"]);
    expect(activity(needles, "Escape Check").build.checkOverride).toMatchObject({ ability: "str", dc: { formula: "13" } });
    expect(effect(needles, "Weaving Wasp Needles: Bound")).toMatchObject({ statuses: ["Restrained"], options: { durationSeconds: null } });
    expect(needles.additionalActivities.every((candidate: any) => candidate.overrides.data.midiProperties.otherActivityCompatible === false)).toBe(true);
    const thrown = { type: "weapon", system: { properties: ["fin", "thr", "amm", "mgc"], ammunition: { type: "blowgunNeedle" } } };
    needles.override.func({ enricher: { data: thrown } });
    expect(thrown.system).toEqual({ properties: ["fin", "thr", "mgc"], ammunition: { type: "" } });

    const sphere = named(ItemEnrichers.WayfinderSphere, "Wayfinder Sphere");
    expect(sphere.activity.name).toBe("Activate or Deactivate");
    expect(names(sphere)).toEqual(["Display Map", "Hover", "Guide"]);
  });
});

describe("The Griffon's Saddlebag: Book Two item pass, W part 2 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: true,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 156, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  const midiOff = (enricher: any) => enricher.additionalActivities.every((candidate: any) => candidate.overrides.data.midiProperties.otherActivityCompatible === false);

  it("gives every webgrip bow a web shot and a spider summon on its own daily use", () => {
    const bow = named(ItemEnrichers.WebgripBow, "Webgrip Longbow", "weapon");
    expect(bow.stopDefaultActivity).toBe(false);
    expect(names(bow)).toEqual(["Lace Arrow", "Web Shot", "Summon Spiders"]);
    // the charge goes when the arrow is fired, hit or miss, not on the save
    expect(activity(bow, "Lace Arrow").overrides).toMatchObject({ itemConsumeValue: "1", addItemConsume: true });
    expect(activity(bow, "Web Shot").overrides.noConsumeTargets).toBe(true);
    const summon = activity(bow, "Summon Spiders");
    // the summon spends its own use, not a charge
    expect(summon.overrides).toMatchObject({ noConsumeTargets: true, addActivityConsume: true, data: { uses: { max: "1", recovery: [{ period: "dawn" }] } } });
    expect(summon.overrides.profileKeys.map((profile: any) => profile.count)).toEqual(["2", "1"]);
    expect(midiOff(bow)).toBe(true);
    expect(effect(bow, "Webgrip Bow: Webbed")).toMatchObject({ statuses: ["Restrained"], options: { expiry: "sourceEnd" } });

    const root = named(ItemEnrichers.WebgripBow, "Webgrip Bow", "ammunition", "consumable");
    expect(root.stopDefaultActivity).toBe(true);
    expect(activity(root, "Web Shot").build.rangeOverride.units).toBe("spec");
    expect(root.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "recoverAll" }] });
  });

  it("gives whirling weapons a bonus attack with the modifier only when negative", async () => {
    const sword = named(ItemEnrichers.WhirlingWeapons, "Whirling Longsword", "weapon");
    expect(names(sword)).toEqual(["Bonus Attack"]);
    expect(activity(sword, "Bonus Attack").build).toMatchObject({ generateRange: false, activationOverride: { type: "bonus" } });
    sword.data.system = {
      damage: { base: { number: 1, denomination: 8, bonus: "", types: ["slashing"] } },
      activities: { bonus: { name: "Bonus Attack", type: "attack", damage: { includeBase: false, parts: [] } } },
    };
    await sword.cleanup();
    expect(sword.data.system.activities.bonus.damage).toMatchObject({ includeBase: false, parts: [{ number: 1, denomination: 8, bonus: "min(@mod, 0)", types: ["slashing"] }] });
    const root = named(ItemEnrichers.WhirlingWeapons, "Whirling Weapons", "ammunition", "consumable");
    expect(names(root)).toEqual([]);
    expect(root.stopDefaultActivity).toBe(false);
  });

  it("builds the tea, the wildfire detonation and the wildskin floor", () => {
    const tea = named(ItemEnrichers.WidowsTea, "Widow's Tea");
    expect(tea.activity).toMatchObject({ itemConsumeValue: "@item.uses.max", data: { damage: { onSave: "half" } } });
    expect(tea.override.uses).toMatchObject({ max: "5", recovery: [{ period: "day", type: "formula", formula: "1" }] });
    expect(effect(tea, "Widow's Tea: Paralyzed").midiChanges[0].key).toBe("flags.midi-qol.OverTime");

    const arrow = named(ItemEnrichers.WildfireAmmunition, "Wildfire Arrow", "ammunition", "consumable");
    expect(arrow.activity).toMatchObject({ activationType: "bonus", noConsumeTargets: true, addConsumptionScalingMax: "4" });
    expect(arrow.activity.data.target.template).toMatchObject({ type: "cylinder", size: "20", height: "40" });
    expect(arrow.activity.data.damage.parts[0]).toMatchObject({ number: 4, denomination: 8, scaling: { mode: "whole", number: 2 } });

    const armor = named(ItemEnrichers.WildskinArmor, "Wildskin Armor");
    expect(armor.activity).toMatchObject({ addItemConsume: true, targetType: "creature" });
    expect(armor.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(effect(armor, "Wildskin Armor: Reinforced Form").changes[0]).toMatchObject({ key: "system.attributes.ac.min", value: "14 + min(@abilities.dex.mod, 2)" });
  });

  it("builds the wind and whirl throws and its thrown range", () => {
    const blades = named(ItemEnrichers.WindAndWhirl, "Wind and Whirl", "weapon");
    expect(names(blades)).toEqual(["Whirlwind", "Flung Into an Object", "Flung Into a Creature"]);
    expect(activity(blades, "Whirlwind").build.targetOverride.template).toMatchObject({ type: "cylinder", size: "15", height: "30" });
    expect(activity(blades, "Whirlwind").overrides.data.damage.onSave).toBe("half");
    expect(activity(blades, "Flung Into a Creature").overrides.addConsumptionScalingMax).toBe("2");
    expect(midiOff(blades)).toBe(true);
    expect(blades.effects[0].activitiesMatch).toEqual(["Whirlwind", "Flung Into a Creature"]);
    expect(blades.override.data.system.range).toEqual({ value: 20, long: 60, units: "ft" });
    expect(blades.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const weapon = { type: "weapon", system: { properties: ["fin", "lgt", "thr"] } };
    blades.override.func({ enricher: { data: weapon } });
    expect(weapon.system.properties).toContain("ret");
  });

  it("builds the wraps' lash and sand blast and drops DDB's stray attack bonus", () => {
    const wraps = named(ItemEnrichers.WrapsOfTheRestless, "Wraps of the Restless");
    expect(activity(wraps, "Lash Out").overrides.data).toMatchObject({ attack: { bonus: "7", flat: true, type: { classification: "spell" } }, visibility: { requireMagic: true } });
    expect(activity(wraps, "Sand Blast").overrides).toMatchObject({ addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value" });
    const curse = effect(wraps, "Wraps of the Restless: Curse").ac5eChanges;
    expect(curse).toHaveLength(2);
    // a save with no originating activity would read the user's target as the opponent
    expect(curse.find((change: any) => change.key.endsWith("save.disadvantage")).value).toMatch(/^hasSave && /);
    expect(wraps.override.uses).toMatchObject({ max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] });
    const data = { name: "Wraps of the Restless", effects: [{ name: "Wraps of the Restless", system: { changes: [{ key: "system.traits.dr.value", value: "necrotic" }, { key: "system.rolls.attack.msak.bonus", value: "7" }] } }] };
    wraps.override.func({ enricher: { data } });
    expect(data.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.traits.dr.value"]);
  });

  it("gives each wyrmshide bow its own cowl and the root one per energy", () => {
    const red = named(ItemEnrichers.WyrmshideBow, "Wyrmshide Bow (Red)", "weapon");
    expect(names(red)).toEqual(["Draconic Cowl", "Cowl Temporary Hit Points"]);
    expect(midiOff(red)).toBe(true);
    const cowl = effect(red, "Wyrmshide Bow: Draconic Cowl");
    expect(cowl.type).toBe("enchant");
    expect(cowl.changes[0]).toMatchObject({ key: "damage", value: "1d8[fire]" });
    const rider = effect(red, "Wyrmshide Bow: Draconic Cowl: Resistance");
    expect(cowl.data.flags.ddbimporter.effectRiders).toEqual([rider.data._id]);
    expect(cowl.data.flags.ddbimporter.activityRiders).toEqual([activity(red, "Cowl Temporary Hit Points").init.id]);
    // the second use ends the cowl and must not spend the spent dawn use
    expect(cowl.changes.find((change: any) => change.key === "activities[enchant].consumption.targets")).toMatchObject({ value: "[]" });
    expect(cowl.changes.find((change: any) => change.key === "activities[enchant].name")).toMatchObject({ value: "End Draconic Cowl" });
    expect(red.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    // granted once per cowl, not on every use of the rider copy
    expect(activity(red, "Cowl Temporary Hit Points").overrides).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
    expect(rider.changes[0].value).toBe("fire");

    const root = named(ItemEnrichers.WyrmshideBow, "Wyrmshide Bow", "weapon");
    expect(root.effects.filter((hint: any) => hint.type === "enchant").map((hint: any) => hint.name)).toEqual(
      ["Acid", "Cold", "Fire", "Lightning", "Poison"].map((energy) => `Wyrmshide Bow: Draconic Cowl (${energy})`),
    );
    const data = { name: "Wyrmshide Bow", effects: [{ name: "Wyrmshide Bow", system: { changes: [{ key: "system.traits.dr.value", value: "fire" }] } }] };
    root.override.func({ enricher: { data } });
    expect(data.effects).toEqual([]);
  });

  it("casts the harbinger's hunter's mark at three levels and leads the hunt on hit dice", () => {
    const armor = named(ItemEnrichers.YellowHarbingersPath, "Yellow Harbinger's Path (Hide)");
    const casts = armor.additionalActivities.filter((candidate: any) => candidate.init?.type === "cast");
    expect(activity(armor, "Cast Hunter's Mark").overrides).toMatchObject({ itemConsumeValue: "1", addScalingMode: "amount", addConsumptionScalingMax: "3" });
    expect(casts.map((cast: any) => [cast.init.name, cast.overrides.itemConsumeValue, cast.build.spellOverride.level, cast.build.spellOverride.spellbook])).toEqual([
      ["Hunter's Mark", "1", null, true],
      ["Hunter's Mark (3rd Level)", "2", 3, false],
      ["Hunter's Mark (5th Level)", "3", 5, false],
    ]);
    expect(new Set(casts.map((cast: any) => cast.init.id)).size).toBe(3);
    expect(activity(armor, "Lead the Hunt").overrides.additionalConsumptionTargets).toEqual([{ type: "hitDice", target: "smallest", value: "2", scaling: { mode: "", formula: "" } }]);
    expect(activity(armor, "From Sky to Earth!").overrides.itemConsumeValue).toBe("4");
    expect(effect(armor, "Yellow Harbinger's Path: Lead the Hunt").changes[0].key).toBe("system.attributes.init.roll.mode");
    expect(effect(armor, "Yellow Harbinger's Path: Lead the Hunt (Stealth)")).toMatchObject({ activityMatch: "Lead the Hunt", changes: [{ key: "system.skills.ste.roll.bonus", value: "5" }] });
    expect(armor.override.uses).toMatchObject({ max: "7", recovery: [{ period: "dawn" }] });
  });

  it("builds the sour's drink, the blade's blood drinker and the smaller items", () => {
    const uncommon = named(ItemEnrichers.WispySour, "Wispy Sour (Uncommon)", "potion", "consumable");
    expect(names(uncommon)).toEqual(["Wisp Fragment"]);
    expect(uncommon.override).toMatchObject({ spendOwnQuantity: true });
    expect(names(named(ItemEnrichers.WispySour, "Wispy Sour (Common)", "potion", "consumable"))).toEqual([]);

    const blade = named(ItemEnrichers.XibalbanBlade, "Xibalban Blade", "weapon");
    expect(activity(blade, "Blood Drinker").overrides).toMatchObject({ allowCritical: true, data: { midiProperties: { otherActivityCompatible: false } } });
    expect(names(blade)).toEqual(["Blood Drinker", "Cast Conjure Elemental"]);

    expect(named(ItemEnrichers.WyrmlingWristlet, "Wyrmling Wristlet").override.uses).toMatchObject({ max: "9", recovery: [] });
    const boots = named(ItemEnrichers.WindRiders, "Wind Riders");
    expect(boots.stopDefaultActivity).toBe(true);
    expect(boots.override.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    expect(activity(boots, "Cast Gaseous Form").overrides.data.duration).toMatchObject({ value: "1", units: "minute", concentration: true });
    expect(named(ItemEnrichers.WindUpMerchant, "Wind-Up Merchant").activity.data.roll.formula).toBe("3d12");
    expect(named(ItemEnrichers.WispCloak, "Wisp Cloak").activity.data.range).toMatchObject({ value: "10", units: "ft" });
    expect(named(ItemEnrichers.WhispergustMote, "Whispergust Mote").activity.targetType).toBe("self");
  });
});

describe("The Griffon's Saddlebag: Book One item pass, batch 1 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment") => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: false,
      data,
      ddbParser: { ...parser, data, parsingType, originalName: name, ddbName: name, ddbDefinition: { description: "", sources: [{ sourceId: 229, sourceType: 1 }] } },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  const midiOff = (enricher: any) => enricher.additionalActivities.every((candidate: any) => candidate.overrides.data.midiProperties.otherActivityCompatible === false);

  it("gives each spite weapon an attack one point stronger, typed as the weapon, and leaves the root alone", () => {
    const dagger = named(ItemEnrichers.WeaponOfSpite, "Dagger of Spite", "weapon");
    expect(dagger.stopDefaultActivity).toBe(false);
    expect(names(dagger)).toEqual(["Spiteful Attack"]);
    expect(activity(dagger, "Spiteful Attack").overrides.data).toMatchObject({ visibility: { requireMagic: true }, attack: { bonus: "1" }, damage: { includeBase: true, parts: [{ bonus: "1" }] } });
    const id = activity(dagger, "Spiteful Attack").init.id;
    const doc = {
      system: {
        damage: { base: { number: 1, denomination: 4, types: ["piercing"] } },
        activities: { [id]: { name: "Spiteful Attack", type: "attack", damage: { includeBase: true, parts: [{ bonus: "1", types: [] }] } } },
      },
    };
    dagger.override.func({ enricher: { data: doc } });
    expect(doc.system.activities[id].damage.parts[0].types).toEqual(["piercing"]);

    const root = named(ItemEnrichers.WeaponOfSpite, "Weapon of Spite", "ammunition", "consumable");
    expect(root.stopDefaultActivity).toBe(false);
    expect(names(root)).toEqual([]);
  });

  it("moors and walls off on every hit, the root included", () => {
    for (const [Enricher, name, rootName, feature] of [
      [ItemEnrichers.WeaponOfMooring, "Warhammer of Mooring", "Weapon of Mooring", "Moored"],
      [ItemEnrichers.BattlementBow, "Battlement Longbow", "Battlement Bow", "Barrier"],
    ] as const) {
      const weapon = named(Enricher, name, "weapon");
      expect(names(weapon)).toEqual([feature]);
      expect(midiOff(weapon)).toBe(true);
      const root = named(Enricher, rootName, "ammunition", "consumable");
      expect(root.stopDefaultActivity).toBe(true);
      expect(names(root)).toEqual([feature]);
    }
    const hammer = named(ItemEnrichers.WeaponOfMooring, "Warhammer of Mooring", "weapon");
    expect(effect(hammer, "Weapon of Mooring: Moored")).toMatchObject({ options: { expiry: "targetEnd" }, changes: [{ value: "-5" }] });
    const doc = { type: "weapon", system: { properties: ["ver"] } };
    hammer.override.func({ enricher: { data: doc } });
    expect(doc.system.properties).toEqual(expect.arrayContaining(["ver", "hvy"]));
  });

  it("swaps Bolt's die for lightning, needs no ammunition and drops the doubled die the parser adds to its attack", () => {
    const bolt = named(ItemEnrichers.Bolt, "Bolt", "weapon");
    expect(bolt.override.data.system.damage.base).toMatchObject({ number: 1, denomination: 12, types: ["lightning"] });
    const doc = {
      system: {
        properties: ["amm", "hvy", "lod", "two", "mgc"],
        ammunition: { type: "crossbowBolt" },
        activities: { a: { type: "attack", damage: { parts: [{ number: 1, denomination: 12, types: ["lightning"] }, { number: 1, denomination: 6, types: ["lightning"] }] } } },
      },
    };
    bolt.override.func({ enricher: { data: doc } });
    expect(doc.system.activities.a.damage.parts).toEqual([{ number: 1, denomination: 6, types: ["lightning"] }]);
    expect(doc.system.properties).toEqual(["hvy", "lod", "two", "mgc"]);
    expect(doc.system.ammunition.type).toBe("");
    // no cap on the tens of damage it counts
    expect(activity(bolt, "Lightning Rod").overrides.addConsumptionScalingMax).toBe("");
  });

  it("lights acidlight ammunition on a hit without adding its acid to the hit", () => {
    const arrow = named(ItemEnrichers.AcidlightAmmunition, "Acidlight Arrow", "ammunition", "consumable");
    // the lit effect comes from a utility, so a midi use rolls no damage on the hit
    expect(arrow.type).toBe("utility");
    expect(arrow.activity).toMatchObject({ name: "Lodge", noConsumeTargets: true, removeDamageParts: true });
    expect(activity(arrow, "Acid Burn").build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["acid"] });
    expect(activity(arrow, "Acid Burn").overrides.noeffect).toBe(true);
    // the OverTime rolls the burn, so midi leaves it off the hit
    expect(activity(arrow, "Acid Burn").overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
    const lit = effect(arrow, "Acidlight Ammunition: Lit");
    expect(lit.activityMatch).toBe("Lodge");
    expect(lit.changes.map((change: any) => change.key)).toEqual(["system.skills.ste.roll.mode", "token.light.dim"]);
    expect(lit.midiChanges[0].value).toMatch(/^turn=start,damageRoll=1d4,damageType=acid/);
    const doc = { system: { damage: { base: { number: 1, denomination: 4, types: ["acid"] } } } };
    arrow.override.func({ enricher: { data: doc } });
    expect(doc.system.damage.base).toMatchObject({ number: null, denomination: null, types: [] });
  });

  it("reflects spells for a scaling charge cost and casts shield once a short rest", async () => {
    const mirror = named(ItemEnrichers.ArcaneMirror, "Arcane Mirror");
    expect(mirror.activity).toMatchObject({ activationType: "reaction", addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "6" });
    expect(mirror.activity.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 1, denomination: 8, scaling: { mode: "whole", number: 1 } }] });
    expect(names(mirror)).toEqual(["Shield", "Cast Shield"]);
    expect(activity(mirror, "Shield").overrides.data.uses.recovery).toEqual([{ period: "sr", type: "recoverAll" }]);
    const casts = await parsedCasts(ItemEnrichers.ArcaneMirror, ["Shield"]);
    expect(casts.Shield.activation).toMatchObject({ type: "reaction", override: true });
  });

  it("casts the goggles' spells without concentration and hunter's mark at level 3", async () => {
    const casts = await parsedCasts(ItemEnrichers.BloodscryerOculus, ["Hunter's Mark", "Locate Creature", "Scrying"]);
    expect(casts["Hunter's Mark"].spell.level).toBe(3);
    // each keeps its own casting time
    expect(casts["Hunter's Mark"].activation).toMatchObject({ type: "bonus", value: 1 });
    expect(casts.Scrying.activation).toMatchObject({ type: "minute", value: 10 });
    expect(casts.Scrying.spell.level).toBeUndefined();
    for (const cast of Object.values(casts)) expect(cast.spell.properties).toContain("concentration");
  });

  it("puts the curse, the flight and the bonus action casts on the boots", async () => {
    const boots = named(ItemEnrichers.BootsOfDendallen, "Boots of Dendallen");
    // the curse strikes when the boots go on, before attunement
    expect(boots.activity).toMatchObject({ name: "Curse", noConsumeTargets: true, data: { visibility: { requireMagic: false }, damage: { onSave: "none" } } });
    expect(boots.activity.data.damage.parts).toHaveLength(1);
    expect(names(boots)).toEqual(["Tear Free", "Cast Expeditious Retreat", "Cast Misty Step"]);
    // cursed boots can come off before they are ever attuned
    expect(activity(boots, "Tear Free").overrides.data.visibility).toEqual({ requireMagic: false });
    // the curse penalties come with the failed save, not with wearing the boots
    expect(boots.clearAutoEffects).toBe(true);
    expect(effect(boots, "Boots of Dendallen: Cursed")).toMatchObject({ activityMatch: "Curse", options: { transfer: false, expiry: null } });
    expect(effect(boots, "Boots of Dendallen: Shadow Flight").changes.map((change: any) => change.key))
      .toEqual(["system.attributes.movement.speeds.fly", "system.attributes.movement.hover"]);
    const casts = await parsedCasts(ItemEnrichers.BootsOfDendallen, ["Misty Step", "Expeditious Retreat"]);
    expect(casts["Misty Step"].activation).toMatchObject({ type: "bonus", override: true });
  });

  it("gives the toy, the brooch and the ring uses that never come back by themselves", () => {
    const bird = named(ItemEnrichers.BirdOfAFeather, "Bird of a Feather (Uncommon)");
    expect(bird.clearAutoEffects).toBe(true);
    expect(bird.activity).toMatchObject({ addActivityConsume: true, data: { uses: { max: "1", recovery: [] }, duration: { concentration: true } } });
    const brooch = named(ItemEnrichers.BroochOfManySizes, "Brooch of Many Sizes");
    expect(names(brooch)).toEqual(["Overload", "Cast Enlarge/Reduce", "Overload Backlash"]);
    expect(activity(brooch, "Overload").overrides).toMatchObject({ noConsumeTargets: false, addActivityConsume: true, data: { uses: { max: "1", recovery: [] } } });
    expect(effect(brooch, "Brooch of Many Sizes: Overload Backlash")).toMatchObject({ statuses: ["Incapacitated"], options: { expiry: "sourceEnd" } });
    const band = named(ItemEnrichers.BandOfMirroredEssence, "Band of Mirrored Essence");
    expect(band.activity).toMatchObject({ activationType: "reaction", data: { uses: { max: "1", recovery: [] } } });
    expect(names(band)).toEqual(["Assume Appearance", "Assume Feature"]);
  });

  it("keeps the reactions that never follow a hit manual in midi and lets the axe beak stack", () => {
    expect(named(ItemEnrichers.ArcaneMirror, "Arcane Mirror").activity.midiManualReaction).toBe(true);
    expect(named(ItemEnrichers.BandOfMirroredEssence, "Band of Mirrored Essence").activity.midiManualReaction).toBe(true);
    const axe = named(ItemEnrichers.AxeBeakTomahawk, "Axe Beak Tomahawk", "weapon");
    expect(effect(axe, "Axe Beak Tomahawk: Grounded").daeStackable).toBe("multi");
  });

  it("keeps the side activities off midi's hit path and the magic ones hidden until attuned", () => {
    // a natural 20 earns the gold once per 12 hours, so midi must not spend the use on every hit
    expect(midiOff(named(ItemEnrichers.BattleTax, "Battle Tax", "weapon"))).toBe(true);
    // the attack-visibility default skips attacks, so the crimson dagger states it
    const dagger = named(ItemEnrichers.BloodmageDagger, "Bloodmage Dagger", "weapon");
    expect(activity(dagger, "Crimson Dagger").overrides.data.visibility).toEqual({ requireMagic: true });
    // one charge per rerolled die, up to the charges left
    expect(named(ItemEnrichers.AmuletOfEquilibrium, "Amulet of Equilibrium").activity.addConsumptionScalingMax).toBe("@item.uses.value");
  });

  it("takes the dagger's magic bonus back off the crimson dagger's spell attack", () => {
    const dagger = named(ItemEnrichers.BloodmageDagger, "Bloodmage Dagger", "weapon");
    expect(dagger.override.uses).toMatchObject({ max: "5", recovery: [{ period: "dusk", formula: "1d3 + 2" }] });
    const doc = {
      system: {
        magicalBonus: 1,
        activities: {
          d: { name: "", type: "attack", attack: { bonus: "", type: { value: "melee", classification: "spell" } } },
          c: { name: "Crimson Dagger", type: "attack", attack: { bonus: "", type: { value: "melee", classification: "spell" } } },
        },
      },
    };
    dagger.override.func({ enricher: { data: doc } });
    // the spell attack takes your Proficiency Bonus once whatever the dagger's proficiency, and no +1
    expect(doc.system.activities.c.attack).toMatchObject({ bonus: "@attributes.prof - @item.prof.flat - 1", type: { classification: "spell" } });
    // the plain dagger strike is a weapon attack, whatever the parser read from the text
    expect(doc.system.activities.d.attack).toMatchObject({ bonus: "", type: { classification: "weapon" } });
  });

  it("leaves a fallback for every cast the circlet, goggles and pendant make", async () => {
    expect(names(named(ItemEnrichers.AvianCirclet, "Avian Circlet"))).toEqual(["Cast Animal Messenger", "Cast Speak with Animals"]);
    const avianCasts = await parsedCasts(ItemEnrichers.AvianCirclet, ["Animal Messenger", "Speak with Animals"]);
    for (const cast of Object.values(avianCasts)) expect(cast.activation.condition).toContain("Fly Speed");
    const goggles = named(ItemEnrichers.BloodscryerOculus, "Bloodscryer Oculus");
    expect(names(goggles)).toEqual(["Cast Hunter's Mark", "Cast Locate Creature", "Cast Scrying"]);
    expect(activity(goggles, "Cast Scrying").overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn" }] });
    const pendant = named(ItemEnrichers.BorealPendant, "Boreal Pendant");
    expect(pendant.additionalActivities.map((cast: any) => cast.overrides.itemConsumeValue)).toEqual(["1", "1", "3", "4"]);
  });

  it("deploys the net on a primed hit with no action and frees creatures from the net and the rope", () => {
    const spear = named(ItemEnrichers.BountyHunterEnforcer, "Bounty Hunter Enforcer", "weapon");
    expect(names(spear)).toEqual(["Deploy Net", "Prime Net", "Primed Net", "Escape the Net", "Retract Net"]);
    // the two net names would otherwise truncate to one id and the second activity replace the first
    const ids = spear.additionalActivities.map((netActivity: any) => netActivity.init.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(activity(spear, "Primed Net").build.activationOverride.type).toBe("special");
    expect(activity(spear, "Escape the Net").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"], dc: { formula: "10" } });
    // the rod's DC follows its length, so the card sets none
    expect(activity(named(ItemEnrichers.BatonOfManySizes, "Baton of Many Sizes"), "Keep Hold").build.checkOverride.dc.formula).toBe("");
    // the shove may have pushed the target beyond 5 feet before the damage
    expect(named(ItemEnrichers.BargeHelm, "Barge Helm").activity.data.range).toMatchObject({ units: "spec" });
    expect(effect(spear, "Bounty Hunter Enforcer: Netted").activitiesMatch).toEqual(["Deploy Net", "Primed Net"]);
    const staff = named(ItemEnrichers.BraidedQuarterstaff, "Braided Quarterstaff", "weapon");
    expect(activity(staff, "Escape the Rope").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"], dc: { formula: "15" } });
    // midi would otherwise attach the escape check to every staff hit
    expect(activity(staff, "Escape the Rope").overrides.data.midiProperties).toEqual({ otherActivityCompatible: false });
  });

  it("enchants the unarmed strike for the bug smashers and poisons on a 20", () => {
    const gloves = named(ItemEnrichers.BugSmashers, "Bug Smashers");
    expect(gloves.activity).toMatchObject({ name: "Venomous Strike", data: { damage: { onSave: "full" } } });
    expect(activity(gloves, "Centipede Barbs").overrides.data.restrictions).toMatchObject({ type: "weapon" });
    expect(effect(gloves, "Centipede Barbs")).toMatchObject({ type: "enchant", changes: [{ key: "name" }, { key: "system.damage.base.types", value: "piercing" }] });
    expect(effect(gloves, "Bug Smashers: Poisoned").options.expiry).toBe("sourceStart");
  });

  it("builds the war cry, the flash, the shards and the potion's nightmares", () => {
    const belt = named(ItemEnrichers.BeltOfTheRaidLeader, "Belt of the Raid Leader");
    expect(belt.activity.data.target.affects).toMatchObject({ type: "ally", count: "6", choice: true });
    expect(effect(belt, "Belt of the Raid Leader: Inspired")).toMatchObject({ options: { expiry: "sourceStart" }, changes: [{ key: "system.rolls.attack.mode" }] });
    const breastplate = named(ItemEnrichers.BreastplateOfTheMorningLight, "Breastplate of the Morning Light");
    expect(breastplate.activity).toMatchObject({ removeDamageParts: true, data: { target: { template: { type: "radius", size: "30" } } } });
    // one radius covers both groups, so midi asks which creatures each activity takes
    expect(breastplate.activity.data.midiProperties).toEqual({ confirmTargets: "always" });
    expect(activity(breastplate, "Flash of Morning Light (Undead)").overrides.data.midiProperties).toEqual({ confirmTargets: "always" });
    // only the undead take the radiant damage, on their own save
    expect(activity(breastplate, "Flash of Morning Light (Undead)").overrides.data.damage).toMatchObject({ onSave: "half", parts: [{ number: 2, denomination: 8, types: ["radiant"] }] });
    expect(effect(breastplate, "Breastplate of the Morning Light: Blinded")).toMatchObject({
      activitiesMatch: ["Flash of Morning Light", "Flash of Morning Light (Undead)"],
      options: { expiry: "targetEnd" },
    });
    const aegis = named(ItemEnrichers.AegisOfRadiance, "Aegis of Radiance");
    expect(effect(aegis, "Aegis of Radiance: Shards of Light").ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.attack.disadvantage");
    const abyss = named(ItemEnrichers.BottledAbyss, "Bottled Abyss", "potion", "consumable");
    expect(abyss.activity.data.damage.onSave).toBe("full");
    expect(effect(abyss, "Bottled Abyss: Nightmares").statuses).toEqual(["Blinded"]);
  });
});

describe("The Griffon's Saddlebag: Book One item pass, batch 2 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment", canAttune = false) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: false,
      data,
      ddbParser: {
        ...parser,
        data,
        parsingType,
        originalName: name,
        ddbName: name,
        ddbDefinition: { description: "", canAttune, sources: [{ sourceId: 229, sourceType: 1 }] },
      },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);
  // "a Fly Speed of 30 feet, or 30 more": add covers both
  const flyChange = { key: "system.attributes.movement.speeds.fly", value: "30", type: "add" };

  it("makes the strikes separate attacks with the weapon's damage, hidden until attuned only where attunement is needed", () => {
    const mace = named(ItemEnrichers.CactusMace, "Cactus Mace", "weapon");
    const needle = activity(mace, "Needle Strike");
    expect(needle.init.type).toBe("attack");
    expect(needle.build).toMatchObject({ includeBaseDamage: true, generateConsumption: false });
    expect(needle.overrides).toMatchObject({ noConsumeTargets: true, data: { damage: { includeBase: true, parts: [{ number: 1, denomination: 4, types: ["piercing"] }] } } });
    expect(needle.overrides.data.visibility).toBeUndefined();

    const pick = named(ItemEnrichers.DirestoneDwarvenPick, "Direstone Dwarven Pick", "weapon");
    expect(activity(pick, "Stonebreaker").overrides.data.visibility).toEqual({ requireMagic: true });

    // charges spent after the hit are a damage roll, so a miss spends nothing: one charge per die
    const rapier = named(ItemEnrichers.CinnabarRapier, "Cinnabar Rapier", "weapon");
    expect(activity(rapier, "Poisoned Strike").init.type).toBe("damage");
    expect(activity(rapier, "Poisoned Strike").overrides).toMatchObject({
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: "@item.uses.value",
    });

    const lance = named(ItemEnrichers.DragonTamerLance, "Dragon Tamer Lance", "weapon");
    expect(activity(lance, "Draconic Charge").init.type).toBe("damage");
    expect(activity(lance, "Draconic Charge").overrides).toMatchObject({ addItemConsume: true, addConsumptionScalingMax: "2" });
    expect(effect(lance, "Dragon Tamer Lance: Frightened")).toMatchObject({ activityMatch: "Dragon Dread", options: { expiry: "sourceStart" } });

    const dagger = named(ItemEnrichers.DragonEdgeWeapon, "Dragon Edge Dagger +1", "weapon");
    expect(activity(dagger, "Draconic Strike").overrides.data.damage.parts[0].types).toHaveLength(10);
    // the family roots keep DDB's description-only utility
    for (const [Enricher, name] of [[ItemEnrichers.DragonEdgeWeapon, "Dragon Edge Weapon"], [ItemEnrichers.DragonkinWeapon, "Dragonkin Weapon"]] as const) {
      const root = named(Enricher, name, "ammunition", "consumable");
      expect(root.stopDefaultActivity).toBe(false);
      expect(names(root)).toEqual([]);
      expect(root.effects).toEqual([]);
    }
  });

  it("lets the bowstaff become a longbow and strike with Intelligence", () => {
    const staff = named(ItemEnrichers.ArcanistsBowstaff, "Arcanist's Bowstaff", "weapon");
    expect(names(staff)).toEqual(["Bow Form", "Intelligence Strike", "Cast Magic Missile"]);
    // an optional ability is its own attack, never an override of the staff's
    expect(activity(staff, "Intelligence Strike").overrides.data.attack.ability).toBe("int");
    expect(activity(staff, "Bow Form").overrides.data).toMatchObject({ enchant: { self: true }, visibility: { requireMagic: true } });
    const form = effect(staff, "Longbow Form");
    // a fixed id keeps an applied enchantment linked across re-imports
    expect(form).toMatchObject({ type: "enchant", activityMatch: "Bow Form", data: { _id: expect.stringMatching(/^ench/) } });
    const changes = Object.fromEntries(form.changes.map((change: any) => [`${change.key}=${change.value}`, change.type]));
    expect(changes).toMatchObject({
      "system.type.baseItem=longbow": "override",
      "system.damage.base.denomination=8": "override",
      "system.range.long=600": "override",
      "activities[attack].attack.type.value=ranged": "override",
      "system.properties=-ver": "add",
      "system.damage.base.types=piercing": "add",
    });
  });

  it("gives each breath type its own profile on the dragonkin weapon, carrying the die while attuned", () => {
    const whip = named(ItemEnrichers.DragonkinWeapon, "Dragonkin Whip +1", "weapon", "weapon", true);
    expect(names(whip)).toEqual(["Attune to Breath"]);
    expect(activity(whip, "Attune to Breath").overrides.data.enchant).toEqual({ self: true });
    expect(whip.effects).toHaveLength(10);
    const ids = whip.effects.map((profile: any) => profile.data._id);
    expect(new Set(ids).size).toBe(10);
    for (const profile of whip.effects) expect(profile).toMatchObject({ type: "enchant", activityMatch: "Attune to Breath" });
    const fire = effect(whip, "Fire Breath");
    expect(fire.changes[1]).toMatchObject({ key: "damage", value: "1d6[fire]" });
    expect(JSON.parse(fire.changes[1].conditions)).toContainEqual({ k: "item.attuned", o: "exact", v: true });
  });

  it("pins with the bow's own die in radiant, its magic bonus written in", () => {
    const bow = named(ItemEnrichers.CouatlHeraldsReach, "Couatl Herald's Reach (Longbow)", "weapon");
    expect(names(bow)).toEqual(["Pinning Shot", "Pin the Limb", "Escape the Tethers"]);
    const shot = activity(bow, "Pinning Shot");
    expect(shot.build.includeBaseDamage).toBe(false);
    expect(shot.overrides).toMatchObject({ addItemConsume: true, data: { visibility: { requireMagic: true }, damage: { includeBase: false } } });
    const doc = {
      name: "Couatl Herald's Reach (Longbow)",
      system: {
        magicalBonus: 1,
        damage: { base: { number: 1, denomination: 8, types: ["piercing"] } },
        activities: { [shot.init.id]: { name: "Pinning Shot", type: "attack", damage: { includeBase: false, parts: [] } } },
      },
      effects: [],
    };
    bow.override.func({ enricher: { data: doc } });
    expect(doc.system.activities[shot.init.id].damage.parts).toEqual([
      expect.objectContaining({ number: 1, denomination: 8, bonus: "@mod + 1", types: ["radiant"] }),
    ]);
    expect(effect(bow, "Couatl Herald's Reach: Pinned")).toMatchObject({ activityMatch: "Pin the Limb", options: { durationSeconds: 60 } });
  });

  it("swaps DDB's unconditional couatl flight for a disabled effect on every herald's item", () => {
    for (const [Enricher, name, parsingType] of [
      [ItemEnrichers.CouatlHeraldsLash, "Couatl Herald's Lash", "weapon"],
      [ItemEnrichers.CouatlHeraldsFang, "Couatl Herald's Fang (Dagger)", "weapon"],
      [ItemEnrichers.CouatlHeraldsGuard, "Couatl Herald's Guard", "armor"],
      [ItemEnrichers.CouatlHeraldsMantle, "Couatl Herald's Mantle", "wondrous"],
      [ItemEnrichers.CouatlHeraldsScales, "Couatl Herald's Scales", "armor"],
    ] as const) {
      const item = named(Enricher, name, parsingType);
      expect(effect(item, "Flight of the Couatls")).toMatchObject({ options: { transfer: true, disabled: true }, changes: [flyChange] });
      const doc = {
        name,
        system: { properties: [] },
        effects: [{ name, system: { changes: [{ key: "system.attributes.movement.speeds.fly", value: "30", type: "upgrade" }, { key: "system.traits.dr.value", value: "poison", type: "add" }] } }],
      };
      item.override.func({ enricher: { data: doc } });
      expect(doc.effects[0].system.changes.map((change: any) => change.key)).toEqual(["system.traits.dr.value"]);
      // an auto effect left with nothing is dropped
      const bare = { name, system: { properties: [] }, effects: [{ name, statuses: [], system: { changes: [{ key: "system.attributes.movement.speeds.fly", value: "30", type: "upgrade" }] } }] };
      item.override.func({ enricher: { data: bare } });
      expect(bare.effects).toEqual([]);
    }
    // the non-weapon roots keep only the flight
    for (const [Enricher, name] of [[ItemEnrichers.CouatlHeraldsFang, "Couatl Herald's Fang"], [ItemEnrichers.CouatlHeraldsReach, "Couatl Herald's Reach"]] as const) {
      const root = named(Enricher, name, "ammunition", "consumable");
      expect(names(root)).toEqual([]);
      expect(root.effects.map((hint: any) => hint.name)).toEqual(["Flight of the Couatls"]);
    }
  });

  it("binds with the lash and lets the bound creature escape on either skill", () => {
    const lash = named(ItemEnrichers.CouatlHeraldsLash, "Couatl Herald's Lash", "weapon");
    // midi would apply both conditions without asking
    expect(activity(lash, "Bind").overrides.data.midiProperties).toEqual({ otherActivityCompatible: false, chooseEffects: true });
    expect(lash.effects.filter((candidate: any) => candidate.activityMatch === "Bind").map((candidate: any) => candidate.statuses))
      .toEqual([["Grappled"], ["Restrained"]]);
    expect(activity(lash, "Escape the Lash").build.checkOverride).toMatchObject({ ability: "", associated: ["ath", "acr"] });
    const doc = { name: "Couatl Herald's Lash", system: { properties: ["fin", "rch"] }, effects: [] };
    lash.override.func({ enricher: { data: doc } });
    expect(doc.system.properties).toEqual(expect.arrayContaining(["fin", "rch", "lgt"]));
  });

  it("turns the haze into a damage roll whose amount is entered, and maximises on prone targets", () => {
    const glaive = named(ItemEnrichers.CryptKeeperGlaive, "Crypt Keeper Glaive", "weapon");
    expect(glaive.addAutoAdditionalActivities).toBe(false);
    expect(names(glaive)).toEqual(["Grim Harvest", "Haze Strike", "Calculate Maximum Damage"]);
    const haze = activity(glaive, "Haze Strike");
    expect(haze.init.type).toBe("damage");
    // the necrotic carries no dice: the temporary hit points gained are entered as the situational bonus
    expect(haze.build.damageParts).toEqual([expect.objectContaining({ number: null, bonus: "0", types: ["necrotic"] })]);
    expect(effect(glaive, "Six Feet Under")).toBeDefined();
    // the temporary hit points carry no duration of their own
    expect(activity(glaive, "Grim Harvest").overrides.noeffect).toBe(false);
    expect(effect(glaive, "Crypt Keeper Glaive: Grim Harvest")).toMatchObject({ activityMatch: "Grim Harvest", options: { transfer: false, durationSeconds: 60 } });
  });

  it("strikes and cleaves with the dragon-kindled edge, its haze lighting the wielder", () => {
    const sword = named(ItemEnrichers.DragonKindledEdge, "Dragon-Kindled Edge", "weapon", "weapon", true);
    expect(names(sword)).toEqual(["Dragonslayer Strike", "Kindled Cleave", "Haze Strike", "Lesser Draconic Resistance"]);
    // the haze is its own damage roll, so the rule ignoring Resistance and Immunity reaches only its 6d6
    expect(activity(sword, "Haze Strike").init.type).toBe("damage");
    expect(activity(sword, "Haze Strike").build).toMatchObject({ includeBaseDamage: false, damageParts: [{ number: 6, denomination: 6 }] });
    expect(effect(sword, "Dragon-Kindled Edge: Elemental Haze")).toMatchObject({ activityMatch: "Kindled Cleave", options: { durationSeconds: 60 } });
    setDnd5e61Features(true);
    try {
      const rule = effect(sword, "Dragon-Kindled Edge: Ignore Damage Reduction");
      expect(rule.changes.map((change: any) => change.type)).toEqual(["dnd5e.damage.ignore.resistance", "dnd5e.damage.ignore.immunity"]);
      // scoped to this sword's Haze Strike only
      for (const change of rule.changes) {
        expect(JSON.stringify(change)).toContain("ddbimporter-self-identifier");
        expect(JSON.parse(change.conditions)).toContainEqual({ k: "activity.name", o: "icontains", v: "Haze" });
      }
    } finally {
      setDnd5e61Features(false);
    }
  });

  it("colours the chromacloth's sling damage and leaves its fallbacks to the faefly's casts", () => {
    const cloth = named(ItemEnrichers.Chromacloth, "Chromacloth", "weapon");
    const doc = { system: { damage: { base: { number: 1, denomination: 4, types: ["bludgeoning"] } } } };
    cloth.override.func({ enricher: { data: doc } });
    expect(doc.system.damage.base.types).toEqual(["fire", "lightning", "poison", "cold"]);
    // each color is a profile leaving only its own damage type
    expect(activity(cloth, "Change Color").overrides.data.enchant).toEqual({ self: true });
    const red = effect(cloth, "Red Cloth");
    expect(red).toMatchObject({ type: "enchant", activityMatch: "Change Color" });
    expect(red.changes.slice(1).map((change: any) => change.value)).toEqual(["-lightning", "-poison", "-cold"]);
    expect(new Set(cloth.effects.map((profile: any) => profile.data._id)).size).toBe(4);
    const faefly = named(ItemEnrichers.ClockworkFaefly, "Clockwork Faefly");
    expect(faefly.activity).toMatchObject({ name: "Wind Up", activationType: "bonus" });
    // DDB ships no casts for the faefly, so the enricher builds both and a fallback for each
    expect(names(faefly)).toEqual(["Fly", "Cast Light", "Cast Faerie Fire", "Light", "Faerie Fire"]);
  });

  it("keeps every weapon side activity off midi's hit path", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.Chromacloth, "Chromacloth"],
      [ItemEnrichers.CrateringQuarterstaff, "Cratering Quarterstaff"],
      [ItemEnrichers.DeathKnell, "Death Knell"],
      [ItemEnrichers.DiscordantThunderstave, "Discordant Thunderstave"],
      [ItemEnrichers.CouatlHeraldsFang, "Couatl Herald's Fang (Dagger)"],
      [ItemEnrichers.DragonKindledEdge, "Dragon-Kindled Edge"],
      [ItemEnrichers.DragonTamerLance, "Dragon Tamer Lance"],
      [ItemEnrichers.CryptKeeperGlaive, "Crypt Keeper Glaive"],
      [ItemEnrichers.CinnabarRapier, "Cinnabar Rapier"],
      [ItemEnrichers.ArchitectsDisdain, "Architect's Disdain"],
    ] as const) {
      const weapon = named(Enricher, name, "weapon");
      const sides = weapon.additionalActivities.filter((candidate: any) => !["attack", "cast", "ddbmacro"].includes(candidate.init.type));
      expect(sides.length).toBeGreaterThan(0);
      for (const side of sides) expect(side.overrides.data.midiProperties.otherActivityCompatible).toBe(false);
    }
  });

  it("tolls on every trigger until the mask falls silent, and splits the thunderstave's echo by grip", () => {
    const mask = named(ItemEnrichers.DeadRinger, "Dead Ringer");
    expect(mask.activity).toMatchObject({ name: "Toll", noConsumeTargets: true });
    expect(activity(mask, "Fall Silent").overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    const staff = named(ItemEnrichers.DiscordantThunderstave, "Discordant Thunderstave", "weapon");
    expect(staff.additionalActivities.map((echo: any) => echo.build.damageParts[0].denomination)).toEqual([6, 8]);
    expect(activity(named(ItemEnrichers.DeathKnell, "Death Knell", "weapon"), "Knell").build.targetOverride.affects.type).toBe("enemy");
    // the steam stays where it was released
    expect(named(ItemEnrichers.DragonTurtleShield, "Dragon Turtle Shield", "armor").activity.data.target.template).toMatchObject({ type: "radius", stationary: true });
  });

  it("rolls the cookie, repots the dryadleaf and leaves the inkbeetle no area", () => {
    expect(named(ItemEnrichers.DoomsdayCookie, "Doomsday Cookie").activity).toMatchObject({ targetType: "self", data: { roll: { formula: "1d20" } } });
    expect(named(ItemEnrichers.ClockworkInkbeetle, "Clockwork Inkbeetle").activity.noTemplate).toBe(true);
    const repot = activity(named(ItemEnrichers.Dryadleaf, "Dryadleaf"), "Repot");
    expect(repot.build.checkOverride).toMatchObject({ ability: "", associated: ["nat", "sur"], dc: { formula: "15" } });
  });

  it("casts with the item's own timing and DC", async () => {
    const abjurer = await parsedCasts(ItemEnrichers.AbjurersGilder, ["Shield"]);
    expect(abjurer.Shield.activation).toMatchObject({ type: "reaction", override: true });
    const tentacles = await parsedCasts(ItemEnrichers.DarkFathomArmor, ["Evard's Black Tentacles"]);
    expect(tentacles["Evard's Black Tentacles"].spell).toMatchObject({ challenge: { save: "15", override: true }, properties: expect.arrayContaining(["concentration"]) });
    // the armor's own square around you, not the spell's
    expect(tentacles["Evard's Black Tentacles"].range).toMatchObject({ units: "self", override: true });
    expect(tentacles["Evard's Black Tentacles"].target.template).toMatchObject({ type: "square", size: "15" });
    const club = await parsedCasts(ItemEnrichers.DruidicThrowingClub, ["Shillelagh"]);
    expect(club.Shillelagh.activation).toMatchObject({ type: "bonus" });
    // a cantrip you know: its components apply
    expect(club.Shillelagh.spell.properties).toEqual([]);
    const crook = named(ItemEnrichers.CoilCrook, "Coil Crook", "weapon");
    expect(names(crook)).toContain("Transform");
  });

  it("stands a Cast X utility in for each DDB cast, dropped once the spell links", async () => {
    const expected: [TEnricher, string, string, string, string, boolean][] = [
      [ItemEnrichers.AbjurersGilder, "Abjurer's Gilder", "wondrous", "Shield", "reaction", false],
      [ItemEnrichers.CircletOfTheHuntsmansThirdEye, "Circlet of the Huntsman's Third Eye", "wondrous", "Hunter's Mark", "bonus", true],
      [ItemEnrichers.CoilCrook, "Coil Crook", "weapon", "Rope Trick", "action", false],
      [ItemEnrichers.CouatlHeraldsRadiance, "Couatl Herald's Radiance", "weapon", "Shield", "reaction", true],
      [ItemEnrichers.CouatlHeraldsRadiance, "Couatl Herald's Radiance", "weapon", "Sanctuary", "bonus", true],
      [ItemEnrichers.CrownOfDeepWinter, "Crown of Deep Winter", "wondrous", "Fire Shield", "action", false],
      [ItemEnrichers.DarkFathomArmor, "Dark Fathom Armor", "armor", "Evard's Black Tentacles", "action", false],
      [ItemEnrichers.DirestoneDwarvenPick, "Direstone Dwarven Pick", "weapon", "Stone Shape", "action", true],
      [ItemEnrichers.DragonTamerLance, "Dragon Tamer Lance", "weapon", "Find Steed", "action", false],
      [ItemEnrichers.DruidicThrowingClub, "Druidic Throwing Club", "weapon", "Shillelagh", "bonus", false],
    ];
    for (const [Enricher, name, parsingType, spell, activation, charge] of expected) {
      const fallback = activity(named(Enricher, name, parsingType), `Cast ${spell}`);
      expect(fallback, name).toBeDefined();
      expect(fallback.build.activationOverride.type, name).toBe(activation);
      expect(fallback.overrides, name).toMatchObject({ addItemConsume: charge, data: { visibility: { requireMagic: true } } });
      if (parsingType === "weapon") expect(fallback.overrides.data.midiProperties.otherActivityCompatible, name).toBe(false);
    }
    // like the linked cast, the gilder's fallback spends one of your own level 1 slots
    expect(activity(named(ItemEnrichers.AbjurersGilder, "Abjurer's Gilder"), "Cast Shield").overrides.additionalConsumptionTargets)
      .toEqual([expect.objectContaining({ type: "spellSlots", target: "1", value: "1" })]);
    // own-use casts recover with the item's period; at-will ones spend nothing
    expect(activity(named(ItemEnrichers.DarkFathomArmor, "Dark Fathom Armor", "armor"), "Cast Evard's Black Tentacles").overrides.data.uses.recovery[0].period).toBe("dusk");
    expect(activity(named(ItemEnrichers.DruidicThrowingClub, "Druidic Throwing Club", "weapon"), "Cast Shillelagh").overrides.data.uses).toBeUndefined();
    expect(names(named(ItemEnrichers.CouatlHeraldsRadiance, "Couatl Herald's Radiance"))).toHaveLength(6);

    const activities: Record<string, any> = {
      cast0: { type: "cast", name: "Find Steed (Dragon Tamer Lance)", consumption: { targets: [] }, spell: { uuid: "Compendium.test.spells.Item.cast0", challenge: {} } },
      fallback: { type: "utility", name: "Cast Find Steed" },
    };
    const data = { name: "Dragon Tamer Lance", system: { activities } };
    await build(ItemEnrichers.DragonTamerLance, { data, ddbParser: { data } }).cleanup();
    expect(Object.keys(activities)).toEqual(["cast0"]);
  });

  it("clears the bowstaff's attack type so Bow Form's ranged type applies", async () => {
    const activities: Record<string, any> = {
      attack: { type: "attack", name: "", attack: { type: { value: "melee", classification: "weapon" } } },
    };
    const data = { name: "Arcanist's Bowstaff", system: { activities } };
    await build(ItemEnrichers.ArcanistsBowstaff, { data, ddbParser: { data } }).cleanup();
    expect(activities.attack.attack.type).toEqual({ value: "", classification: "weapon" });
  });

  it("lets an examiner see through the charlatan's wardrobe", () => {
    const wardrobe = named(ItemEnrichers.CharlatansWardrobe, "Charlatan's Wardrobe");
    expect(wardrobe.activity).toMatchObject({ name: "Change Appearance", targetType: "self" });
    const check = activity(wardrobe, "See Through the Illusion");
    expect(check.build.checkOverride).toMatchObject({ ability: "int", associated: ["inv"], dc: { formula: "13" } });
    // the examiner's check, not the wearer's
    expect(check.build.targetOverride.affects.type).toBe("creature");
  });
});

describe("The Griffon's Saddlebag: Book One item pass, batch 3 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment", canAttune = false) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: false,
      data,
      ddbParser: {
        ...parser,
        data,
        parsingType,
        originalName: name,
        ddbName: name,
        ddbDefinition: { description: "", canAttune, sources: [{ sourceId: 229, sourceType: 1 }] },
      },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("shares the sugarbombs' Upset Stomach and gives each oozebean color its own effect", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.FrefilsJollyOozebeanSugarbombs, "Frefil's Jolly Oozebean Sugarbombs"],
      [ItemEnrichers.FrefilsTinyTastyTongueTwistySugarbombs, "Frefil's Tiny Tasty Tongue Twisty Sugarbombs"],
      [ItemEnrichers.HastySugarbomb, "Hasty Sugarbomb"],
    ] as const) {
      const sugarbomb = named(Enricher, name);
      const upset = activity(sugarbomb, "Upset Stomach");
      expect(upset.build.saveOverride, name).toMatchObject({ ability: ["con"], dc: { formula: "13" } });
      expect(upset.build.targetOverride.affects.type, name).toBe("self");
      expect(sugarbomb.effects.find((hint: any) => hint.activityMatch === "Upset Stomach").statuses, name).toEqual(["Poisoned"]);
    }
    const beans = named(ItemEnrichers.FrefilsJollyOozebeanSugarbombs, "Frefil's Jolly Oozebean Sugarbombs");
    expect(beans.effects.filter((hint: any) => hint.activityMatch === "Eat an Oozebean")).toHaveLength(7);
    expect(effect(beans, "Oozebean: Gold").changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.climb", value: "@attributes.movement.speeds.walk" });
    expect(activity(beans, "Red Oozebean").build.healingPart).toMatchObject({ number: 1, denomination: 8, bonus: "4", types: ["temphp"] });
    // the always-on Speed bonus becomes the eaten sugarbomb's hour-long effect
    const hasty = named(ItemEnrichers.HastySugarbomb, "Hasty Sugarbomb");
    expect(hasty.clearAutoEffects).toBe(true);
    expect(effect(hasty, "Hasty Sugarbomb: Speed")).toMatchObject({ activityMatch: "Eat the Sugarbomb", options: { durationSeconds: 3600 } });
  });

  it("bites with Strength and proficiency, not the fork's bonus", () => {
    const fork = named(ItemEnrichers.FrostGiantFork, "Frost Giant Fork", "weapon");
    const bite = activity(fork, "Giant Bite");
    expect(bite.overrides.data.attack).toMatchObject({ bonus: "@abilities.str.mod + @prof", flat: true });
    expect(bite.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, types: ["piercing"] });
    expect(bite.build.activationOverride.type).toBe("bonus");
  });

  it("freezes on a 20, halving Speed on a success, and shields with frost", () => {
    const dagger = named(ItemEnrichers.FrozenDagger, "Frozen Dagger", "weapon");
    expect(activity(dagger, "Frozen in Place").build.saveOverride).toMatchObject({ ability: ["con"], dc: { formula: "12" } });
    expect(effect(dagger, "Frozen Dagger: Frozen")).toMatchObject({ statuses: ["Paralyzed"], options: { expiry: "targetEnd" } });
    // the success effect hangs off a utility of its own, not the save
    expect(effect(dagger, "Frozen Dagger: Chilled")).toMatchObject({ activityMatch: "Chilled", changes: [{ key: "system.attributes.movement.multiplier", value: "0.5" }] });
    const buckler = named(ItemEnrichers.FrostbittenBuckler, "Frostbitten Buckler", "armor");
    expect(buckler.activity).toMatchObject({ name: "Frostbite", activationType: "reaction" });
    // temporary hit points equal to the damage dealt: entered as the situational bonus
    expect(activity(buckler, "Frozen Ward").build.healingPart).toMatchObject({ bonus: "0", types: ["temphp"] });
  });

  it("rises from the ashes once every 2 days and casts at DC 18", async () => {
    const galea = named(ItemEnrichers.GaleaOfTheSoulfirePhoenix, "Galea of the Soulfire Phoenix");
    expect(galea.activity).toMatchObject({ name: "From the Ashes", activationType: "reaction", addActivityConsume: true, activityConsumeValue: "2" });
    expect(galea.activity.data.uses).toEqual({ spent: 0, max: "2", recovery: [{ period: "day", type: "formula", formula: "1" }] });
    expect(galea.activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
    expect(activity(galea, "From the Ashes: Healing").build.healingPart).toMatchObject({ bonus: "14", types: ["healing"] });
    expect(names(galea)).toEqual(expect.arrayContaining(["Cast Death Ward", "Cast Flame Strike", "Cast Healing Word", "Cast Fire Shield"]));
    expect(effect(galea, "Galea of the Soulfire Phoenix: Flames").options.disabled).toBe(true);
    const casts = await parsedCasts(ItemEnrichers.GaleaOfTheSoulfirePhoenix, ["Healing Word", "Fire Shield"]);
    expect(casts["Healing Word"].spell).toMatchObject({ level: 2, challenge: { save: "18", override: true } });
    expect(casts["Fire Shield"].activation).toMatchObject({ type: "bonus", override: true });
  });

  it("doubles the galepierce weapons' thrown ranges and leaves the family root alone", () => {
    const dagger = named(ItemEnrichers.GalepierceWeapons, "Galepierce Dagger", "weapon");
    const data = { type: "weapon", system: { range: { value: 20, long: 60, units: "ft" } } };
    dagger.override.func({ enricher: { data } });
    expect(data.system.range).toMatchObject({ value: 40, long: 120 });
    const root = { type: "consumable", system: { range: {} } };
    named(ItemEnrichers.GalepierceWeapons, "Galepierce Weapons", "ammunition", "consumable").override.func({ enricher: { data: root } });
    expect(root.system.range).toEqual({});
  });

  it("nets with the thrower's Dexterity DC and shocks harder through metal", () => {
    const net = named(ItemEnrichers.GalvanicSteelsnare, "Galvanic Steelsnare");
    expect(net.type).toBe("save");
    expect(net.activity.data.save.dc.formula).toBe("8 + @abilities.dex.mod + @prof");
    expect(net.activity.targetCount).toBe("1");
    expect(names(net)).toEqual(["Shock", "Shock: Metal", "Escape the Net"]);
    expect([activity(net, "Shock"), activity(net, "Shock: Metal")].map((shock: any) => shock.overrides.data.damage.parts[0].number)).toEqual([1, 2]);
    expect(activity(net, "Escape the Net").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"], dc: { formula: "15" } });
  });

  it("gives and takes with the scimitars' shared midday charges", () => {
    const blades = named(ItemEnrichers.GiveAndTake, "Give and Take", "weapon");
    expect(blades.override.uses).toMatchObject({ max: "10", recovery: [{ period: "day", type: "formula", formula: "1d6 + 4" }] });
    expect(activity(blades, "Give").build.healingPart).toMatchObject({ number: 2, denomination: 6, types: ["temphp"] });
    expect(activity(blades, "Take").overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    for (const side of blades.additionalActivities) expect(side.overrides.data.midiProperties.otherActivityCompatible).toBe(false);
  });

  it("spends any number of aegis charges and the harp's charges per spell level", async () => {
    const glove = named(ItemEnrichers.GloveOfTheAegis, "Glove of the Aegis");
    expect(glove.activity).toMatchObject({ addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "@item.uses.value" });
    const harp = await parsedCasts(ItemEnrichers.HarpOfValor, ["Magic Missile", "Thunderwave"]);
    for (const cast of Object.values(harp)) {
      expect(cast.consumption).toMatchObject({
        targets: [{ type: "itemUses", value: "1", scaling: { mode: "amount", formula: "1" } }],
        scaling: { allowed: true, max: "5" },
      });
    }
  });

  it("rots the wearer's Unarmed Strikes with an enchantment and curses on a failed save", async () => {
    const grip = named(ItemEnrichers.GripOfDendallen, "Grip of Dendallen");
    expect(grip.activity).toMatchObject({ name: "Curse", targetType: "self" });
    expect(grip.activity.data.damage.parts).toEqual([expect.objectContaining({ number: 4, denomination: 6, types: ["piercing"] })]);
    const enchant = activity(grip, "Rotting Grip");
    expect(enchant.overrides.data.restrictions).toMatchObject({ type: "weapon", categories: ["natural"] });
    const rotting = effect(grip, "Rotting Grip").changes;
    expect(rotting.find((change: any) => change.key === "system.damage.base.custom.formula").value).toBe("1d6 + @mod");
    expect(effect(grip, "Grip of Dendallen: Rotting Hands")).toMatchObject({ activityMatch: "Curse" });
    expect(activity(grip, "Rotting Flesh").build.activationOverride.type).toBe("longRest");
    expect(grip.override.data.flags.ddbimporter.transferEnchantment.activityId).toBe(enchant.init.id);
    const casts = await parsedCasts(ItemEnrichers.GripOfDendallen, ["Blight", "Contagion"]);
    expect(casts.Blight.range).toMatchObject({ units: "touch", override: true });
    expect(casts.Contagion.spell.challenge).toMatchObject({ save: "16", attack: "8", override: true });

    const greaves = named(ItemEnrichers.GreavesOfDendallen, "Greaves of Dendallen");
    expect(greaves.activity).toMatchObject({ name: "Curse", targetType: "self" });
    expect(effect(greaves, "Greaves of Dendallen: Broken Legs")).toMatchObject({ activityMatch: "Curse" });
  });

  it("heals with the ammunition and glimmers on the helm", () => {
    for (const name of ["Healing Ammunition", "Healing Arrow", "Healing Sling Bullet"]) {
      const ammo = named(ItemEnrichers.HealingAmmunition, name, "ammunition", "consumable");
      expect(ammo.type, name).toBe("heal");
      expect(ammo.activity.data.healing, name).toMatchObject({ number: 2, denomination: 4, bonus: "max(1, @abilities.dex.mod + @abilities.wis.mod)" });
    }
    const helm = named(ItemEnrichers.HelmOfHeroes, "Helm of Heroes");
    expect(helm.clearAutoEffects).toBe(true);
    expect(effect(helm, "Helm of Heroes").changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "1" });
    expect(effect(helm, "Helm of Heroes: Glimmer").changes[0]).toMatchObject({ key: "system.traits.ci.value", value: "frightened" });
    expect(activity(helm, "Glimmer: Temporary Hit Points").build.healingPart.custom).toMatchObject({ enabled: true, formula: "floor(@details.level / 2)" });
  });

  it("wallops, admires, holds the hex and casts from the lance and hat", async () => {
    const flail = named(ItemEnrichers.HcorukTheColossalsPortableHandheldWeaponOfWalloping, "Hcor'uk the Colossal's Portable Handheld Weapon of Walloping", "weapon");
    expect(names(flail)).toEqual(["Wallop a Structure", "Knock Prone"]);
    // the attunement-gated enchantment carries the every-hit 1d8; Wallop adds the second
    expect(flail.activity.data.damage.parts).toEqual([]);
    expect(effect(flail, "Hcor'uk: Walloping")).toMatchObject({ type: "enchant", options: { transfer: true } });
    expect(activity(flail, "Wallop a Structure").overrides.data).toMatchObject({
      visibility: { requireMagic: true },
      damage: { includeBase: true, parts: [{ number: 1, denomination: 8 }] },
    });
    for (const [Enricher, name, attack] of [
      [ItemEnrichers.FireFire, "Fire Fire!", "Burning Bolt"],
      [ItemEnrichers.ForgemastersMight, "Forgemaster's Might (Maul)", "Iron Raze"],
      [ItemEnrichers.FrostGiantFork, "Frost Giant Fork", "Giant Bite"],
    ] as const) {
      expect(activity(named(Enricher, name, "weapon"), attack).overrides.data.visibility, attack).toEqual({ requireMagic: true });
    }
    expect(effect(flail, "Hcor'uk: Prone").statuses).toEqual(["Prone"]);
    const halberd = named(ItemEnrichers.HalberdOfThePeacock, "Halberd of the Peacock", "weapon");
    expect(activity(halberd, "Admire Yourself").build.saveOverride).toMatchObject({ ability: ["wis"], dc: { formula: "12" } });
    const axe = named(ItemEnrichers.Hexaxe, "Hexaxe", "weapon");
    expect(axe.clearAutoEffects).toBe(true);
    expect(activity(axe, "Hold the Hex").overrides.data.roll).toMatchObject({ formula: "max(1, @abilities.cha.mod)" });
    const lance = await parsedCasts(ItemEnrichers.HurricaneLance, ["Thunderwave"]);
    expect(lance.Thunderwave.spell).toMatchObject({ level: 3, challenge: { save: "16" } });
    const hat = await parsedCasts(ItemEnrichers.HatTrick, ["Prestidigitation"]);
    expect(hat.Prestidigitation.consumption.targets).toEqual([]);
    // Cast X fallbacks stand in for retimed casts whose spell is missing
    expect(names(named(ItemEnrichers.HatTrick, "Hat Trick"))).toEqual(["Cast Find Familiar", "Cast Prestidigitation"]);
    expect(names(named(ItemEnrichers.HandOfTheMaster, "Hand of the Master"))).toEqual(["Cast Mage Hand"]);
    expect(names(named(ItemEnrichers.EdibleBookOfRecipes, "Edible Book of Recipes"))).toContain("Cast Heroes' Feast");
  });

  it("drops DDB's always-on stand-ins for the ear cuff's bite and the eye's darkvision", () => {
    expect(named(ItemEnrichers.EarCuffOfTheVampireBat, "Ear Cuff of the Vampire Bat").clearAutoEffects).toBe(true);
    const eye = named(ItemEnrichers.EyeOfDendallen, "Eye of Dendallen");
    expect(eye.clearAutoEffects).toBe(true);
    expect(effect(eye, "Eye of Dendallen: Darkvision").changes.map((change: any) => change.type)).toEqual(["upgrade", "add"]);
  });

  it("spins scaled by charges and swaps the fourarm strike's ability for a flat +3", () => {
    const cloak = named(ItemEnrichers.FireDervishCloak, "Fire Dervish Cloak");
    expect(cloak.activity).toMatchObject({ addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "3" });
    const strike = activity(named(ItemEnrichers.FourarmBracers, "Fourarm Bracers"), "Empowered Strike");
    expect(strike.overrides.data.attack).toMatchObject({ ability: "none", bonus: "3 + @attributes.prof - @item.prof.flat" });
    expect(strike.overrides.data.duration.units).toBe("inst");
  });

  // runs an enricher's cleanup over a stub summon activity carrying the per-spell pass's dawn use
  const cleanedSummon = async (Enricher: TEnricher, name: string) => {
    const summon = {
      type: "summon",
      name: "Summon",
      uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] },
      consumption: { targets: [{ type: "activityUses", target: "", value: "1" }] },
      duration: { value: "1", units: "minute" },
    };
    const data = { name, system: { activities: { summon } } };
    await build(Enricher, { name, data, ddbParser: { ...parser, data, originalName: name, ddbName: name } }).cleanup();
    return summon as any;
  };

  it("summons the eagle on the item's own uses and keeps the eye's familiar free and untimed", async () => {
    const eagle = await cleanedSummon(ItemEnrichers.Eaglereign, "Eaglereign");
    expect(eagle.uses).toEqual({ spent: 0, max: "", recovery: [] });
    expect(eagle.consumption.targets).toEqual([expect.objectContaining({ type: "itemUses", value: "@item.uses.max" })]);
    const familiar = await cleanedSummon(ItemEnrichers.EyeOfDendallen, "Eye of Dendallen");
    expect(familiar.uses.max).toBe("");
    expect(familiar.consumption.targets).toEqual([]);
    expect(familiar.duration).toMatchObject({ units: "spec", override: true });
    const eye = named(ItemEnrichers.EyeOfDendallen, "Eye of Dendallen");
    expect(effect(eye, "Eye of Dendallen: Darkvision").options).toMatchObject({ durationSeconds: null, expiry: null });
  });

  it("zeroes the healing and fanfare ammunition's damage but not a weapon's", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.HealingAmmunition, "Healing Arrow"],
      [ItemEnrichers.FanfareAmmunition, "Fanfare Arrow"],
    ] as const) {
      const ammo = named(Enricher, name, "ammunition", "consumable");
      expect(ammo.override.data.system.damage, name).toMatchObject({ replace: true, base: { custom: { enabled: true, formula: "0" } } });
      expect(named(Enricher, name, "weapon").override, name).toEqual({});
    }
  });

  it("shares one turn-start use between the steelsnare's shocks and holds the net until freed", () => {
    const net = named(ItemEnrichers.GalvanicSteelsnare, "Galvanic Steelsnare");
    expect(net.override.uses).toMatchObject({ max: "1", recovery: [{ period: "turnStart", type: "recoverAll" }], autoDestroy: false });
    for (const shock of ["Shock", "Shock: Metal"]) {
      expect(activity(net, shock).overrides, shock).toMatchObject({ noConsumeTargets: false, addItemConsume: true, itemConsumeValue: "1" });
    }
    expect(effect(net, "Galvanic Steelsnare: Restrained").options).toMatchObject({ durationSeconds: null, expiry: null });
  });

  it("moves the hexaxe's +1 onto Hexed Strike and keeps side activities off midi's hit path", () => {
    const axe = named(ItemEnrichers.Hexaxe, "Hexaxe", "weapon");
    expect(axe.override.data.system.magicalBonus).toBeNull();
    const strike = activity(axe, "Hexed Strike");
    expect(strike.overrides.data.attack.bonus).toBe("1");
    expect(strike.overrides.data.visibility).toEqual({ requireMagic: true });
    expect(strike.overrides.data.damage).toMatchObject({ includeBase: true, parts: [{ custom: { formula: "1" }, types: ["slashing"] }] });
    expect(activity(axe, "Hold the Hex").overrides.data.midiProperties.otherActivityCompatible).toBe(false);
    const lance = named(ItemEnrichers.HurricaneLance, "Hurricane Lance", "weapon");
    expect(names(lance)).toContain("Cast Thunderwave");
    for (const side of lance.additionalActivities) expect(side.overrides.data.midiProperties.otherActivityCompatible).toBe(false);
  });

  it("gives the scarf and the box their container capacities", async () => {
    const container = async (Enricher: TEnricher, name: string) => {
      const data = { name, type: "container", system: { properties: ["mgc"], weight: { value: 0, units: "lb" } } };
      await build(Enricher, { name, data, ddbParser: { ...parser, data, originalName: name, ddbName: name } }).cleanup();
      return data.system as any;
    };
    const scarf = await container(ItemEnrichers.EldritchScarf, "Eldritch Scarf");
    expect(scarf).toMatchObject({
      capacity: { volume: { value: 6, units: "cubicFoot" }, weight: { value: 60, units: "lb" } },
      weight: { value: 1, units: "lb" },
      properties: ["mgc", "weightlessContents"],
    });
    expect((await container(ItemEnrichers.EvericeBox, "Everice Box")).capacity).toEqual({ count: 24 });
  });
});

describe("The Griffon's Saddlebag: Book One item pass, batch 4 (2026-12-07)", () => {
  const parser = { ddbItem: { chargesUsed: 0 }, raw: { itemSpells: [] }, data: { system: { properties: [] } } };
  const named = (Enricher: TEnricher, name: string, parsingType = "wondrous", type = "equipment", canAttune = false) => {
    const data = { name, type: parsingType === "weapon" ? "weapon" : type, system: {} };
    return build(Enricher, {
      name,
      is2014: false,
      data,
      ddbParser: {
        ...parser,
        data,
        parsingType,
        originalName: name,
        ddbName: name,
        ddbDefinition: { description: "", canAttune, sources: [{ sourceId: 229, sourceType: 1 }] },
      },
    });
  };
  const names = (enricher: any) => enricher.additionalActivities.map((activity: any) => activity.init?.name);
  const activity = (enricher: any, name: string) => enricher.additionalActivities.find((candidate: any) => candidate.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((candidate: any) => candidate.name === name);

  it("gates attuned weapons' strikes on magic and keeps side activities off midi's hit path", () => {
    for (const [Enricher, name, strike] of [
      [ItemEnrichers.KillskullLongbowOfDread, "Killskull Longbow of Dread", "Dread Shot"],
      [ItemEnrichers.LanceOfTheHungeringDead, "Lance of the Hungering Dead", "Hungering Strike"],
      [ItemEnrichers.LeechingQuarterstaff, "Leeching Quarterstaff", "Siphon Life"],
      [ItemEnrichers.MagmaWarPick, "Magma War Pick", "Molten Strike"],
      [ItemEnrichers.MirrorlightEdge, "Mirrorlight Edge", "Razor Projections"],
      [ItemEnrichers.NightstalkersKanabo, "Nightstalker's Kanabo", "Strike the Sleeper"],
    ] as const) {
      const weapon = named(Enricher, name, "weapon", "weapon", true);
      expect(activity(weapon, strike).overrides.data.visibility, name).toEqual({ requireMagic: true });
      for (const side of weapon.additionalActivities.filter((candidate: any) => candidate.init.type !== "attack")) {
        expect(side.overrides.data.midiProperties?.otherActivityCompatible, `${name}: ${side.init.name}`).toBe(false);
      }
    }
    // a weapon without attunement keeps its strike visible
    expect(activity(named(ItemEnrichers.IceSickle, "Ice Sickle", "weapon"), "Icy Strike").overrides.data.visibility).toBeUndefined();
  });

  it("moves the magma pick's every-hit fire onto an attunement-gated enchantment", () => {
    const pick = named(ItemEnrichers.MagmaWarPick, "Magma War Pick", "weapon", "weapon", true);
    expect(pick.activity.data.damage.parts).toEqual([]);
    const molten = effect(pick, "Magma War Pick: Molten Edge");
    expect(molten.type).toBe("enchant");
    expect(molten.changes[0]).toMatchObject({ value: "1d4[fire]" });
    expect(JSON.parse(molten.changes[0].conditions)).toContainEqual({ k: "item.attuned", o: "exact", v: true });
  });

  it("enters damage-equal healing as the situational bonus", () => {
    const lance = named(ItemEnrichers.LanceOfTheHungeringDead, "Lance of the Hungering Dead", "weapon", "weapon", true);
    expect(activity(lance, "Drain Life").build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" }, types: ["temphp"] });
    const necrolace = named(ItemEnrichers.Necrolace, "Necrolace", "wondrous", "equipment", true);
    expect(necrolace.activity).toMatchObject({ name: "Death into Life", addItemConsume: true, addScalingMode: "amount", addConsumptionScalingMax: "3" });
    expect(necrolace.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8, types: ["necrotic"], scaling: { mode: "whole", number: 1 } });
    expect(activity(necrolace, "Life from Death").build.healingPart).toMatchObject({ custom: { formula: "0" }, types: ["healing"] });
    expect(activity(necrolace, "Absorb Life Energy").overrides.itemConsumeValue).toBe("-1");
    // the shared damage rule still covers the necklace
    setDnd5e61Features(true);
    try {
      expect(effect(necrolace, "Necrolace: Ignore Damage Reduction")).toBeDefined();
    } finally {
      setDnd5e61Features(false);
    }
  });

  it("turns always-on bonuses into toggles and applied effects", () => {
    const pick = named(ItemEnrichers.LocksmithsBane, "Locksmith's Bane");
    expect(pick.clearAutoEffects).toBe(true);
    expect(effect(pick, "Locksmith's Bane: Picking a Lock")).toMatchObject({ options: { transfer: true, disabled: true }, changes: [{ key: "system.skills.slt.roll.bonus", value: "3" }] });
    const armor = named(ItemEnrichers.MoonswaddledArmor, "Moonswaddled Leather Armor", "armor");
    expect(armor.override.data.system.armor.magicalBonus).toBeNull();
    expect(effect(armor, "Moonswaddled Armor: Night").options.disabled).toBe(true);
    const monocle = named(ItemEnrichers.MonocleOfClarity, "Monocle of Clarity");
    expect(monocle.clearAutoEffects).toBe(true);
    expect(names(monocle)).toHaveLength(3);
    expect(effect(monocle, "Monocle of Clarity: Filter of Darkvision")).toMatchObject({ activityMatch: "Filter of Darkvision", options: { durationSeconds: 3600 } });
    const shield = named(ItemEnrichers.Overshield, "Overshield", "armor");
    expect(JSON.parse(effect(shield, "Overshield: Heroic Glow").changes[0].conditions)).toEqual([{ k: "attributes.hp.temp", o: "gt", v: 0 }]);
  });

  it("builds the memento's grapples and its once-per-12-hours pseudopod on the weapon forms only", () => {
    expect(named(ItemEnrichers.MementoOfTheShapeless, "Memento of the Shapeless", "ammunition", "consumable", true).additionalActivities).toEqual([]);
    const memento = named(ItemEnrichers.MementoOfTheShapeless, "Memento of the Shapeless (Longsword)", "weapon", "weapon", true);
    expect(names(memento)).toEqual(["Pseudopod Grapple", "Pseuperpod", "Pseuperpod Grapple", "Pseuperpod: Failed by 5"]);
    const pod = activity(memento, "Pseuperpod");
    expect(pod.overrides.data).toMatchObject({ damage: { includeBase: false }, range: { value: "30", units: "ft" }, uses: { max: "1", recovery: [] } });
    // without the base part dnd5e adds no magic bonus, so the 6d8 carries the +2
    expect(pod.overrides.data.damage.parts[0]).toMatchObject({ number: 6, denomination: 8, bonus: "2" });
    // the pull-and-hold effect is only for a failure by 5 or more
    expect(activity(memento, "Pseuperpod Grapple").overrides.noeffect).toBe(true);
    expect(effect(memento, "Memento of the Shapeless: Pulled and Grappled").activityMatch).toBe("Pseuperpod: Failed by 5");
    expect(activity(memento, "Pseuperpod Grapple").build.saveOverride.dc.formula).toBe("15");
    expect(memento.override.retainActivityUseSpent).toBe(true);
  });

  it("gives every lasher rune its own daily use", () => {
    const lasher = named(ItemEnrichers.MonsterbaneLasher, "Monsterbane Lasher", "weapon");
    expect(names(lasher)).toHaveLength(7);
    const thunder = activity(lasher, "Thunder Rune");
    expect(thunder.overrides.data.uses).toMatchObject({ max: "1", recovery: [{ period: "dawn", type: "recoverAll" }] });
    expect(thunder.build.damageParts[0]).toMatchObject({ number: 2, denomination: 4, types: ["thunder"] });
  });

  it("sets cast details on the shipped casts", async () => {
    const mask = await parsedCasts(ItemEnrichers.MaskOfDendallen, ["Fear", "Tongues"]);
    expect(mask.Fear.spell.challenge).toMatchObject({ save: "16", override: true });
    const pike = await parsedCasts(ItemEnrichers.PikeOfTheForgottenLegion, ["Spirit Guardians"]);
    expect(pike["Spirit Guardians"].spell.challenge).toMatchObject({ save: "17", override: true });
    const bubble = await parsedCasts(ItemEnrichers.PackOfLevibubbleSugarbombs, ["Levitate"]);
    expect(bubble.Levitate.spell.properties).toContain("concentration");
    expect(bubble.Levitate.duration).toMatchObject({ value: "10", units: "minute", override: true });
    const kanabo = await parsedCasts(ItemEnrichers.NightstalkersKanabo, ["Invisibility"]);
    expect(kanabo.Invisibility.activation).toMatchObject({ type: "bonus", override: true });
    expect(kanabo.Invisibility.range).toMatchObject({ units: "self", override: true });
  });

  it("clears the phoenix ammunition's always-on die for an activity and sets the phase axe's thrown range", () => {
    const arrow = named(ItemEnrichers.PhoenixAmmunition, "Phoenix Arrow", "ammunition", "consumable");
    expect(arrow.override.removeDamage).toBe(true);
    const ammo = { system: { properties: ["mgc"] } };
    arrow.override.func({ enricher: { data: ammo } });
    expect(ammo.system.properties).toEqual(["mgc", "ret"]);
    expect(arrow.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 6, types: ["fire"] });
    expect(names(arrow)).toEqual(["Set Ablaze"]);
    const axe = named(ItemEnrichers.PhaseAxe, "Phase Axe", "weapon", "weapon", true);
    expect(axe.override.data.system.range).toEqual({ value: 20, long: 60, units: "ft" });
  });

  it("enchants the unarmed strike with fire and reduces damage when unarmored", () => {
    const pendant = named(ItemEnrichers.PendantOfTheTemperedFury, "Pendant of the Tempered Fury", "wondrous", "equipment", true);
    expect(pendant.stopDefaultActivity).toBe(true);
    expect(activity(pendant, "Ignite Your Hands").init.type).toBe("enchant");
    const ignite = effect(pendant, "Ignite Your Hands");
    expect(ignite.changes.map((change: any) => change.key)).toEqual(["name", "system.damage.base.types", "activities[attack].damage.parts"]);
    expect(JSON.parse(ignite.changes[2].value)).toMatchObject({ number: 1, denomination: 4, types: ["fire"] });
    const light = effect(pendant, "Pendant of the Tempered Fury: Burning Hands");
    expect(ignite.data.flags.ddbimporter.effectRiders).toEqual([light.data._id]);
    expect(light.options.disabled).toBeUndefined();
    expect(effect(pendant, "Pendant of the Tempered Fury: Tempered").changes.map((change: any) => change.value)).toEqual(["-3", "-3", "-3"]);
  });

  it("keeps curse activities usable before attunement", () => {
    const mask = named(ItemEnrichers.MaskOfDendallen, "Mask of Dendallen", "wondrous", "equipment", true);
    expect(mask.activity.data.visibility).toEqual({ requireMagic: false });
    for (const name of ["Curse: Rolled a 1", "Changed Voice"]) {
      expect(activity(mask, name).overrides.data.visibility.requireMagic, name).toBe(false);
    }
    expect(activity(mask, "Cast Fear").overrides.data?.visibility?.requireMagic).not.toBe(false);
    const periapt = named(ItemEnrichers.PeriaptOfReflection, "Periapt of Reflection", "wondrous", "equipment", true);
    expect(activity(periapt, "Curse: Insecurity").overrides.data.visibility.requireMagic).toBe(false);
  });

  it("skips the kanabo's sleep for exhaustion-immune creatures and sets the kraken escape at 5 feet", () => {
    const kanabo = named(ItemEnrichers.NightstalkersKanabo, "Nightstalker's Kanabo", "weapon", "weapon", true);
    expect(JSON.parse(effect(kanabo, "Nightstalker's Kanabo: Unconscious").data.system.conditions))
      .toEqual({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "exhaustion" } });
    const whip = named(ItemEnrichers.KrakensWhip, "Kraken's Whip", "weapon", "weapon", true);
    expect(activity(whip, "Escape the Grasp").overrides.data.range).toMatchObject({ value: "5", units: "ft" });
  });

  it("spends one piece of the stack when eaten, and stays at quantity 0", () => {
    for (const [Enricher, name] of [
      [ItemEnrichers.HastySugarbomb, "Hasty Sugarbomb"],
      [ItemEnrichers.KindleEggSugarbomb, "Kindle Egg Sugarbomb"],
      [ItemEnrichers.PepperminceSugarbomb, "Peppermince Sugarbomb"],
      [ItemEnrichers.MerryBerry, "Merry Berry"],
    ] as const) {
      const food = named(Enricher, name);
      expect(food.override.spendOwnQuantity, name).toBe(true);
      expect(food.activity, name).toMatchObject({ addItemConsume: true, itemConsumeValue: "1" });
    }
    expect(named(ItemEnrichers.MerryBerry, "Merry Berry").activity.data.range).toMatchObject({ units: "touch" });
    const conditions = effect(named(ItemEnrichers.PepperminceSugarbomb, "Peppermince Sugarbomb"), "Peppermince Sugarbomb: Sharpened").changes[0].conditions;
    expect(JSON.parse(conditions)).toContainEqual({ k: "roll.damage.type", o: "in", v: ["piercing", "slashing"] });
  });

  it("starts the mirrorlight edge without projections and toggles its light per projection", () => {
    const edge = named(ItemEnrichers.MirrorlightEdge, "Mirrorlight Edge", "weapon", "weapon", true);
    expect(edge.override.uses).toMatchObject({ max: "2", spent: 2 });
    expect(edge.override.retainUseSpent).toBe(true);
    expect(effect(edge, "Mirrorlight Edge: One Projection").options.disabled).toBe(true);
    expect(effect(edge, "Mirrorlight Edge: Two Projections").tokenChanges[0]).toMatchObject({ value: "20" });
  });

  it("transforms into a riding horse, summons a raven familiar and kicks open locks", async () => {
    const boots = named(ItemEnrichers.IronshodTrotters, "Ironshod Trotters");
    const horse = activity(boots, "Become a Horse");
    expect(horse.init.type).toBe("transform");
    expect(horse.overrides.data.profiles[0].name).toBe("Riding Horse#4775839");
    expect(horse.overrides.data.settings.keep).toEqual(expect.arrayContaining(["mental", "saves", "skills", "hp", "type"]));
    expect(horse.overrides.data.uses.recovery).toEqual([{ period: "dawn", type: "recoverAll", formula: "" }]);
    const mantle = named(ItemEnrichers.OmenbringersMantle, "Omenbringer's Mantle");
    expect(activity(mantle, "Raven Familiar").init.type).toBe("summon");
    const kick = await parsedCasts(ItemEnrichers.KnockingBoots, ["Knock"]);
    expect(kick.Knock.range).toMatchObject({ units: "touch", override: true });
  });

  it("douses the infernal aegis with the same command and haunts with Disadvantage against the wielder", () => {
    const aegis = named(ItemEnrichers.InfernalAegis, "Infernal Aegis", "armor", "equipment", true);
    expect(aegis.type).toBe("enchant");
    expect(effect(aegis, "Infernal Aegis: Ablaze").changes).toContainEqual(expect.objectContaining({ key: "activities[enchant].name", value: "Douse the Shield" }));
    const pike = named(ItemEnrichers.PikeOfTheForgottenLegion, "Pike of the Forgotten Legion", "weapon", "weapon", true);
    const haunted = effect(pike, "Pike of the Forgotten Legion: Haunted");
    expect(haunted.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.disadvantage", value: "opponentId === effectOriginTokenId" });
    expect(JSON.parse(haunted.data.system.conditions)).toEqual({ o: "NOT", v: { k: "details.type.value", o: "exact", v: "undead" } });
    const pearl = named(ItemEnrichers.PearlOfWisdomQuiver, "Pearl of Wisdom Quiver", "wondrous", "equipment", true);
    expect(pearl.effects[0].ac5eChanges[0].value).toContain("once");
    expect(pearl.effects[1].options.disabled).toBeUndefined();
  });
});
