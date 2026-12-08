/**
 * A cross-section of the branchier spell enrichers.
 *
 * Spell enrichers fork on three axes the audit cannot cover from one capture:
 * the 2014/2024 ruleset, whether midi-qol is installed (`useMidiAutomations`),
 * and character state such as a class feature that upgrades the spell. The
 * spell audit replays RAW muncher payloads, which pin one ruleset and have no
 * character at all, so the feature-dependent and midi paths never run there -
 * and the audit is skipped outright in CI.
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
/** Flipped per test to exercise the midi-only automation branches. */
const modules = vi.hoisted(() => ({ midiQolInstalled: true }));

vi.mock("../../../src/lib/_module", async () => ({
  logger: loggerMock,
  utils: (await vi.importActual<any>("../../../src/lib/Utils")).default,
}));
vi.mock("../../../src/parser/spells/CharacterSpellFactory", () => ({ default: class {} }));
vi.mock("../../../src/parser/spells/DDBSpell", () => ({ default: class {} }));
vi.mock("../../../src/parser/lib/_module", () => parserLib);
vi.mock("../../../src/parser/enrichers/effects/_module", async () => ({
  AutoEffects: { effectModules: () => modules },
  EnchantmentEffects: {},
  ChangeHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/ChangeHelper")).default,
  BehaviorHelper: (await vi.importActual<any>("../../../src/parser/enrichers/effects/BehaviorHelper")).default,
  SRDEffects: (await vi.importActual<any>("../../../src/parser/enrichers/effects/SRDEffects")).default,
  EffectGenerator: {},
}));

import * as SpellEnrichers from "../../../src/parser/enrichers/spell/_module";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";
import SRDEffects from "../../../src/parser/enrichers/effects/SRDEffects";
import VineAttack from "../../../src/parser/enrichers/monster/GraspingVine/VineAttack";
import ReapingScythe from "../../../src/parser/enrichers/monster/ReaperSpirit/ReapingScythe";
import ChannelMagic from "../../../src/parser/enrichers/monster/HomunculusServant/ChannelMagic";

beforeAll(() => {
  installActivityConfigStubs();
});

type TEnricher = new (options: any) => any;

beforeAll(async () => {
  const { default: DDBDataUtils } = await import("../../../src/parser/lib/DDBDataUtils");
  for (const key of Object.getOwnPropertyNames(DDBDataUtils)) {
    if (typeof (DDBDataUtils as any)[key] === "function") {
      parserLib.DDBDataUtils[key] = (DDBDataUtils as any)[key].bind(DDBDataUtils);
    }
  }
  Object.assign(parserLib.DDBTemplateStrings, await import("../../../src/parser/lib/DDBTemplateStrings"));
});

beforeEach(() => {
  modules.midiQolInstalled = true;
});

function build(Enricher: TEnricher, options: Record<string, any> = {}): any {
  return makeEnricherData(Enricher, { name: "Test Spell", ...options } as any);
}

/** A ranger who has the class feature that upgrades Hunter's Mark to a d10. */
const WITH_FOE_SLAYER = {
  classes: [{
    level: 17,
    definition: { name: "Ranger" },
    subclassDefinition: null,
    classFeatures: [{ definition: { name: "Foe Slayer", requiredLevel: 17 } }],
  }],
};

describe("HailOfThorns", () => {
  const Enricher = SpellEnrichers.HailOfThorns;

  it("casts through a self activity in 2014 and straight to the save in 2024", () => {
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.type).toBe("utility");
    expect(legacy.activity).toMatchObject({ name: "Cast", targetType: "self", noTemplate: true });

    const modern = build(Enricher);
    expect(modern.type).toBe("none");
    expect(modern.activity).toBeNull();
  });

  it("makes the save a special-activation rider in 2014 and a bonus action in 2024", () => {
    const [legacy] = build(Enricher, { is2014: true }).additionalActivities;
    expect(legacy.overrides).toEqual({ activationType: "special", overrideActivation: true });
    expect(legacy.build).toMatchObject({ generateConsumption: true, noSpellslot: true });

    const [modern] = build(Enricher).additionalActivities;
    expect(modern.overrides).toEqual({ activationType: "bonus", overrideActivation: false });
    expect(modern.build).toMatchObject({ generateConsumption: false, noSpellslot: false });
  });

  it("only 2014 needs the macro effect, but both keep the 5 ft template", () => {
    expect(build(Enricher, { is2014: true }).effects[0].name).toBe("Hail of Thorns");
    expect(build(Enricher).effects).toEqual([]);
    // the item macro ships either way; the effect is what changes
    expect(build(Enricher).itemMacro).toEqual({ type: "spell", name: "hailOfThorns.js" });
    for (const is2014 of [true, false]) {
      expect(build(Enricher, { is2014 }).override.data.system.target.template)
        .toMatchObject({ type: "radius", size: "5", units: "ft" });
    }
  });
});

describe("HuntersMark", () => {
  const Enricher = SpellEnrichers.HuntersMark;

  it("takes any damage type in 2014 and force only in 2024", () => {
    const damageParts = (e: any): any => e.additionalActivities[0].build.damageParts[0];
    expect(damageParts(build(Enricher, { is2014: true })).types.length).toBeGreaterThan(1);
    expect(damageParts(build(Enricher)).types).toEqual(["force"]);
  });

  it("upgrades the die to a d10 for a 2024 ranger with Foe Slayer", () => {
    const die = (e: any): number => e.additionalActivities[0].build.damageParts[0].denomination;
    expect(die(build(Enricher))).toBe(6);
    expect(die(build(Enricher, { character: WITH_FOE_SLAYER }))).toBe(10);
    // 2014 Foe Slayer is a different feature entirely and must not upgrade the die
    expect(die(build(Enricher, { is2014: true, character: WITH_FOE_SLAYER }))).toBe(6);
  });

  it("matches the ac5e damage bonus to the die it just chose", () => {
    const bonus = (e: any): string => e.effects[0].ac5eChanges[0].value;
    expect(bonus(build(Enricher, { is2014: true }))).toContain("bonus=1d6;");
    expect(bonus(build(Enricher))).toContain("bonus=1d6[force];");
    expect(bonus(build(Enricher, { character: WITH_FOE_SLAYER }))).toContain("bonus=1d10[force];");
  });

  it("always offers a free move of the mark", () => {
    const [, move] = build(Enricher).additionalActivities;
    expect(move).toMatchObject({ duplicate: true });
    expect(move.overrides).toMatchObject({ name: "Move Hunter's Mark", removeSpellSlotConsume: true });
  });

  it("points the damage bonus macro at this item, not the global document", () => {
    // regression: this read the bare global `document`, so DDBMacros built the
    // macro reference from the DOM Document instead of the spell
    const spell = { name: "Hunter's Mark", flags: {} };
    const automation = build(Enricher, { data: spell }).effects
      .find((effect: any) => effect.name === "Hunter's Mark (Automation)");
    expect(automation.damageBonusMacroChanges[0].document).toBe(spell);
  });
});

describe("ThunderousSmite", () => {
  const Enricher = SpellEnrichers.ThunderousSmite;

  it("adds the 2014 midi cast activity only when midi is installed", () => {
    const names = (e: any): string[] => e.additionalActivities.map((a: any) => a.init.name);
    expect(names(build(Enricher, { is2014: true, ddbParser: { useMidiAutomations: true } })))
      .toEqual(["Save vs Pushed", "Cast (Automation)"]);

    modules.midiQolInstalled = false;
    expect(names(build(Enricher, { is2014: true, ddbParser: { useMidiAutomations: true } })))
      .toEqual(["Save vs Pushed"]);
  });

  it("never adds it for 2024, midi or not", () => {
    const e = build(Enricher, { ddbParser: { useMidiAutomations: true } });
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Save vs Pushed"]);
    expect(e.clearAutoEffects).toBe(false);
  });

  it("scales the thunder damage by whole slot levels", () => {
    expect(build(Enricher).activity.data.damage.parts[0]).toMatchObject({
      number: 2,
      denomination: 6,
      types: ["thunder"],
      scaling: { mode: "whole", number: 1 },
    });
  });
});

describe("smites whose save only decides the condition", () => {
  it.each([
    ["WrathfulSmite", true],
    ["WrathfulSmite", false],
    ["BlindingSmite", true],
    ["BoneChillingSmite", false],
  ])("%s (2014: %s) never halves its damage on a save and can crit", (name, is2014) => {
    const e = build((SpellEnrichers as Record<string, TEnricher>)[name], { is2014 });
    expect(e.activity).toMatchObject({ allowCritical: true, data: { damage: { onSave: "full" } } });
  });
});

describe("BlindingSmite", () => {
  const Enricher = SpellEnrichers.BlindingSmite;

  it("blinds outright in 2024: a damage cast plus a slot-free end-of-turn save", () => {
    const e = build(Enricher);
    expect(e.type).toBe("damage");
    expect(e.activity).toEqual({ allowCritical: true });
    const [save] = e.additionalActivities;
    expect(save.init).toEqual({ name: "End of Turn Save", type: "save" });
    expect(save.build).toMatchObject({ noSpellslot: true, generateDamage: false, noeffect: true });
    expect(save.build.saveOverride.ability).toEqual(["con"]);
  });

  it("keeps the 2014 cast as the save", () => {
    const e = build(Enricher, { is2014: true });
    expect(e.type).toBeNull();
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("BanishingSmite", () => {
  const Enricher = SpellEnrichers.BanishingSmite;

  it("adds the 2024 Charisma save on the cast, with full damage", () => {
    const e = build(Enricher);
    expect(e.type).toBe("save");
    expect(e.activity).toEqual({ allowCritical: true, data: { damage: { onSave: "full" } } });
  });

  it("keeps 2014 a damage cast with no save", () => {
    const e = build(Enricher, { is2014: true });
    expect(e.type).toBe("damage");
    expect(e.activity).toEqual({ allowCritical: true });
  });
});

describe("ContactOtherPlane", () => {
  const Enricher = SpellEnrichers.ContactOtherPlane;

  it("saves against a fixed DC 15, with no damage on a success", () => {
    const e = build(Enricher);
    expect(e.activity.data.save.dc).toEqual({ calculation: "", formula: "15" });
    expect(e.activity.data.damage.onSave).toBe("none");
    expect(e.activity.data.damage.parts[0].scaling.mode).toBe("none");
  });

  it("lasts until a Long Rest: Incapacitated in 2024, insanity in 2014", () => {
    const modern = build(Enricher).effects[0];
    expect(modern).toMatchObject({ statuses: ["Incapacitated"], options: { durationSeconds: null, expiry: "longRest" } });
    const legacy = build(Enricher, { is2014: true }).effects[0];
    expect(legacy.name).toBe("Contact Other Plane: Insanity");
    expect(legacy.statuses).toBeUndefined();
    expect(legacy.options.description).toMatch(/^On a failed save only/);
    expect(legacy.options).toMatchObject({ durationSeconds: null, expiry: "longRest" });
  });
});

describe("BrandingSmite", () => {
  const Enricher = SpellEnrichers.BrandingSmite;

  it("adds the automation activity, effect and macro only for 2014 with midi", () => {
    const midi2014 = build(Enricher, { is2014: true, ddbParser: { useMidiAutomations: true } });
    expect(midi2014.additionalActivities).toHaveLength(1);
    expect(midi2014.clearAutoEffects).toBe(true);
    expect(midi2014.effects).toHaveLength(1);
    expect(midi2014.itemMacro).toMatchObject({ name: "brandingSmite.js" });

    const plain2014 = build(Enricher, { is2014: true });
    expect(plain2014.additionalActivities).toEqual([]);
    expect(plain2014.clearAutoEffects).toBe(false);
    // the macro is a 2014 concern regardless of midi
    expect(plain2014.itemMacro).toMatchObject({ name: "brandingSmite.js" });

    const modern = build(Enricher, { ddbParser: { useMidiAutomations: true } });
    expect(modern.additionalActivities).toEqual([]);
    expect(modern.itemMacro).toBeNull();
    expect(modern.setMidiOnUseMacroFlag).toBeNull();
  });
});

describe("Contagion", () => {
  const Enricher = SpellEnrichers.Contagion;

  it("picks the macro and the effect's activity for the ruleset", () => {
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.itemMacro.name).toBe("contagion2014.js");
    expect(legacy.effects[0].activityMatch).toBe("Cast");
    expect(legacy.effects[0].macroChanges[0].macroName).toBe("contagion2014.js");

    const modern = build(Enricher);
    expect(modern.itemMacro.name).toBe("contagion2024.js");
    expect(modern.effects[0].activityMatch).toBe("Save");
  });

  it("names the effect for whether midi will drive it", () => {
    expect(build(Enricher, { is2014: true, ddbParser: { useMidiAutomations: true } }).effects[0].name)
      .toBe("Contagion");
    modules.midiQolInstalled = false;
    expect(build(Enricher, { is2014: true, ddbParser: { useMidiAutomations: true } }).effects[0].name)
      .toBe("Contagion: Poisoned");
  });

  it("keeps a stable activity id per original activity type", () => {
    // the id is referenced by the effect wiring, so it must not drift
    const asSave = makeEnricherData(Enricher, { ddbParser: { _originalActivity: { type: "save" } } } as any);
    // _originalActivity lives on the enricher, not the parser, so the default applies here
    expect(asSave.activity).toEqual({ id: "ddbContagionCast", name: "Cast" });
  });
});

describe("SpiritGuardians", () => {
  const Enricher = SpellEnrichers.SpiritGuardians;

  it("casts as a utility whose emanation is difficult terrain and triggers the save from the region", () => {
    for (const is2014 of [true, false]) {
      const e = build(Enricher, { is2014 });
      expect(e.type).toBe("utility");
      expect(e.activity.name).toBe("Cast");
      // "Speed is halved in the Emanation" is spatial - untyped difficult terrain, no applied effect
      expect(e.activity.data.behaviors).toContainEqual(
        expect.objectContaining({ type: "difficultTerrain", config: { types: [] } }),
      );
      const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
      expect(macro.config.function).toBe("useActivity");
      // 2014 "starts its turn there" vs 2024 "ends its turn there"
      expect(macro.config.events).toEqual(["tokenEnter", is2014 ? "tokenTurnStart" : "tokenTurnEnd"]);
      expect(macro.config.args).toEqual({ activityName: "Save vs Damage" });
      expect(macro.config).toMatchObject({ oncePerTurn: true, scale: true, excludeSelf: true });
      expect(e.override.data.system.target.affects.type).toBe("enemy");
      expect(e.effects).toEqual([]);
      expect(e.itemMacro).toBeNull();

      const [save] = e.additionalActivities;
      expect(save.init).toEqual({ name: "Save vs Damage", type: "save" });
      expect(save.build.generateConsumption).toBe(false);
      expect(save.build.noSpellslot).toBe(true);
      expect(save.build.saveOverride.ability).toEqual(["wis"]);
      expect(save.build.onSave).toBe("half");
      expect(save.build.damageParts).toEqual([
        expect.objectContaining({
          number: 3,
          denomination: 8,
          types: ["necrotic", "radiant"],
          scaling: expect.objectContaining({ mode: "whole", number: 1 }),
        }),
      ]);
      expect(save.build.targetOverride.override).toBe(true);
      // allies are designated unaffected: the region takes its dispositions from the save it fires
      expect(save.build.targetOverride.affects.type).toBe("enemy");
    }
  });
});

describe("region behavior spells", () => {
  it("Silence applies the official Silenced spell effect through an applyActiveEffect behavior", () => {
    const e = build(SpellEnrichers.Silence);
    expect(e.type).toBe("utility");
    expect(e.activity.data.behaviors).toEqual([
      expect.objectContaining({
        type: "applyActiveEffect",
        config: {
          effects: [SRDEffects.spell("silenced")],
          sizes: [],
          types: [],
        },
      }),
    ]);
    expect(e.effects).toEqual([]);
    expect(e.itemMacro).toBeNull();
    expect(e.setMidiOnUseMacroFlag).toBeNull();
  });

  it("Aura of Life applies the official Aura of Life spell effect to allies", () => {
    const e = build(SpellEnrichers.AuraOfLife);
    expect(e.activity.data.behaviors[0].config.effects).toEqual([SRDEffects.spell("auraOfLife")]);
    expect(e.effects).toEqual([]);
    expect(e.override.data.system.target.affects.type).toBe("ally");
  });

  it.each([
    ["SpikeGrowth", ["plants"]],
    ["Entangle", ["plants"]],
    ["Web", ["web"]],
    ["SleetStorm", ["ice"]],
    ["IceStorm", ["ice"]],
    ["BlackTentacles", []],
    ["InsectPlague", []],
    ["BladeBarrier", []],
    ["StormOfVengeance", []],
    ["Grease", []],
    ["ConjureMinorElementals", []],
  ])("%s emits a difficultTerrain behavior with types %j", (name, types) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.activity.data.behaviors).toContainEqual(
      expect.objectContaining({ type: "difficultTerrain", config: { types } }),
    );
  });

  it("Spike Growth casts as a utility and rolls Movement Damage from the region", () => {
    const e = build(SpellEnrichers.SpikeGrowth);
    expect(e.type).toBe("utility");
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenMoveWithin"]);
    expect(macro.config.args.activityName).toBe("Movement Damage");
    expect(macro.config.oncePerTurn).toBe(false);
    const damage = e.additionalActivities.find((a: any) => a.init.name === "Movement Damage");
    expect(damage.build.damageParts[0]).toMatchObject({ number: 2, denomination: 4, types: ["piercing"] });
    // RAW Spike Growth has no higher-level clause: flat 2d4, and no slot consumed on direct use
    expect(damage.build.damageParts[0].scaling.mode).toBe("none");
    expect(damage.build.noSpellslot).toBe(true);
  });

  it.each(["Cloudkill", "IncendiaryCloud", "Moonbeam", "CreateBonfire", "SpellfireStorm", "ConjureWoodlandBeings", "Web", "Grease", "InsectPlague"])(
    "%s no longer carries ActiveAuras machinery", (name) => {
      const e = build((SpellEnrichers as any)[name]);
      for (const effect of e.effects ?? []) {
        expect(effect.activeAurasOnly).toBeUndefined();
        expect(effect.data?.flags?.ActiveAuras).toBeUndefined();
        expect(effect.macroChanges).toBeUndefined();
      }
      expect(e.setMidiOnUseMacroFlag).toBeNull();
      expect(e.override?.data?.flags?.ddbimporter?.effect).toBeUndefined();
    });
});

describe("native aura spells", () => {
  it.each([
    ["CrusadersMantle", "Crusader's Mantle"],
    ["PassWithoutTrace", "Pass without Trace"],
    ["CircleOfPower", "Circle of Power"],
    ["HolyAura", "Holy Aura"],
    ["AlustrielsMooncloak", "Within Moonlight"],
    ["AuraOfPurity", "Aura of Purity"],
  ])("%s applies a standalone %s effect through applyActiveEffect", (name, effectName) => {
    const e = build((SpellEnrichers as any)[name]);
    const behaviors = e.activity.data.behaviors;
    expect(behaviors.some((b: any) => b.type === "applyActiveEffect" && b.config.effects.includes(effectName))).toBe(true);
    const standalone = e.effects.find((effect: any) => effect.name === effectName);
    expect(standalone.standalone).toBe(true);
    expect(e.effects.some((effect: any) => effect.auraeffects)).toBe(false);
  });

  it("Holy Aura gives attackers disadvantage against warded creatures in midi and AC5e", () => {
    const aura = build(SpellEnrichers.HolyAura).effects.find((effect: any) => effect.name === "Holy Aura");
    expect(aura.midiChanges).toEqual([expect.objectContaining({ key: "flags.midi-qol.grants.disadvantage.attack.all", value: "1" })]);
    expect(aura.ac5eChanges).toEqual([expect.objectContaining({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: "1" })]);
  });

  it("Holy Aura's blindness and light follow the ruleset", () => {
    const blinded = (is2014: boolean) => build(SpellEnrichers.HolyAura, { is2014 }).effects.find((e: any) => e.name === "Holy Aura: Blinded");
    expect(blinded(true).options.expiry).toBeUndefined();
    expect(blinded(false).options.expiry).toBe("targetEnd");
    const hasLight = (is2014: boolean) => build(SpellEnrichers.HolyAura, { is2014 }).effects.some((e: any) => e.name === "Holy Aura: Light");
    expect(hasLight(true)).toBe(true);
    expect(hasLight(false)).toBe(false);
  });

  it.each([
    ["WardingWind", []],
    ["DarkStar", []],
    ["HungerOfHadar", []],
    ["EruptingEarth", ["rocks"]],
    ["EarthTremor", ["rocks"]],
    ["WrathOfNature", ["plants"]],
    ["Earthquake", ["rocks"]],
    ["WallOfWater", ["liquid"]],
    ["InvestitureOfIce", ["ice"]],
  ])("%s emits difficultTerrain %j", (name, types) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.activity.data.behaviors.some((b: any) => b.type === "difficultTerrain" && b.config.types.join() === types.join())).toBe(true);
  });
});

describe("region dispositions via target.affects.type", () => {
  it.each([
    ["CrusadersMantle", "ally"],
    ["PassWithoutTrace", "ally"],
    ["HolyAura", "ally"],
    ["AlustrielsMooncloak", "ally"],
    ["AuraOfPurity", "ally"],
    ["CircleOfPower", "ally"],
    ["ConjureMinorElementals", "enemy"],
    ["WrathOfNature", "enemy"],
  ])("%s targets %s so the placed region derives that disposition", (name, affects) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.override.data.system.target.affects.type).toBe(affects);
  });
});

describe("stock SRD zone effects", () => {
  it.each([
    ["HungerOfHadar", [SRDEffects.condition("blinded")]],
    ["JallarzisStormOfRadiance", [SRDEffects.condition("blinded"), SRDEffects.condition("deafened")]],
    ["WardingWind", [SRDEffects.condition("deafened")]],
    ["DarkStar", [SRDEffects.condition("deafened"), SRDEffects.damageImmunity("thunder")]],
    ["AuraOfPurity", [SRDEffects.damageResistance("poison"), "Aura of Purity"]],
  ])("%s applies %j", (name, effects) => {
    const e = build((SpellEnrichers as any)[name]);
    const behavior = e.activity.data.behaviors.find((b: any) => b.type === "applyActiveEffect");
    expect(behavior.config.effects).toEqual(effects);
  });
});

describe("ddbMacro region automation behaviors", () => {
  // one behavior per trigger unless the text says "only once per turn": a behavior's once-per-turn
  // limit covers all its events, so a shared one lets an entry swallow the end-of-turn save
  const BOTH = [["tokenEnter", "tokenTurnEnd"]];
  const APART = [["tokenEnter"], ["tokenTurnEnd"]];
  it.each([
    ["BladeBarrier", BOTH, "ddbBlaBarZoneSa1", false],
    ["Moonbeam", BOTH, "ddbMoonbeamZone1", false],
    ["Cloudkill", BOTH, "ddbCloKilZoneSa1", false],
    ["IncendiaryCloud", BOTH, "ddbIncCloZoneSa1", false],
    ["IncendiaryCloud", APART, "ddbIncCloZoneSa1", true],
    ["CreateBonfire", APART, "ddbBonfirZoneSa1", true],
    ["InsectPlague", BOTH, "ddbInsPlaZoneSa1", false],
    ["InsectPlague", APART, "ddbInsPlaZoneSa1", true],
    ["SpellfireStorm", BOTH, "ddbSpellStormSa1", false],
    ["ConjureWoodlandBeings", BOTH, "ddbConjWoodBeSav", false],
  ])("%s triggers useActivity against its no-consumption ongoing activity on %j (2014: %s)", (name, events, activity, is2014) => {
    const e = build((SpellEnrichers as any)[name], { is2014 });
    const triggers = e.activity.data.behaviors.filter((b: any) => b.type === "ddbMacro");
    expect(triggers.map((macro: any) => macro.config.events)).toEqual(events);
    for (const macro of triggers) {
      expect(macro.config.function).toBe("useActivity");
      expect(macro.config.activity).toBe(activity);
      expect(macro.config.args).toEqual({});
      expect(macro.config).toMatchObject({ oncePerTurn: true, scale: true, macroParameters: "{}" });
    }
  });

  it.each([
    ["Moonbeam", "ddbMoonbeamZone1"],
    ["Cloudkill", "ddbCloKilZoneSa1"],
    ["IncendiaryCloud", "ddbIncCloZoneSa1"],
    ["CreateBonfire", "ddbBonfirZoneSa1"],
    ["Grease", "ddbGreaseZoneSa1"],
    ["InsectPlague", "ddbInsPlaZoneSa1"],
    ["BlackTentacles", "ddbBlaTenZoneSa1"],
  ])("%s duplicates its save as a special-activation Ongoing Save without consumption", (name, id) => {
    const e = build((SpellEnrichers as any)[name]);
    const ongoing = e.additionalActivities.find((a: any) => a.id === id);
    expect(ongoing.duplicate).toBe(true);
    expect(ongoing.overrides).toMatchObject({
      name: "Ongoing Save",
      activationType: "special",
      removeSpellSlotConsume: true,
      noConsumeTargets: true,
      noTemplate: true,
    });
    expect(ongoing.overrides.data.behaviors).toEqual([]);
  });

  it("Grease saves on every entry because neither ruleset limits it to once per turn", () => {
    const e = build(SpellEnrichers.Grease);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenEnter", "tokenTurnEnd"]);
    expect(macro.config.activity).toBe("ddbGreaseZoneSa1");
    expect(macro.config.oncePerTurn).toBe(false);
  });

  it.each([
    ["Moonbeam"],
    ["Cloudkill"],
  ])("%s uses turn start in 2014 and turn end in 2024", (name) => {
    expect(build((SpellEnrichers as any)[name], { is2014: true }).activity.data.behaviors
      .find((b: any) => b.type === "ddbMacro").config.events).toEqual(["tokenEnter", "tokenTurnStart"]);
    expect(build((SpellEnrichers as any)[name]).activity.data.behaviors
      .find((b: any) => b.type === "ddbMacro").config.events).toEqual(["tokenEnter", "tokenTurnEnd"]);
  });

  it("Black Tentacles branches the turn event by ruleset", () => {
    expect(build(SpellEnrichers.BlackTentacles, { is2014: true }).activity.data.behaviors[1].config.events)
      .toEqual(["tokenEnter", "tokenTurnStart"]);
    expect(build(SpellEnrichers.BlackTentacles).activity.data.behaviors[1].config.events)
      .toEqual(["tokenEnter", "tokenTurnEnd"]);
    const config = build(SpellEnrichers.BlackTentacles).activity.data.behaviors[1].config;
    expect(config.activity).toBe("ddbBlaTenZoneSa1");
    // 2024: "A creature makes this save only once per turn."
    expect(config.oncePerTurn).toBe(true);
  });

  it("Hunger of Hadar wires its two per-turn activities by name", () => {
    const e = build(SpellEnrichers.HungerOfHadar);
    const macros = e.activity.data.behaviors.filter((b: any) => b.type === "ddbMacro");
    expect(macros.map((m: any) => [m.config.events[0], m.config.args.activityName])).toEqual([
      ["tokenTurnStart", "Start of Turn Damage"],
      ["tokenTurnEnd", "End of Turn Save vs Damage"],
    ]);
  });
});

describe("C/D region candidates wave", () => {
  it.each([
    ["GustOfWind", ["tokenTurnEnd"], "ddbGustWiZoneSa1", []],
    ["StormSphere", ["tokenTurnEnd"], "ddbStormSpZoneS1", [""]],
    ["JallarzisStormOfRadiance", ["tokenEnter", "tokenTurnEnd"], "ddbJalStoZoneSa1", []],
    ["Dawn", ["tokenTurnEnd"], "ddbDawnSpZoneSa1", []],
    ["Whirlwind", ["tokenEnter"], "ddbWhirlwZoneSa1", []],
    ["YolandesRegalPresence", ["tokenEnter", "tokenTurnEnd"], "ddbYolRegZoneSa1", []],
    ["CloudOfDaggers", ["tokenEnter", "tokenTurnEnd"], "ddbCloDagZoneDa1", []],
  ])("%s rolls at cast and triggers its Ongoing duplicate on %j", (name, events, activityId, terrain) => {
    const e = build((SpellEnrichers as any)[name]);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(events);
    expect(macro.config.activity).toBe(activityId);
    const dts = e.activity.data.behaviors.filter((b: any) => b.type === "difficultTerrain");
    expect(dts.map((b: any) => b.config.types.join())).toEqual(terrain.length && terrain[0] === "" ? [""] : terrain.length ? terrain : []);
    const ongoing = (e.additionalActivities ?? []).find((a: any) => a.overrides?.id === activityId || a.id === activityId);
    if (ongoing?.duplicate) expect(ongoing.overrides.data.behaviors).toEqual([]);
  });

  it.each([
    ["SickeningRadiance", ["tokenEnter", "tokenTurnStart"], "Ongoing Save", []],
    ["ZoneOfTruth", ["tokenEnter", "tokenTurnStart"], "Ongoing Save", []],
    ["StinkingCloud", ["tokenTurnStart"], "Ongoing Save", []],
    ["MaddeningDarkness", ["tokenTurnStart"], "Ongoing Save", []],
    ["Maelstrom", ["tokenTurnStart"], "Ongoing Save", [""]],
    ["DustDevil", ["tokenTurnEnd"], "Ongoing Save", []],
    ["CordonOfArrows", ["tokenEnter", "tokenTurnEnd"], "Ongoing Save", []], // one behavior per event
    ["HealingSpirit", ["tokenEnter", "tokenTurnStart"], "Ongoing Heal", []],
    ["DarkStar", ["tokenEnter", "tokenTurnStart"], "Ongoing Save", [""]],
    ["RavenousVoid", ["tokenEnter", "tokenTurnStart"], "Ongoing Damage", [""]],
  ])("%s casts as a utility and fires %j -> its no-roll-at-cast activity", (name, events, activityName, terrain) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.type).toBe("utility");
    const triggers = e.activity.data.behaviors.filter((b: any) => b.type === "ddbMacro");
    expect(triggers.flatMap((macro: any) => macro.config.events)).toEqual(events);
    for (const macro of triggers) expect(macro.config.args.activityName).toBe(activityName);
    const dts = e.activity.data.behaviors.filter((b: any) => b.type === "difficultTerrain");
    expect(dts.map((b: any) => b.config.types.join())).toEqual(terrain.length && terrain[0] === "" ? [""] : terrain.length ? terrain : []);
    const roll = e.additionalActivities.find((a: any) => a.init.name === activityName);
    expect(roll.build.generateConsumption).toBe(false);
    expect(roll.build.noSpellslot).toBe(true);
    expect(roll.build.activationOverride.type).toBe("special");
  });

  it.each([
    ["WallOfFire", "Damage", ["tokenEnter", "tokenTurnEnd"]],
    ["WallOfThorns", "Save to Travel Through Wall", ["tokenEnter", "tokenTurnEnd"]],
    ["WallOfLight", "Turn End Damage", ["tokenTurnEnd"]],
    ["WallOfIce", "Frigid Air Save", ["tokenEnter"]],
  ])("%s wires %s by name", (name, activityName, events) => {
    const e = build((SpellEnrichers as any)[name]);
    const triggers = e.activity.data.behaviors.filter((b: any) => b.type === "ddbMacro");
    expect(triggers.flatMap((macro: any) => macro.config.events)).toEqual(events);
    for (const macro of triggers) expect(macro.config.args.activityName).toBe(activityName);
  });

  // "enters ... for the first time on a turn or ends its turn there" with no "only once per turn":
  // each trigger is its own behavior, so an entry on a turn cannot swallow that turn's end save
  const APART = [["tokenEnter"], ["tokenTurnEnd"]];
  const BOTH = [["tokenEnter", "tokenTurnEnd"]];
  it.each([
    ["AcidRain", false, APART],
    ["CordonOfArrows", false, APART],
    ["CordonOfArrows", true, APART],
    ["CreateBonfire", true, APART],
    ["FieldOfReaping", false, APART],
    ["InvestitureOfFlame", true, APART],
    ["MistOfMourning", false, APART],
    ["TransmuteRock", true, APART],
    ["WallOfDeath", true, APART],
    ["WallOfFire", false, APART],
    ["WallOfFire", true, APART],
    ["WallOfGloom", false, APART],
    ["WallOfThorns", true, APART],
    // the 2024 printing says "only once per turn"
    ["WallOfThorns", false, BOTH],
    ["Forbiddance", false, APART],
  ])("%s (2014: %s) splits its triggers as %j", (name, is2014, events) => {
    const e = build((SpellEnrichers as any)[name], { is2014 });
    const behaviors = [
      ...(e.activity?.data?.behaviors ?? []),
      ...(e.additionalActivities ?? []).flatMap((a: any) => a.overrides?.data?.behaviors ?? []),
    ];
    const groups = behaviors.filter((b: any) => b.type === "ddbMacro").map((macro: any) => macro.config.events);
    expect(groups.slice(0, events.length)).toEqual(events);
  });

  // no "first time" and no once-per-turn wording: every entry and every turn end rolls, as for Grease
  it.each(["EncaseInIce", "LightningRing"])("%s rolls on every entry and turn end", (name) => {
    const e = build((SpellEnrichers as any)[name]);
    const [macro] = e.activity.data.behaviors.filter((b: any) => b.type === "ddbMacro");
    expect(macro.config).toMatchObject({ events: ["tokenEnter", "tokenTurnEnd"], oncePerTurn: false });
  });

  it("Gust of Wind uses turn start in 2014", () => {
    const macro = build(SpellEnrichers.GustOfWind, { is2014: true }).activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenTurnStart"]);
  });

  it("Cloud of Daggers uses turn start in 2014 and its duplicate is a damage clone", () => {
    const macro = build(SpellEnrichers.CloudOfDaggers, { is2014: true }).activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenEnter", "tokenTurnStart"]);
    expect(build(SpellEnrichers.CloudOfDaggers).additionalActivities[0].overrides.name).toBe("Ongoing Damage");
  });

  it("Investiture of Flame builds its emanation, aura damage and flame line", () => {
    const e = build(SpellEnrichers.InvestitureOfFlame);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.args.activityName).toBe("Aura Damage");
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "5" });
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Aura Damage", "Flame Line"]);
    expect(e.effects[0].changes.map((c: any) => c.value)).toEqual(["fire", "cold"]);
  });
});

describe("aura marker regions", () => {
  it("Cacophonic Shield marks tokens in the field and saves them on entry or turn end", () => {
    const e = build(SpellEnrichers.CacophonicShield);
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
    const apply = e.activity.data.behaviors.find((b: any) => b.type === "applyActiveEffect");
    expect(apply.config.effects).toEqual(["Cacophonic Shield Aura"]);
    expect(apply.ddbimporter.auraeffectsNever).toBe(true);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenEnter", "tokenTurnEnd"]);
    expect(macro.config.args.activityName).toBe("Save vs Damage and Deafness");
    expect(e.effects.find((h: any) => h.standalone).auraeffectsNever).toBe(true);
    expect(e.effects.find((h: any) => h.auraeffects).auraeffectsOnly).toBe(true);
    expect(e.effects.find((h: any) => h.name === "Shielded").activityMatch).toBe("Cast");
  });

  it("Cacophonic Shield leaves the shielded caster's own attack rolls alone", () => {
    const e = build(SpellEnrichers.CacophonicShield);
    const shielded = e.effects.find((h: any) => h.name === "Shielded");
    // dnd5e reads rolls.attack from the attacker, so that key would hinder the caster's own attacks
    expect(shielded.changes.map((c: any) => c.key)).toEqual(["system.traits.dr.value"]);
  });
});

describe("unconditional attack disadvantage on the core actor-level mode key", () => {
  it("Feline Chaos pairs the check disadvantage with core attack disadvantage", () => {
    const e = build(SpellEnrichers.FelineChaos);
    const chaos = e.effects.find((h: any) => h.name === "Feline Chaos");
    expect(chaos.changes.map((c: any) => c.key)).toContain("system.rolls.attack.mode");
    expect(chaos.changes.find((c: any) => c.key === "system.rolls.attack.mode").value).toBe("-1");
    expect(chaos.ac5eChanges).toBeUndefined();
  });

  it("Freyja's Allure works without AC5e", () => {
    const e = build(SpellEnrichers.FreyjasAllure);
    const [allure] = e.effects;
    expect(allure.ac5eOnly).toBeUndefined();
    expect(allure.changes).toEqual([
      { key: "system.rolls.attack.mode", value: "-1", type: "add", priority: 20 },
    ]);
  });

  it("Death Armor's Cast targets the touched creature, with the inky aura only under Aura Effects", () => {
    const e = build(SpellEnrichers.DeathArmor);
    const cast = e.additionalActivities.find((a: any) => a.init.name === "Cast");
    expect(cast.build.targetOverride).toBeUndefined();
    expect(cast.overrides.data.behaviors).toBeUndefined();
    const aura = e.effects.find((h: any) => h.auraeffects);
    expect(aura).toMatchObject({ activityMatch: "Cast", auraeffectsOnly: true, auraeffects: { distanceFormula: "5", disposition: -1 } });
  });
});

describe("Spirit Shroud region slow", () => {
  it("applies the standalone slow marker to tokens in the emanation without changing the self-targeting cast", () => {
    const e = build(SpellEnrichers.SpiritShroud);
    expect(e.activity.targetType).toBe("self");
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
    const apply = e.activity.data.behaviors.find((b: any) => b.type === "applyActiveEffect");
    expect(apply.config.effects).toEqual(["Slowed by Spirit Shroud"]);
    expect(apply.ddbimporter.auraeffectsNever).toBe(true);
    const standalone = e.effects.find((h: any) => h.standalone);
    expect(standalone.name).toBe("Slowed by Spirit Shroud");
    expect(standalone.changes[0].key).toBe("system.attributes.movement.bonus");
  });
});

describe("native teleport spell activities", () => {
  it("replaces Misty Step's import macro with a fixed native teleport", () => {
    const e = build(SpellEnrichers.MistyStep);
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({ activationType: "bonus", overrideActivation: true });
    expect(e.activity.data).toMatchObject({
      name: "Misty Step",
      range: { override: true, value: "30", units: "ft" },
      target: { override: true, prompt: false, affects: { count: "1", type: "self" } },
    });
    expect(e.activity.data).not.toHaveProperty("macro");
  });

  it("builds Dimension Door as a group-capable teleport at the spell's range", () => {
    const e = build(SpellEnrichers.DimensionDoor);
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({ name: "Teleport", activationType: "action" });
    expect(e.activity.data.range).toBeUndefined();
    expect(e.activity.data.target).toMatchObject({
      override: true,
      prompt: false,
      affects: { count: "2", type: "willing" },
    });
  });

  it("keeps Thunder Step's save/damage primary and adds a free teleport helper", () => {
    const e = build(SpellEnrichers.ThunderStep);
    expect(e.type).toBeNull();
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "10" });
    const [teleport] = e.additionalActivities;
    expect(teleport.init).toEqual({ name: "Teleport", type: "teleport" });
    expect(teleport.build).toMatchObject({
      noSpellslot: true,
      generateConsumption: true,
      generateDamage: false,
      generateSave: false,
      targetOverride: { prompt: false, affects: { count: "2", type: "willing" } },
      durationOverride: { units: "inst", concentration: false },
    });
    // the spell's own 90 feet, so an item cast that changes it reaches the teleport
    expect(teleport.build.rangeOverride).toBeUndefined();
    expect(teleport.overrides).toMatchObject({ noConsumeTargets: true, noSpellslot: true });
  });

  it("gives Far Step one consuming cast and a non-consuming repeat teleport", () => {
    const e = build(SpellEnrichers.FarStep);
    expect(e.type).toBe("teleport");
    expect(e.activity).toMatchObject({ name: "Cast and Teleport", activationType: "bonus" });
    expect(e.activity.data.range).toMatchObject({ override: true, value: "60", units: "ft" });
    const [repeat] = e.additionalActivities;
    expect(repeat.init).toEqual({ name: "Teleport Again", type: "teleport" });
    expect(repeat.build).toMatchObject({
      noSpellslot: true,
      rangeOverride: { value: "60", units: "ft" },
      activationOverride: { type: "bonus" },
      durationOverride: { units: "inst", concentration: false },
    });
    expect(repeat.overrides).toMatchObject({ noConsumeTargets: true, noSpellslot: true });
  });

  it("preserves Scatter's save primary and separates the adjudicated teleport", () => {
    const e = build(SpellEnrichers.Scatter);
    expect(e.type).toBeNull();
    const [teleport] = e.additionalActivities;
    expect(teleport.init).toEqual({ name: "Teleport Affected Creatures", type: "teleport" });
    expect(teleport.build).toMatchObject({
      noSpellslot: true,
      generateSave: false,
      targetOverride: { prompt: false, affects: { count: "5", type: "creature" } },
    });
    // the targets are within the spell's own 30 ft range; the distance travelled is the separate 120 ft
    expect(teleport.build.rangeOverride).toBeUndefined();
    expect(teleport.overrides).toMatchObject({
      noConsumeTargets: true,
      noSpellslot: true,
      data: { teleport: { override: true, value: "120" } },
    });
  });

  it("keeps Tree Stride's concentration cast separate from repeated travel", () => {
    const e = build(SpellEnrichers.TreeStride);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Cast", targetSelf: true });
    const [travel] = e.additionalActivities;
    expect(travel.init).toEqual({ name: "Travel Through Tree", type: "teleport" });
    expect(travel.build).toMatchObject({
      noSpellslot: true,
      rangeOverride: { value: "500", units: "ft" },
      activationOverride: { type: "special" },
      durationOverride: { units: "inst", concentration: false },
    });
    expect(travel.overrides).toMatchObject({ noConsumeTargets: true, noSpellslot: true });
  });
});

describe("official expiry idiom (dnd5e #7332 spells24 sweep)", () => {
  // The merged spells-6.0 PR converted "next turn" rider effects to the
  // pseudo-expiries (sourceStart/sourceEnd/targetStart/targetEnd). These pins
  // hold our enrichers to the same anchors, declared natively through
  // `options.expiry`; end-to-end expiry values are visible in the audit JSON's
  // effectDurations field.

  it("Shield anchors on the caster's turn start", () => {
    expect(build(SpellEnrichers.Shield).effects[0].options.expiry).toBe("sourceStart");
  });

  it("Absorb Elements' midi effects keep only their declared anchors (no raw data.duration shadow)", () => {
    const effects = build(SpellEnrichers.AbsorbElements).effects.filter((e: any) => e.midiOnly);
    const [extraDamage, resistance] = effects;
    // "the first time you hit with a melee attack on your next turn" - survives THROUGH that turn
    expect(extraDamage.options).toEqual({ expiry: "sourceEnd" });
    expect(extraDamage.daeSpecialDurations).toEqual(["DamageDealt"]);
    expect(extraDamage.data).toBeUndefined();
    // "until the start of your next turn"
    expect(resistance.options).toEqual({ expiry: "sourceStart" });
    expect(resistance.data).toBeUndefined();
  });

  it("Guiding Bolt keeps isAttacked for DAE and adds the caster's turn-end native bound", () => {
    const [glittering] = build(SpellEnrichers.GuidingBolt).effects;
    expect(glittering.options.expiry).toBe("sourceEnd");
    expect(glittering.daeSpecialDurations).toEqual(["isAttacked"]);
  });

  it("Starry Wisp's target-borne light expires on the caster's turn end", () => {
    expect(build(SpellEnrichers.StarryWisp).effects[0].options.expiry).toBe("sourceEnd");
  });

  it("Haste explicitly suppresses description-parsed expiries on the buff and applies Lethargy separately", () => {
    const e = build(SpellEnrichers.Haste);
    const [buff, lethargy] = e.effects;
    // stating the duration positively is load-bearing: the lethargy sentence would
    // otherwise be parsed onto the 1-minute buff (see the mixin's description-duration gate)
    expect(buff.options).toMatchObject({ durationSeconds: 60, expiry: "turnStart" });
    expect(buff.activityMatch).toBe("Cast");
    expect(lethargy).toMatchObject({
      name: "Lethargy",
      activityMatch: "Apply Lethargy",
      statuses: ["Incapacitated"],
      options: { expiry: "targetEnd" },
    });
    const [apply] = e.additionalActivities;
    expect(apply.init).toEqual({ name: "Apply Lethargy", type: "utility" });
    expect(apply.build).toMatchObject({ noSpellslot: true, generateConsumption: false });
  });

  it("Otto's 2024 short dance uses the hint (not a raw flag) and the main effect pins the spell duration", () => {
    const [short, main] = build(SpellEnrichers.IrresistibleDance).effects;
    expect(short.options.expiry).toBe("targetEnd");
    expect(short.data?.flags?.dae?.specialDuration).toBeUndefined();
    expect(main.options.durationSeconds).toBe(60);
  });

  it("Ray of Enfeeblement 2024 bounds the save-success rider on the caster's turn start", () => {
    const [brief] = build(SpellEnrichers.RayOfEnfeeblement).effects;
    expect(brief.name).toBe("Briefly Enfeebled");
    expect(brief.options.expiry).toBe("sourceStart");
    expect(brief.daeSpecialDurations).toEqual(["1Attack"]);
  });

  it("Color Spray and Ray of Sickness amend their auto condition effects with caster turn-end expiry", () => {
    expect(build(SpellEnrichers.ColorSpray).effects[0]).toMatchObject({
      noCreate: true,
      options: { expiry: "sourceEnd" },
    });
    // 2014 Color Spray's 1-round blind is already right - no hint
    expect(build(SpellEnrichers.ColorSpray, { is2014: true }).effects).toEqual([]);
    for (const is2014 of [true, false]) {
      expect(build(SpellEnrichers.RayOfSickness, { is2014 }).effects[0]).toMatchObject({
        noCreate: true,
        options: { expiry: "sourceEnd" },
      });
    }
  });

  it("Flesh to Stone 2024 gains the onSave speed-zero rider", () => {
    const [rider] = build(SpellEnrichers.FleshToStone).effects;
    expect(rider).toMatchObject({
      name: "Unable to Move",
      onSave: true,
      options: { expiry: "sourceStart" },
    });
    expect(build(SpellEnrichers.FleshToStone, { is2014: true }).effects[0].name)
      .toBe("Flesh to Stone (Automation)");
  });

  it("Sunbeam bounds the auto Blinded effect on the caster's turn start", () => {
    expect(build(SpellEnrichers.Sunbeam).effects[0]).toMatchObject({
      noCreate: true,
      options: { expiry: "sourceStart" },
    });
  });

  it("Power Word Stun 2024 adds the over-150-HP No Movement rider", () => {
    expect(build(SpellEnrichers.PowerWordStun).effects[0]).toMatchObject({
      name: "No Movement",
      options: { expiry: "sourceStart" },
    });
    expect(build(SpellEnrichers.PowerWordStun, { is2014: true }).effects).toEqual([]);
  });

  it("Shocking Grasp ships a marker effect anchored on the target's turn start", () => {
    expect(build(SpellEnrichers.ShockingGrasp).effects[0]).toMatchObject({
      name: "Shocked: No Opportunity Attacks",
      options: { expiry: "targetStart" },
      ac5eChanges: [],
      midiChanges: [],
    });
    // only the 2014 printing takes Reactions; an Opportunity Attack is no Reaction activity
    expect(build(SpellEnrichers.ShockingGrasp, { is2014: true }).effects[0]).toMatchObject({
      name: "Shocked: No Reactions",
      ac5eChanges: [{ key: "flags.automated-conditions-5e.use.fail", type: "ac5e" }],
      midiChanges: [{ key: "flags.midi-qol.noReaction" }],
    });
  });

  it.each([
    ["Arms of Hadar", SpellEnrichers.ArmsOfHadar, "Arms of Hadar: No Reactions", "targetStart"],
    ["Tasha's Mind Whip", SpellEnrichers.TashasMindWhip, "Mind Whip: No Reactions", "targetEnd"],
  ])("%s takes the target's Reactions on a failed save", (_label, enricher, name, expiry) => {
    expect(build(enricher).effects).toEqual([expect.objectContaining({
      name,
      options: expect.objectContaining({ expiry }),
      ac5eChanges: [expect.objectContaining({ key: "flags.automated-conditions-5e.use.fail", type: "ac5e" })],
      midiChanges: [expect.objectContaining({ key: "flags.midi-qol.noReaction" })],
    })]);
  });

  it("Blink ships a disabled Ethereal marker expiring at the caster's turn start", () => {
    expect(build(SpellEnrichers.Blink).effects[0]).toMatchObject({
      name: "Ethereal",
      statuses: ["Ethereal"],
      options: { expiry: "sourceStart" },
      data: { disabled: true },
    });
  });
});

describe("region-behavior spells (2026-09-02 wave)", () => {
  function macros(activity: any): any[] {
    return (activity?.data?.behaviors ?? []).filter((b: any) => b.type === "ddbMacro");
  }

  it("Doomtide: the Cast region fires the Ongoing Save duplicate on enter and turn end", () => {
    const e = build(SpellEnrichers.Doomtide);
    expect(macros(e.activity)[0].config).toMatchObject({ events: ["tokenEnter", "tokenTurnEnd"], activity: "ddbDoomTideAdSa1" });
    const [ongoing] = e.additionalActivities;
    expect(ongoing).toMatchObject({ duplicate: true, id: "ddbDoomTideAdSa1" });
    // the duplicate must not inherit the region trigger or it would recurse
    expect(ongoing.overrides.data.behaviors).toEqual([]);
    expect(e.effects[0].options.expiry).toBe("targetEnd");
  });

  it("Forbiddance: a 200 ft square whose region damages the warded types on the ruleset's turn edge", () => {
    const legacy = build(SpellEnrichers.Forbiddance, { is2014: true });
    expect(legacy.type).toBe("utility");
    expect(legacy.activity.data.target.template).toMatchObject({ type: "square", size: "200" });
    expect(macros(legacy.activity)[0].config).toMatchObject({
      events: ["tokenEnter", "tokenTurnStart"],
      types: ["celestial", "elemental", "fey", "fiend", "undead"],
      args: { activityName: "Damage" },
    });
    const modern = build(SpellEnrichers.Forbiddance);
    // the 2024 entry and turn-end damage are separate triggers, each with its own once-per-turn limit
    expect(macros(modern.activity).map((macro: any) => macro.config.events)).toEqual([["tokenEnter"], ["tokenTurnEnd"]]);
    for (const macro of macros(modern.activity)) {
      expect(macro.config).toMatchObject({ types: ["aberration", "celestial", "elemental", "fey", "fiend", "undead"] });
    }
    expect(modern.additionalActivities[0]).toMatchObject({ init: { name: "Damage", type: "damage" }, overrides: { noSpellslot: true, activationType: "special" } });
  });

  it("Alarm: a 20 ft cube whose region whispers the caster on entry", () => {
    const e = build(SpellEnrichers.Alarm);
    expect(e.type).toBe("utility");
    expect(e.activity.data.target.template).toMatchObject({ type: "cube", size: "20" });
    const [behavior] = macros(e.activity);
    expect(behavior.name).toBe("Alarm");
    expect(behavior.config).toMatchObject({ function: "notify", events: ["tokenEnter"], excludeSelf: true, activity: "" });
    expect(behavior.config.args.message).toContain("{token}");
  });

  it("Conjure Celestial (2024): the Cast cylinder carries an ally Healing Light arm and an enemy Searing Light arm", () => {
    const searing = build(SpellEnrichers.ConjureCelestial);
    searing.ddbEnricher._originalActivity = { type: "save" };
    expect(searing.activity).toMatchObject({ name: "Searing Light", targetType: "enemy", noSpellslot: true, activationType: "special" });
    const healing = build(SpellEnrichers.ConjureCelestial);
    healing.ddbEnricher._originalActivity = { type: "heal" };
    expect(healing.activity).toMatchObject({ name: "Healing Light", targetType: "ally" });

    const [cast] = searing.additionalActivities;
    expect(cast.init).toEqual({ name: "Cast", type: "utility" });
    expect(cast.build.targetOverride.template).toMatchObject({ type: "cylinder", size: "10", height: "40" });
    expect(macros(cast.overrides).map((b: any) => [b.config.events, b.config.args.activityName])).toEqual([
      [["tokenEnter", "tokenTurnEnd"], "Healing Light"],
      [["tokenEnter", "tokenTurnEnd"], "Searing Light"],
    ]);

    // 2014 stays a plain summon
    const legacy = build(SpellEnrichers.ConjureCelestial, { is2014: true });
    expect(legacy.activity).toBeNull();
    expect(legacy.additionalActivities).toBeNull();
  });
});

describe("revival penalty spells", () => {
  const PENALTY_KEYS = [
    "system.rolls.ability.check.bonus",
    "system.rolls.ability.save.bonus",
    "system.rolls.attack.mwak.bonus",
    "system.rolls.attack.msak.bonus",
    "system.rolls.attack.rwak.bonus",
    "system.rolls.attack.rsak.bonus",
  ];

  // dnd5e's initiative roll already combines rolls.ability.check, so an extra
  // attributes.init.roll.bonus change would apply the penalty twice.
  it.each([
    ["Raise Dead", SpellEnrichers.RaiseDead],
    ["Resurrection", SpellEnrichers.Resurrection],
  ])("%s penalises checks, saves and attacks once per day without a separate initiative change", (name, Enricher) => {
    const enricher = build(Enricher, { name });
    const effects = enricher.effects;
    expect(effects.map((e: any) => e.name)).toEqual([1, 2, 3, 4].map((day) => `${name} Penalty (Day ${day})`));
    effects.forEach((effect: any, index: number) => {
      expect(effect.changes.map((c: any) => c.key)).toEqual(PENALTY_KEYS);
      expect(new Set(effect.changes.map((c: any) => c.value))).toEqual(new Set([`-${4 - index}`]));
    });
  });
});

describe("seconds-canonical effect durations (dnd5e #7434)", () => {
  // rounds and turns are never requested: elapsed time is seconds, turn edges are native expiries

  it("Blindness/Deafness carries its minute as 60 seconds on both effects", () => {
    const effects = build(SpellEnrichers.BlindnessDeafness).effects;
    expect(effects.map((e: any) => e.name)).toEqual(["Blindness", "Deafness"]);
    for (const effect of effects) {
      expect(effect.options).toEqual({ durationSeconds: 60 });
    }
  });

  it("Mind Sliver keeps the DAE save trigger and bounds it by the caster's next turn end", () => {
    const effects = build(SpellEnrichers.MindSliver).effects;
    // the AC5e "once" bonus replaces the DAE trigger, so only the module-free fallback carries it
    const fallback = effects.find((e: any) => e.ac5eNever);
    expect(fallback.daeSpecialDurations).toEqual(["isSave"]);
    for (const effect of effects) {
      expect(effect.options).toEqual({ expiry: "sourceEnd" });
    }
  });

  it("Wind Sprint ends with the turn it is cast on and clears the inherited spell duration", () => {
    const [effect] = build(SpellEnrichers.WindSprint).effects;
    expect(effect.options).toEqual({ expiry: "turnEnd", durationSeconds: null });
  });
});

describe("WindWalk", () => {
  it("keeps Cloud Form for the spell's 8 hours, not the 1 minute it takes to revert", () => {
    expect(build(SpellEnrichers.WindWalk).effects[0].options.durationSeconds).toBe(28800);
  });
});

/** The 2014 spell of the same name summons elementals; only the 2024 emanation is automated here. */
describe("ConjureMinorElementals", () => {
  it("builds the emanation, extra damage and 10 minute effect for 2024", () => {
    const e = build(SpellEnrichers.ConjureMinorElementals);
    expect(e.type).toBe("utility");
    expect(e.activity.data.behaviors).toHaveLength(1);
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Extra Damage"]);
    expect(e.effects[0].options.durationSeconds).toBe(600);
    expect(e.override.data.system.target.affects.type).toBe("enemy");
  });

  it("stands down for the 2014 summoning spell", () => {
    const e = build(SpellEnrichers.ConjureMinorElementals, { is2014: true });
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    expect(e.additionalActivities).toBeNull();
    expect(e.effects).toEqual([]);
    expect(e.override).toBeNull();
  });
});

/**
 * Legacy spells the dnd5e 2014 SRD pack ships with a summon activity. `summonsFunction` reads the
 * DDBImporter global, which these unit tests do not install, so only the declarative shape is
 * pinned here; building the actors needs a live import.
 */
describe("legacy SRD summon spells", () => {
  const legacy = { is2014: true };

  it.each([
    // shared SRDCreature keys: the summons compendium ids an actor by name and ruleset, so the
    // Mastiff here must be the same document an Onyx Dog or a Rust Bag of Tricks asks for
    ["FindSteed", "Summon Steed", ["SRDCreatureWarhorse2014", "SRDCreaturePony2014", "SRDCreatureCamel2014", "SRDCreatureElk2014", "SRDCreatureMastiff2014"], ["1", "1", "1", "1", "1"]],
    ["GiantInsect", "Transform Insects", ["SRDCreatureGiantCentipede2014", "SRDCreatureGiantSpider2014", "SRDCreatureGiantWasp2014", "SRDCreatureGiantScorpion2014"], ["10", "3", "5", "1"]],
  ])("%s summons published creatures in 2014 and stands down in 2024", (name, activityName, keys, counts) => {
    const Enricher = (SpellEnrichers as Record<string, any>)[name];
    const e = build(Enricher, legacy);
    expect(e.type).toBe("summon");
    expect(e.generateSummons).toBe(true);
    expect(e.activity.name).toBe(activityName);
    expect(e.activity.profileKeys.map((k: any) => k.name)).toEqual(keys);
    expect(e.activity.profileKeys.map((k: any) => k.count)).toEqual(counts);
    expect(e.activity.summons.match.disposition).toBe(true);

    const modern = build(Enricher);
    expect(modern.type).toBeNull();
    expect(modern.activity).toBeNull();
    expect(modern.generateSummons).toBe(false);
    expect(modern.summonsFunction).toBeNull();
  });

  it("Awaken places the shrub or tree of the ruleset being imported", () => {
    for (const [options, rules] of [[legacy, "2014"], [{}, "2024"]] as const) {
      const e = build(SpellEnrichers.Awaken, options);
      expect(e.type).toBe("summon");
      expect(e.generateSummons).toBe(true);
      expect(e.activity.name).toBe("Awaken Plant");
      expect(e.activity.profileKeys).toEqual([
        { count: "1", name: `SRDCreatureAwakenedShrub${rules}` },
        { count: "1", name: `SRDCreatureAwakenedTree${rules}` },
      ]);
      expect(e.activity.summons.match.disposition).toBe(true);
    }
  });

  it("Find Steed arrives as a celestial, fey or fiend", () => {
    expect(build(SpellEnrichers.FindSteed, legacy).activity.data.creatureTypes).toEqual(["celestial", "fey", "fiend"]);
  });

  it("Planar Ally is an open challenge-rating summon", () => {
    const e = build(SpellEnrichers.PlanarAlly, legacy);
    expect(e.type).toBe("summon");
    expect(e.activity.data.summon).toEqual({ mode: "cr", prompt: true });
    expect(e.activity.data.profiles).toEqual([{ name: "Planar Ally", count: "", cr: "30", types: ["celestial", "elemental", "fiend"] }]);
    expect(build(SpellEnrichers.PlanarAlly).type).toBeNull();
  });

  it("Simulacrum halves the copy's hit points and makes it a friendly construct under both rulesets", () => {
    for (const options of [legacy, {}]) {
      const e = build(SpellEnrichers.Simulacrum, options);
      expect(e.type).toBe("summon");
      expect(e.activity.name).toBe("Create Simulacrum");
      expect(e.activity.data.profiles).toEqual([{ name: "", count: "1" }]);
      expect(e.activity.data.bonuses.hp).toBe("-ceil(@summon.attributes.hp.max / 2)");
      expect(e.activity.data.creatureTypes).toEqual(["construct"]);
      expect(e.activity.data.match.disposition).toBe(true);
    }
  });

  it("Gate summons under both rulesets and True Polymorph only in 2014", () => {
    const names = (Enricher: any, options = {}) => build(Enricher, options).additionalActivities
      .filter((a: any) => a.init?.type === "summon").map((a: any) => a.init.name);
    expect(names(SpellEnrichers.Gate, legacy)).toEqual(["Summon Creature"]);
    expect(names(SpellEnrichers.Gate)).toEqual(["Summon Creature"]);
    expect(names(SpellEnrichers.TruePolymorph, legacy)).toEqual(["Object into Creature"]);
    expect(names(SpellEnrichers.TruePolymorph)).toEqual([]);
    const creature = build(SpellEnrichers.TruePolymorph, legacy).additionalActivities.find((a: any) => a.init?.type === "summon");
    expect(creature.overrides.data.profiles[0].cr).toBe("9");
    expect(creature.overrides.data.summon.mode).toBe("cr");
  });

  it("Animate Objects scales the 2014 object budget by size", () => {
    const e = build(SpellEnrichers.AnimateObjects, legacy);
    expect(e.type).toBe("summon");
    expect(e.generateSummons).toBe(true);
    expect(e.activity.profileKeys).toEqual([
      { count: "(10 + (@item.level - 5) * 2)", name: "AnimateObjectTiny2014" },
      { count: "(10 + (@item.level - 5) * 2)", name: "AnimateObjectSmall2014" },
      { count: "floor((10 + (@item.level - 5) * 2) / 2)", name: "AnimateObjectMedium2014" },
      { count: "floor((10 + (@item.level - 5) * 2) / 4)", name: "AnimateObjectLarge2014" },
      { count: "floor((10 + (@item.level - 5) * 2) / 8)", name: "AnimateObjectHuge2014" },
    ]);
    expect(e.activity.summons.match.attacks).toBe(false);
    const modern = build(SpellEnrichers.AnimateObjects);
    expect(modern.generateSummons).toBe(false);
    expect(modern.activity.profileKeys[0].name).toBe("companion-animatedobjecttiny-2024");
    expect(modern.activity.summons.match.attacks).toBe(true);
  });

  it("Spiritual Weapon is a summon under both rulesets", () => {
    for (const options of [legacy, {}]) {
      const e = build(SpellEnrichers.SpiritualWeapon, options);
      expect(e.type).toBe("summon");
      expect(e.generateSummons).toBe(true);
      expect(e.activity.profileKeys.map((k: any) => k.name)).toEqual(["SpiritualWeaponShortSword", "ArcaneSwordAstralBlue"]);
    }
  });
});

describe("object spells placed as summons", () => {
  it.each([
    ["FloatingDisk", "Create Disk", "SRDObjectFloatingDisk"],
    ["SecretChest", "Recall Chest", "SRDObjectSecretChest"],
  ])("%s places a bare token under both rulesets", (name, activityName, key) => {
    for (const options of [{}, { is2014: true }]) {
      const e = build((SpellEnrichers as Record<string, any>)[name], options);
      expect(e.type).toBe("summon");
      expect(e.generateSummons).toBe(true);
      expect(e.activity).toMatchObject({ name: activityName, profileKeys: [{ count: 1, name: key }] });
    }
  });

  it("Scrying has one save per knowledge and connection pair, then a slot-free sensor summon", () => {
    const e = build(SpellEnrichers.Scrying);
    expect(e.type).toBeNull();
    // the save modifier folds into the DC: a save bonus of +5 is the DC lowered by 5
    expect(e.activity).toMatchObject({
      name: "Secondhand",
      data: { save: { ability: ["wis"], dc: { calculation: "", formula: "@attributes.spell.dc - 5" } } },
    });
    expect(e.additionalActivities).toHaveLength(12);
    const modes = e.additionalActivities.slice(0, 11);
    expect(modes.every((mode: IDDBAdditionalActivity) => mode.duplicate)).toBe(true);
    expect(modes.map((mode: any) => [mode.overrides?.name, mode.overrides?.data?.save?.dc?.formula])).toEqual([
      ["Secondhand and Picture", "@attributes.spell.dc - 3"],
      ["Secondhand and Garment", "@attributes.spell.dc - 1"],
      ["Secondhand and Body Part", "@attributes.spell.dc + 5"],
      // no connection leaves a firsthand target at the normal DC
      ["Firsthand", "@attributes.spell.dc"],
      ["Firsthand and Picture", "@attributes.spell.dc + 2"],
      ["Firsthand and Garment", "@attributes.spell.dc + 4"],
      ["Firsthand and Body Part", "@attributes.spell.dc + 10"],
      ["Extensive", "@attributes.spell.dc + 5"],
      ["Extensive and Picture", "@attributes.spell.dc + 7"],
      ["Extensive and Garment", "@attributes.spell.dc + 9"],
      ["Extensive and Body Part", "@attributes.spell.dc + 15"],
    ]);
    // the 2014 table names the closest knowledge Familiar
    expect(build(SpellEnrichers.Scrying, { is2014: true }).additionalActivities[8].overrides.name).toBe("Familiar and Picture");
    expect(e.additionalActivities[11]).toMatchObject({
      init: { name: "Create Sensor", type: "summon" },
      build: { generateSummon: true, noSpellslot: true },
      overrides: { profileKeys: [{ count: 1, name: "Clairvoyance" }] },
    });
  });
});

describe("Dragon's Breath", () => {
  it("is a self-enchantment that reveals Breathe while the spell lasts", () => {
    const e = build(SpellEnrichers.DragonsBreath);
    expect(e.type).toBe("enchant");
    expect(e.activity).toMatchObject({ name: "Cast", targetSelf: true, data: { enchant: { self: true } } });
    const [breathe] = e.additionalActivities;
    expect(breathe.init).toEqual({ name: "Breathe", type: "save" });
    // the rider copy is not a rider, so it must not inherit the spell's concentration
    expect(breathe.build.durationOverride).toEqual({ units: "inst", concentration: false });
    const profiles = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant");
    for (const profile of profiles) {
      expect(profile.data.flags.ddbimporter.activityRiders).toEqual([breathe.overrides.id]);
      expect(profile.changes).toEqual(expect.arrayContaining([
        expect.objectContaining({ key: `system.activities.${e.activity.id}.name`, value: "End Dragon's Breath" }),
        expect.objectContaining({ key: `system.activities.${e.activity.id}.consumption.spellSlot`, value: "false" }),
        expect.objectContaining({ key: `system.activities.${e.activity.id}.duration.concentration`, value: "false" }),
      ]));
    }
    const ids = [e.activity.id, breathe.overrides.id, ...e.effects.map((f: IDDBEffectHint) => f.data?._id)];
    expect(ids.every((id: string) => id.length === 16)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has one profile per slot level that fixes the spell at the cast level", () => {
    const e = build(SpellEnrichers.DragonsBreath);
    const profiles = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant");
    expect(profiles.map((f: IDDBEffectHint) => f.data?.flags?.ddbimporter?.effectIdLevel)).toEqual([
      { min: 2, max: 2 }, { min: 3, max: 3 }, { min: 4, max: 4 }, { min: 5, max: 5 },
      { min: 6, max: 6 }, { min: 7, max: 7 }, { min: 8, max: 8 }, { min: 9, max: null },
    ]);
    // the scroll flag fixes every activity at that level, so Breathe asks for no "Cast at" level
    expect(profiles.map((f: IDDBEffectHint) => castLevel(f))).toEqual([2, 3, 4, 5, 6, 7, 8, 9].map((value) => ({ value, base: 2 })));
    expect(profiles.map((f: IDDBEffectHint) => f.name)).toEqual(["3d6", "4d6", "5d6", "6d6", "7d6", "8d6", "9d6", "10d6"].map((d) => `Dragon's Breath (${d})`));
    // and Breathe scales from its base dice natively
    expect(e.additionalActivities[0].overrides.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6, scaling: { mode: "whole", number: 1 } });
  });
});

/** The numeric spell scroll level a profile fixes the spell at. */
function castLevel(profile: IDDBEffectHint): { value: unknown; base: unknown } {
  const change = (key: string) => profile.changes!.find((c) => c.key === `flags.dnd5e.spellLevel.${key}`)?.value;
  return { value: change("value"), base: change("base") };
}

// spells cast as a self-enchantment whose follow-up activities only appear while the spell lasts
describe("self-enchanting spells", () => {
  const SPELLS: [string, string][] = [
    ["DragonsBreath", "End Dragon's Breath"],
    ["TashasOtherworldlyGuise", "End Otherworldly Guise"],
    ["FountOfMoonlight", "End Fount of Moonlight"],
    ["InvestitureOfIce", "End Investiture of Ice"],
    ["AlustrielsMooncloak", "End Mooncloak"],
    ["FlameBlade", "Dismiss Flame Blade"],
    ["HolyStarOfMystra", "End Holy Star of Mystra"],
    ["HungeringBlade", "End Hungering Blade"],
    ["ClawsOfDarkness", "Dismiss Claws"],
  ];

  describe.each([true, false])("is2014 %s", (is2014) => {
    it.each(SPELLS)("%s rides its follow-ups on a free, renamed end use", (key, endName) => {
      const e = build((SpellEnrichers as Record<string, any>)[key], { is2014 });
      expect(e.type).toBe("enchant");
      expect(e.activity.data.enchant).toEqual({ self: true });
      const castId = e.activity.id;
      expect(castId).toHaveLength(16);

      const activityIds = new Set(e.additionalActivities.map((a: any) => a.overrides?.id).filter(Boolean));
      const effectIds = new Set(e.effects.filter((f: IDDBEffectHint) => f.type !== "enchant").map((f: IDDBEffectHint) => f.data?._id));
      const profiles = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant" && f.activityMatch === e.activity.name);
      expect(profiles.length).toBeGreaterThan(0);
      for (const profile of profiles) {
        expect(profile.data._id).toHaveLength(16);
        const { activityRiders, effectRiders } = profile.data.flags.ddbimporter;
        expect(activityRiders.length).toBeGreaterThan(0);
        // every rider names an activity or a transferring effect the enricher builds
        for (const id of activityRiders) expect(activityIds.has(id)).toBe(true);
        for (const id of effectRiders) {
          expect(effectIds.has(id)).toBe(true);
          expect(e.effects.find((f: IDDBEffectHint) => f.data?._id === id).options.transfer).toBe(true);
        }
        const changes = Object.fromEntries(profile.changes.map((c: any) => [c.key, c.value]));
        expect(changes).toMatchObject({
          [`system.activities.${castId}.name`]: endName,
          [`system.activities.${castId}.consumption.spellSlot`]: "false",
          [`system.activities.${castId}.duration.override`]: "true",
          [`system.activities.${castId}.duration.concentration`]: "false",
        });
      }
      const ids = [...profiles.map((f: IDDBEffectHint) => f.data?._id), ...effectIds, ...activityIds, castId];
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  it("the casts that place an area keep their template and clear it while active", () => {
    for (const key of ["InvestitureOfIce", "AlustrielsMooncloak"]) {
      const e = build((SpellEnrichers as Record<string, any>)[key]);
      expect(e.activity.noTemplate).toBeUndefined();
      expect(e.activity.data.behaviors.length).toBeGreaterThan(0);
      const [profile] = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant");
      expect(profile.changes).toContainEqual(expect.objectContaining({ key: `system.activities.${e.activity.id}.target.template.type`, value: "" }));
    }
  });

  it("Flame Blade's profiles fix the cast level and the attack scales by printing", () => {
    for (const is2014 of [true, false]) {
      const e = build(SpellEnrichers.FlameBlade, { is2014 });
      const profiles = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant");
      expect(profiles.map((f: IDDBEffectHint) => castLevel(f))).toEqual([2, 3, 4, 5, 6, 7, 8, 9].map((value) => ({ value, base: 2 })));
      expect(e.additionalActivities[0].overrides.data.damage.parts[0]).toMatchObject({
        number: 3, denomination: 6, bonus: is2014 ? "" : "@mod", scaling: { mode: is2014 ? "half" : "whole", number: 1 },
      });
      // without the override the attack shows the spell's Self range
      expect(e.additionalActivities[0].overrides.data.range).toEqual({ override: true, value: 5, units: "ft" });
    }
    const names = (is2014: boolean) => build(SpellEnrichers.FlameBlade, { is2014 }).effects
      .filter((f: IDDBEffectHint) => f.type === "enchant").map((f: IDDBEffectHint) => f.name);
    expect(names(true)).toEqual(["3d6", "3d6", "4d6", "4d6", "5d6", "5d6", "6d6", "6d6"].map((d) => `Flame Blade (${d})`));
    expect(names(false)).toEqual(["3d6", "4d6", "5d6", "6d6", "7d6", "8d6", "9d6", "10d6"].map((d) => `Flame Blade (${d})`));
  });

  it("Holy Star of Mystra has one profile, carrying the mote", () => {
    const e = build(SpellEnrichers.HolyStarOfMystra);
    const profiles = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant");
    expect(profiles.map((f: IDDBEffectHint) => f.name)).toEqual(["Holy Star of Mystra"]);
    const mote = e.effects.find((f: IDDBEffectHint) => f.name === "Mote of Light");
    expect(profiles[0].data.flags.ddbimporter.effectRiders).toContain(mote.data._id);
  });
});

describe("Alter Self and Disguise Self", () => {
  const FORM_BLOCK = { mode: "form", formless: true, customize: false, preset: "" };

  const alterSelfProfiles = (e: any) => e.effects.filter((f: IDDBEffectHint) => f.type === "enchant" && f.activityMatch === "Alter Self");
  const naturalWeaponsEnchantment = (e: any) => e.effects.find((f: IDDBEffectHint) => f.type === "enchant" && f.activityMatch === "Natural Weapons");

  it("Alter Self is a self-enchantment whose three options are exclusive profiles", () => {
    const e = build(SpellEnrichers.AlterSelf);
    expect(e.type).toBe("enchant");
    expect(e.activity).toMatchObject({ name: "Alter Self", data: { enchant: { self: true } } });
    expect(e.activity.id).toHaveLength(16);
    // concentration is read from the spell's own duration
    expect(e.activity.data.duration).toBeUndefined();

    const profiles = alterSelfProfiles(e);
    expect(profiles.map((f: IDDBEffectHint) => f.name)).toEqual(["Aquatic Adaptation", "Change Appearance", "Natural Weapons"]);
    for (const profile of profiles) {
      expect(profile.data._id).toHaveLength(16);
      // while an option is applied the cast is the free Magic action that swaps option
      expect(profile.changes).toEqual([
        expect.objectContaining({ key: `system.activities.${e.activity.id}.name`, value: "Change Option" }),
        expect.objectContaining({ key: `system.activities.${e.activity.id}.consumption.spellSlot`, value: "false" }),
      ]);
    }
    // the three profiles and the Unarmed Strike enchantment all need their own id
    const enchantmentIds = e.effects.filter((f: IDDBEffectHint) => f.type === "enchant").map((f: IDDBEffectHint) => f.data?._id);
    expect(new Set(enchantmentIds).size).toBe(4);
  });

  it("Alter Self carries the caster's effects and the Natural Weapons enchant activity as riders", () => {
    const e = build(SpellEnrichers.AlterSelf);
    const riders = e.effects.filter((f: IDDBEffectHint) => f.type !== "enchant");
    expect(riders.map((f: IDDBEffectHint) => f.name)).toEqual(["Alter Self: Aquatic Adaptation", "Alter Self: Change Appearance"]);
    for (const rider of riders) {
      expect(rider.options).toEqual({ transfer: true, durationSeconds: 3600 });
    }
    expect(riders[0].changes).toEqual([
      expect.objectContaining({ key: "system.attributes.movement.speeds.swim", value: "@attributes.movement.speeds.walk" }),
    ]);

    const [aquatic, appearance, weapons] = alterSelfProfiles(e).map((f: IDDBEffectHint) => f.data?.flags?.ddbimporter);
    expect(aquatic).toEqual({ effectRiders: [riders[0].data._id], activityRiders: [] });
    expect(appearance).toEqual({ effectRiders: [riders[1].data._id], activityRiders: [] });

    expect(e.additionalActivities).toHaveLength(1);
    const enchant = e.additionalActivities[0];
    expect(enchant.init).toEqual({ name: "Natural Weapons", type: "enchant" });
    expect(weapons).toEqual({ effectRiders: [], activityRiders: [enchant.overrides.id] });
    expect(enchant.build).toMatchObject({
      noSpellslot: true,
      generateConsumption: false,
      data: { restrictions: { type: "weapon", categories: ["natural"], allowMagical: true } },
    });
    // an activity flagged noeffect is never linked to its enchantment
    expect(enchant.build.noeffect).toBeUndefined();
    // dnd5e's copy of a rider activity is not a rider to it: without its own duration the copy
    // inherits the spell's concentration and using it ends the spell
    expect(enchant.build.generateDuration).toBe(true);
    expect(enchant.build.durationOverride).toEqual({ units: "inst", concentration: false });
  });

  it("Alter Self's Natural Weapons enchantment reshapes the Unarmed Strike by ruleset", () => {
    const modern = naturalWeaponsEnchantment(build(SpellEnrichers.AlterSelf));
    expect(modern.name).toBe("Alter Self: Natural Weapons");
    expect(modern.options).toEqual({ durationSeconds: 3600 });
    expect(modern.data._id).toHaveLength(16);
    expect(modern.changes.map((c: IActiveEffectChangeData) => [c.key, c.value])).toEqual([
      ["name", "{} [Natural Weapons]"],
      ["system.damage.base.number", "1"],
      ["system.damage.base.denomination", "6"],
      // the strike's damage is a custom formula, which would otherwise win over the die
      ["system.damage.base.custom.enabled", "false"],
      ["system.damage.base.types", "piercing"],
      ["system.damage.base.types", "slashing"],
      ["system.damage.base.types", "bludgeoning"],
      // dnd5e 6 resolves "spellcasting" only on the attack activity, not through the legacy system.ability key
      ["activities[attack].attack.ability", "spellcasting"],
    ]);
    expect(modern.magicalBonus).toBeUndefined();

    const legacy = naturalWeaponsEnchantment(build(SpellEnrichers.AlterSelf, { is2014: true }));
    expect(legacy.magicalBonus).toEqual({ makeMagical: true, bonus: "1" });
    expect(legacy.changes.map((c: IActiveEffectChangeData) => c.key)).not.toContain("activities[attack].attack.ability");
  });

  it("Disguise Self is a single form that carries the spell's hour and no token art", () => {
    const e = build(SpellEnrichers.DisguiseSelf);
    expect(e.type).toBe("transform");
    expect(e.activity.name).toBe("Disguise");
    expect(e.activity.data).toMatchObject({ profiles: [], settings: null, transform: FORM_BLOCK });
    expect(e.activity.data.duration).toBeUndefined();
    expect(e.effects).toEqual([{
      activityMatch: "Disguise",
      options: { transfer: false, durationSeconds: 3600 },
      statuses: ["Disguised"],
    }]);
  });
});

/**
 * A spell activity without its own duration inherits the spell's, concentration included, so a
 * follow-up used by hand on a later turn would start a new concentration and end the spell's.
 * Spell activity builds ignore `durationOverride` unless `generateDuration` is set.
 */
describe("follow-up activities on concentration spells do not require concentration", () => {
  const INST_NO_CONCENTRATION = { units: "inst", concentration: false };

  it.each([
    ["CallLightning", "Lightning Strike"],
    ["WallOfFire", "Damage"],
    ["Haste", "Apply Lethargy"],
    ["SpiritualWeapon", "Attack"],
    ["WitchBolt", "Ongoing Damage"],
    ["InvestitureOfIce", "Freezing Cone"],
    ["Heroism", "Start of Turn Temp HP"],
  ])("%s builds %s with its own concentration-free duration", (name, activityName) => {
    const e = build((SpellEnrichers as any)[name]);
    const activity = e.additionalActivities.find((a: any) => a.init?.name === activityName);
    expect(activity.build.generateDuration).toBe(true);
    expect(activity.build.durationOverride).toMatchObject(INST_NO_CONCENTRATION);
  });

  it.each([
    ["Moonbeam", "Ongoing Save"],
    ["Cloudkill", "Ongoing Save"],
    ["BlackTentacles", "Ongoing Save"],
    ["Earthquake", "Damage from Collapsed Structure"],
  ])("%s duplicates %s with a concentration-free duration", (name, activityName) => {
    const e = build((SpellEnrichers as any)[name]);
    const activity = e.additionalActivities.find((a: any) => a.duplicate && a.overrides?.name === activityName);
    expect(activity.overrides.data.duration).toMatchObject({ override: true, ...INST_NO_CONCENTRATION });
  });

  /** A concentration spell lasting one minute, as the parser records it on the document. */
  const SPELL = { data: { system: { duration: { value: "1", units: "minute", concentration: true } } } };
  const SPELL_WITHOUT_CONCENTRATION = { override: true, value: "1", units: "minute", concentration: false };

  it.each([
    ["Eyebite", "Concentration Action"],
    ["AnimalShapes", "Follow Up Animal Shape"],
    ["Shapechange", "Change Form"],
  ])("%s duplicates %s with the spell's duration, so what it applies lasts as long as the spell", (name, activityName) => {
    const e = build((SpellEnrichers as any)[name], SPELL);
    const activity = e.additionalActivities.find((a: any) => a.duplicate && a.overrides?.name === activityName);
    expect(activity.overrides.data.duration).toEqual(SPELL_WITHOUT_CONCENTRATION);
  });

  it("Shadow Puppets' incapacitating save starts no concentration and its effect ends at the caster's next turn", () => {
    const e = build(SpellEnrichers.ShadowPuppets, SPELL);
    const save = e.additionalActivities.find((a: any) => a.init?.name === "Save vs Incapacitation");
    expect(save.build.durationOverride).toEqual({ units: "inst", concentration: false });
    const effect = e.effects.find((hint: IDDBEffectHint) => hint.activityMatch === "Save vs Incapacitation");
    expect(effect.options.expiry).toBe("sourceStart");
  });

  it.each([
    ["ChainsOfBeleth", "Ongoing Save"],
    ["LivingShadows", "Ongoing Save"],
    ["FestivalKing", "Ongoing Save"],
    ["TashasOtherworldlyGuise", "Otherworldly Weapon"],
    ["DispelEvilAndGood", "Ward Self"],
    ["HolyAura", "Save vs Blinded"],
    ["Scrying", "Create Sensor"],
    ["Polymorph", "Transform"],
    ["TruePolymorph", "Transform"],
    ["Web", "Ongoing Save"],
  ])("%s builds %s on the spell's duration without concentration", (name, activityName) => {
    const e = build((SpellEnrichers as any)[name], { is2014: true });
    const activity = e.additionalActivities.find((a: any) => a.init?.name === activityName);
    expect(activity.build).toMatchObject({ noSpellslot: true, noConcentration: true });
    expect(activity.build.generateDuration).toBeUndefined();
  });

  it("the damage-only follow-ups keep an instantaneous duration", () => {
    const crushing = build(SpellEnrichers.ChainsOfBeleth).additionalActivities.find((a: any) => a.init?.name === "Crushing Chains");
    expect(crushing.build).toMatchObject({ generateDuration: true, durationOverride: INST_NO_CONCENTRATION });
  });

  it("Dispel Evil and Good links its Warded effect to Ward Self", () => {
    const ward = build(SpellEnrichers.DispelEvilAndGood).additionalActivities.find((a: any) => a.init?.name === "Ward Self");
    expect(ward.build.noeffect).toBeUndefined();
  });

  it("Heat Metal's heat lasts until the start of the caster's next turn", () => {
    const [hot] = build(SpellEnrichers.HeatMetal).effects;
    expect(hot.options.expiry).toBe("sourceStart");
  });

  it("Investiture of Ice's slow lasts until the start of the caster's next turn", () => {
    const slowed = build(SpellEnrichers.InvestitureOfIce).effects.find((e: any) => e.name === "Investiture of Ice: Slowed");
    expect(slowed.options.expiry).toBe("sourceStart");
    expect(slowed.data).toBeUndefined();
  });
});

describe("movement changes use the dnd5e 6 paths", () => {
  const movementKeys = (enricher: any) => enricher.effects
    .flatMap((effect: any) => effect.changes ?? [])
    .map((change: any) => change.key)
    .filter((key: string) => key.includes("movement"));

  it.each(["WindWalk", "GaseousForm", "Dream", "MagicJar"])("%s writes no pre-6.0 speed key", (name) => {
    const keys = movementKeys(build((SpellEnrichers as any)[name]));
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      expect(key).toMatch(/^system\.attributes\.movement\.(speeds\.\w+|multiplier|bonus|hover)$/);
    }
  });

  it.each([[true], [false]])("Power Word Pain caps only the speeds a creature has (2014: %s)", (is2014) => {
    const [pain] = build(SpellEnrichers.PowerWordPain, { is2014 }).effects;
    const speedChanges = pain.changes.filter((change: any) => change.key.startsWith("system.attributes.movement.speeds."));
    for (const mode of ["walk", "burrow", "climb", "fly", "swim"]) {
      const [zero, cap] = speedChanges.filter((change: any) => change.key === `system.attributes.movement.speeds.${mode}`);
      // the add of 0 runs first, so a blank speed is not set to the cap by the downgrade
      expect(zero).toMatchObject({ type: "add", value: "0" });
      expect(cap).toMatchObject({ type: "downgrade", value: "10" });
      expect(zero.priority).toBeLessThan(cap.priority);
      // above the usual speed grants, so a speed another effect grants is capped too
      expect(zero.priority).toBeGreaterThan(20);
    }
  });

  it("Dream's Speed of 0 stops every movement mode", () => {
    const [trance] = build(SpellEnrichers.Dream).effects;
    expect(trance.changes).toContainEqual(expect.objectContaining({
      key: "system.attributes.movement.multiplier",
      value: "0",
    }));
  });
});

describe("point-centred areas are fixed templates, not emanations", () => {
  it("Maelstrom is a 30-foot, 5-foot-deep cylinder", () => {
    expect(build(SpellEnrichers.Maelstrom).activity.data.target.template).toMatchObject({ type: "cylinder", size: "30", height: "5" });
  });

  it("Cordon of Arrows plants a sphere in 2014 and a stationary area on the caster in 2024", () => {
    expect(build(SpellEnrichers.CordonOfArrows, { is2014: true }).activity.data.target.template).toMatchObject({ type: "sphere", size: "30" });
    const modern = build(SpellEnrichers.CordonOfArrows).activity.data.target.template;
    expect(modern).toMatchObject({ type: "radius", size: "30", stationary: true });
  });

  it("Cordon of Arrows deals 1d6 in 2014 and 2d4 in 2024", () => {
    const part = (is2014: boolean) => build(SpellEnrichers.CordonOfArrows, { is2014 }).additionalActivities[0].build.damageParts[0];
    expect(part(true)).toMatchObject({ number: 1, denomination: 6 });
    expect(part(false)).toMatchObject({ number: 2, denomination: 4 });
  });

  it("Dust Devil covers the cube and 5 feet around it", () => {
    expect(build(SpellEnrichers.DustDevil).activity.data.target.template).toMatchObject({ type: "cube", size: "15" });
  });
});

describe("BestowCurse", () => {
  const e = () => build(SpellEnrichers.BestowCurse);

  it("rolls the Resilience die when the caster later deals damage, not when the curse lands", () => {
    const resilience = e().additionalActivities.find((a: any) => a.overrides?.name === "Curse Resilience");
    expect(resilience.overrides.damageParts).toBeUndefined();
    const damage = e().additionalActivities.find((a: any) => a.init?.name === "Curse Damage");
    expect(damage.build).toMatchObject({ noSpellslot: true, noConcentration: true, generateDamage: true });
    expect(damage.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, types: ["necrotic"] });
    expect(damage.build.activationOverride.type).toBe("special");
  });

  it("limits the attack curse to attacks against the caster and adds the Resilience die through AC5e", () => {
    const effects = e().effects;
    const attacks = effects.find((effect: any) => effect.name === "Cursed Attacks");
    expect(attacks.midiChanges).toBeUndefined();
    expect(attacks.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.attack.disadvantage",
      value: "effectOriginTokenId === opponentId",
    });
    const resilience = effects.find((effect: any) => effect.name === "Cursed Resilience");
    expect(resilience.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.damage.bonus");
    expect(resilience.ac5eChanges[0].value).toContain("1d8[necrotic]");
  });

  it("curses one ability's checks and saves with disadvantage", () => {
    const strength = e().effects.find((effect: any) => effect.name === "Cursed Strength");
    expect(strength.changes.map((change: any) => change.key)).toEqual([
      "system.abilities.str.check.roll.mode",
      "system.abilities.str.save.roll.mode",
    ]);
  });

  it("words the action curse by ruleset", () => {
    const actions = (is2014: boolean) => build(SpellEnrichers.BestowCurse, { is2014 }).effects.find((effect: any) => effect.name === "Cursed Actions");
    expect(actions(true).options.description).toContain("waste its action");
    expect(actions(false).options.description).toContain("Dodge");
  });
});

describe("MarrowTransplant", () => {
  const Enricher = SpellEnrichers.MarrowTransplant;
  const upcast = { mode: "whole", number: 1, formula: "" };

  it("scales the attack damage by 1d6 per slot level, which DDB leaves off the damage modifier", () => {
    const attack = build(Enricher);
    attack.ddbEnricher._originalActivity = { type: "attack" };
    expect(attack.activity.data.damage.parts).toEqual([
      expect.objectContaining({ number: 4, denomination: 6, types: ["necrotic"], scaling: upcast }),
    ]);
  });

  it("scales the healing the same way, independent of DDB's modifier order", () => {
    const heal = build(Enricher);
    heal.ddbEnricher._originalActivity = { type: "heal" };
    expect(heal.activity.data.damage).toBeUndefined();
    expect(heal.activity.data.healing).toMatchObject({ number: 4, denomination: 6, types: ["healing"], scaling: upcast });
  });
});

describe("region enter timing", () => {
  const macroOf = (e: any) => e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");

  it.each([
    ["Cloudkill", "Cast", "Ongoing Save", "save"],
    ["Moonbeam", "Cast", "Ongoing Save", "save"],
    ["BladeBarrier", "Place Wall", "Ongoing Save", "save"],
    ["CloudOfDaggers", "Cast", "Ongoing Damage", "damage"],
    ["BlackTentacles", "Cast", "Ongoing Save", "save"],
    ["SleetStorm", "Cast", "Ongoing Save", "save"],
    ["Web", "Cast", "Ongoing Save", "save"],
  ])("2014 %s casts as a utility %j that rolls nothing and fires %j only on movement", (name, castName, activityName, type) => {
    const e = build((SpellEnrichers as any)[name], { is2014: true });
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: castName, removeDamageParts: true, noeffect: true });
    const macro = macroOf(e);
    expect(macro.config.events).toEqual(["tokenEnter", "tokenTurnStart"]);
    expect(macro.config.activity).toBe("");
    expect(macro.config.args).toEqual({ activityName });
    expect(macro.config.enterOn).toBe("movement");
    const roll = e.additionalActivities.find((a: any) => a.init?.name === activityName);
    expect(roll.init.type).toBe(type);
    expect(roll.build).toMatchObject({ generateConsumption: false, noSpellslot: true });
    expect(roll.build.activationOverride.condition).toMatch(/for the first time on a turn or starts its turn there/);
  });

  it.each([
    ["Cloudkill", "ddbCloKilZoneSa1"],
    ["Moonbeam", "ddbMoonbeamZone1"],
    ["BladeBarrier", "ddbBlaBarZoneSa1"],
    ["CloudOfDaggers", "ddbCloDagZoneDa1"],
    ["BlackTentacles", "ddbBlaTenZoneSa1"],
  ])("2024 %s keeps DDB's cast roll and leaves enterOn to placement", (name, id) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.type).toBeNull();
    const macro = macroOf(e);
    expect(macro.config.activity).toBe(id);
    // "auto": the placing save or damage resolves it to "movementOrArea" when the region is placed
    expect(macro.config.enterOn).toBeUndefined();
    expect(e.additionalActivities.find((a: any) => a.id === id).duplicate).toBe(true);
  });

  it.each([
    ["SleetStorm"],
    ["Web"],
  ])("2024 %s places its area without a roll and counts only movement", (name) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.type).toBe("utility");
    expect(macroOf(e).config).toMatchObject({ args: { activityName: "Ongoing Save" }, enterOn: "movement" });
  });

  it("Web's Restrained follows the region's Ongoing Save", () => {
    const e = build(SpellEnrichers.Web);
    expect(e.effects).toEqual([expect.objectContaining({ name: "Restrained", activityMatch: "Ongoing Save" })]);
    const roll = e.additionalActivities.find((a: any) => a.init?.name === "Ongoing Save");
    expect(roll.build.generateDamage).toBe(false);
  });

  it("Blade Barrier's 2014 wall keeps its template and the ring copy", () => {
    const e = build(SpellEnrichers.BladeBarrier, { is2014: true });
    expect(e.activity.data.target.template).toMatchObject({ type: "wall", size: "100", width: "5", height: "20" });
    expect(e.additionalActivities.map((a: any) => a.id ?? a.init?.name)).toEqual(["ddbBlaBarRingPl1", "Ongoing Save"]);
  });

  it.each([
    [true, "movement"],
    [false, "any"],
  ])("Spirit Guardians (2014 %s) counts %s enters", (is2014, enterOn) => {
    // 2024 "whenever the Emanation enters a creature's space" includes it appearing around them
    expect(macroOf(build(SpellEnrichers.SpiritGuardians, { is2014 })).config.enterOn).toBe(enterOn);
  });

  it.each([
    ["ZoneOfTruth"],
    ["Forbiddance"],
  ])("%s counts only movement into the area", (name) => {
    for (const is2014 of [true, false]) {
      expect(macroOf(build((SpellEnrichers as any)[name], { is2014 })).config.enterOn).toBe("movement");
    }
  });

  it("Cordon of Arrows spares the caster and counts only movement", () => {
    for (const is2014 of [true, false]) {
      const macro = macroOf(build(SpellEnrichers.CordonOfArrows, { is2014 }));
      expect(macro.config.excludeSelf).toBe(true);
      expect(macro.config.enterOn).toBe("movement");
    }
  });
});

describe("rolling casts that place an ongoing area", () => {
  it.each([
    "AcidRain", "Bearstormer", "BlackTentacles", "CloudOfDaggers", "Cloudkill", "CreateBonfire", "Dawn",
    "DustOfSuleiman", "Grease", "GustOfWind", "IncendiaryCloud", "InsectPlague", "JallarzisStormOfRadiance",
    "MistOfMourning", "Moonbeam", "Whirlwind", "YolandesRegalPresence",
  ])("%s names its cast Cast, apart from the Ongoing copy the region fires", (name) => {
    const e = build((SpellEnrichers as any)[name]);
    expect(e.type).toBeNull();
    expect(e.activity.name).toBe("Cast");
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    const ongoing = e.additionalActivities.find((a: any) => a.id === macro.config.activity);
    expect(ongoing.overrides.name).toMatch(/^Ongoing/);
  });
});

describe("region enter rules by wording", () => {
  const enterMacros = (e: any) => [
    ...(e.activity?.data?.behaviors ?? []),
    ...(e.additionalActivities ?? []).flatMap((a: any) => a.overrides?.data?.behaviors ?? []),
  ].filter((b: any) => b.type === "ddbMacro" && b.config.events.includes("tokenEnter"));

  it.each([
    "Alarm", "ArcanomagneticStorm", "AuraOfDesecration", "AuraOfImpurity", "Biohazard", "BlindingRadiance",
    "ConjureTheDeepHaze", "CrookedWard", "CrownOfRadiance", "DarkStar", "FestivalKing", "ForestGuard",
    "GlobeOfTwilight", "GrimShadows", "HealingSpirit", "InvestitureOfFlame", "Lifesink", "LivingShadows",
    "RavenousVoid", "SickeningRadiance", "SpiderSong", "Stench", "UmbralStorm", "WallOfGloom", "Whiteout",
  ])("%s counts only a creature moving in (\"enters\" / \"moves within\" wording)", (name) => {
    for (const is2014 of [true, false]) {
      const macros = enterMacros(build((SpellEnrichers as any)[name], { is2014 }));
      expect(macros.length).toBeGreaterThan(0);
      for (const macro of macros) expect(macro.config.enterOn).toBe("movement");
    }
  });

  it.each(["ConjurePlants", "ValhallasCohort"])("%s also counts the area moving onto a creature", (name) => {
    for (const macro of enterMacros(build((SpellEnrichers as any)[name]))) expect(macro.config.enterOn).toBe("movementOrArea");
  });

  it.each(["CacophonicShield", "ConjureCelestial", "ConjureWoodlandBeings", "Dirge", "FieldOfReaping", "LightningRing", "ShadowDrain", "Tremor"])(
    "%s counts every enter, the area appearing around a creature included", (name) => {
      const macros = enterMacros(build((SpellEnrichers as any)[name]));
      expect(macros.length).toBeGreaterThan(0);
      for (const macro of macros) expect(macro.config.enterOn).toBe("any");
    });

  it("Incendiary Cloud counts the cloud moving onto a creature only in 2024", () => {
    expect(enterMacros(build(SpellEnrichers.IncendiaryCloud, { is2014: true }))[0].config.enterOn).toBe("movement");
    // "auto" resolves to movementOrArea from the rolling cast
    expect(enterMacros(build(SpellEnrichers.IncendiaryCloud))[0].config.enterOn).toBeUndefined();
  });

  it.each(["YolandesRegalPresence", "ConjureWoodlandBeings"])("%s spares the caster standing in their own emanation", (name) => {
    expect(enterMacros(build((SpellEnrichers as any)[name]))[0].config.excludeSelf).toBe(true);
  });

  it("Festival King puts its aura on the king's token as an emanation that skips the king", () => {
    const e = build(SpellEnrichers.FestivalKing);
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "20" });
    expect(enterMacros(e)[0].config).toMatchObject({ enterOn: "movement", excludeSelf: true });
  });

  it("Transmute Rock places the mud from its own option, whose creation reaches creatures already on it", () => {
    const e = build(SpellEnrichers.TransmuteRock);
    expect(e.activity).toEqual({ name: "Mud to Rock" });
    const mud = e.additionalActivities.find((a: any) => a.init?.name === "Rock to Mud");
    expect(mud.init.type).toBe("utility");
    expect(mud.build).toMatchObject({ generateConsumption: true, generateTarget: true, noeffect: true });
    const [terrain, enter, end] = mud.overrides.data.behaviors;
    expect(terrain).toMatchObject({ type: "difficultTerrain", config: { types: ["mud"] } });
    expect(enter.config).toMatchObject({ events: ["tokenEnter"], enterOn: "any", activity: "ddbTraRocZoneSa1" });
    expect(end.config).toMatchObject({ events: ["tokenTurnEnd"], activity: "ddbTraRocZoneSa1" });
  });

  it("Ravenous Void deals its sphere damage without a save and keeps DDB's save for the pull", () => {
    const e = build(SpellEnrichers.RavenousVoid);
    const [damage, pull] = e.additionalActivities;
    expect(damage.init).toEqual({ name: "Ongoing Damage", type: "damage" });
    expect(damage.build.generateSave).toBe(false);
    expect(pull.init).toEqual({ name: "Pull Save", type: "save" });
    expect(pull.build.generateDamage).toBe(false);
  });
});

describe("PowerWordHeal", () => {
  it("is a heal activity carrying the full restoration", () => {
    const e = build(SpellEnrichers.PowerWordHeal);
    expect(e.type).toBe("heal");
    expect(e.activity.data.healing).toMatchObject({ bonus: "10000", types: ["healing"] });
  });
});

describe("Basic Rules spell pass (2026-11-22)", () => {
  const changeValue = (effect: any, key: string): string | undefined =>
    effect.changes.find((change: any) => change.key === key)?.value;

  it("Produce Flame lights 10/20 feet and throws 30 feet in 2014, 20/40 and 60 feet in 2024", () => {
    const legacy = build(SpellEnrichers.ProduceFlame, { is2014: true });
    expect(changeValue(legacy.effects[0], "token.light.bright")).toBe("10");
    expect(changeValue(legacy.effects[0], "token.light.dim")).toBe("20");
    expect(legacy.override.data["system.range"]).toEqual({ value: "30", units: "ft" });

    const modern = build(SpellEnrichers.ProduceFlame);
    expect(changeValue(modern.effects[0], "token.light.bright")).toBe("20");
    expect(changeValue(modern.effects[0], "token.light.dim")).toBe("40");
    expect(modern.override.data["system.range"]).toEqual({ value: "60", units: "ft" });
  });

  it("Conjure Fey teleports its 2024 spirit as a Bonus Action and frightens nothing itself", () => {
    const modern = build(SpellEnrichers.ConjureFey);
    expect(modern.additionalActivities).toHaveLength(1);
    expect(modern.additionalActivities[0].overrides.activationType).toBe("bonus");
    // the spirit's own attack carries Frightened; on the summon it would land on the spirit
    expect(modern.clearAutoEffects).toBe(true);

    const legacy = build(SpellEnrichers.ConjureFey, { is2014: true });
    expect(legacy.additionalActivities).toEqual([]);
    expect(legacy.clearAutoEffects).toBe(false);
  });

  it("Conjure Woodland Beings gives the 2024 caster a slot-free Bonus Action Disengage", () => {
    const disengage = build(SpellEnrichers.ConjureWoodlandBeings).additionalActivities
      .find((activity: any) => activity.init.name === "Disengage");
    expect(disengage.init.type).toBe("utility");
    expect(disengage.build).toMatchObject({
      noSpellslot: true,
      activationOverride: { type: "bonus" },
      durationOverride: { units: "inst", concentration: false },
    });
    expect(build(SpellEnrichers.ConjureWoodlandBeings, { is2014: true }).additionalActivities).toBeNull();
  });

  it("Entangle escapes with a Strength check in 2014 and Strength (Athletics) in 2024", () => {
    const [legacy] = build(SpellEnrichers.Entangle, { is2014: true }).additionalActivities;
    expect(legacy.init).toEqual({ name: "Escape Check", type: "check" });
    expect(legacy.build.checkOverride).toMatchObject({ ability: "str", associated: [], dc: { calculation: "spellcasting" } });
    expect(legacy.overrides).toMatchObject({ noeffect: true, activationType: "action" });

    const [modern] = build(SpellEnrichers.Entangle).additionalActivities;
    expect(modern.build.checkOverride).toMatchObject({ ability: "", associated: ["ath"] });
  });

  it("Hunter's Mark damage does not grow with the slot", () => {
    for (const is2014 of [true, false]) {
      const [damage] = build(SpellEnrichers.HuntersMark, { is2014 }).additionalActivities[0].build.damageParts;
      expect(damage.scaling.mode).toBe("none");
    }
  });

  it("Wall of Thorns' traversal save scales its slashing damage with the slot", () => {
    const traversal = build(SpellEnrichers.WallOfThorns).additionalActivities
      .find((activity: any) => activity.init.name === "Save to Travel Through Wall");
    expect(traversal.build.damageParts).toEqual([
      expect.objectContaining({ number: 7, denomination: 8, types: ["slashing"], scaling: expect.objectContaining({ mode: "whole", number: 1 }) }),
    ]);
  });

  it("Shillelagh makes the weapon magical only in 2014 and names the effect without a trailing space", () => {
    const legacy = build(SpellEnrichers.Shillelagh, { is2014: true, name: "Shillelagh (Legacy)", data: { name: "Shillelagh (Legacy)" } });
    expect(legacy.effects[0].name).toBe("Shillelagh");
    expect(changeValue(legacy.effects[0], "name")).toBe("{} [Shillelagh]");
    expect(changeValue(legacy.effects[0], "system.properties")).toBe("mgc");

    const modern = build(SpellEnrichers.Shillelagh, { name: "Shillelagh", data: { name: "Shillelagh" } });
    expect(modern.effects).toHaveLength(4);
    for (const effect of modern.effects) {
      expect(changeValue(effect, "system.properties")).toBeUndefined();
    }
  });

  it("Branding Smite brands the target with light and no invisibility unless midi drives it", () => {
    const [brand] = build(SpellEnrichers.BrandingSmite, { is2014: true }).effects;
    expect(brand.name).toBe("Smite Brand");
    expect(changeValue(brand, "token.light.dim")).toBe("5");
    expect(changeValue(brand, "system.traits.ci.value")).toBe("invisible");

    const midi = build(SpellEnrichers.BrandingSmite, { is2014: true, ddbParser: { useMidiAutomations: true } });
    expect(midi.effects.map((effect: any) => effect.name)).not.toContain("Smite Brand");
  });

  it("Antilife Shell's barrier is an emanation that moves with the caster", () => {
    for (const is2014 of [true, false]) {
      expect(build(SpellEnrichers.AntilifeShell, { is2014 }).override.data.system.target.template.type).toBe("radius");
    }
  });

  it("Reincarnate rolls on the d100 race table in 2014 and the d10 species table in 2024", () => {
    expect(build(SpellEnrichers.Reincarnate, { is2014: true }).activity.data.roll).toMatchObject({ formula: "1d100", visible: true });
    expect(build(SpellEnrichers.Reincarnate).activity.data.roll).toMatchObject({ formula: "1d10", visible: true });
  });

  it("Arc Blade offers its one attack as melee or ranged", () => {
    const arcBlade = build(SpellEnrichers.ArcBlade);
    expect(arcBlade.activity.name).toBe("Melee Attack");
    const [ranged] = arcBlade.additionalActivities;
    expect(ranged.init).toEqual({ name: "Ranged Attack", type: "attack" });
    expect(ranged.build).toMatchObject({ generateAttack: true, generateDamage: true, attackData: { type: "ranged" } });
  });

  it("Magic Stone imbues pebbles as a self-enchant whose rider attack has three uses", () => {
    const magicStone = build(SpellEnrichers.MagicStone);
    expect(magicStone.type).toBe("enchant");
    expect(magicStone.activity).toMatchObject({ name: "Imbue Pebbles", id: "ddbMagicStoneImb", data: { enchant: { self: true } } });

    const [profile] = magicStone.effects;
    expect(profile).toMatchObject({ type: "enchant", activityMatch: "Imbue Pebbles", options: { durationSeconds: 60 } });
    expect(profile.data.flags.ddbimporter.activityRiders).toEqual(["ddbMagicStoneAtk"]);
    expect(profile.changes.find((change: any) => change.key === "system.activities.ddbMagicStoneImb.name").value)
      .toBe("End Magic Stone");

    const [attack] = magicStone.additionalActivities;
    expect(attack.init).toEqual({ name: "Hurl Magic Stone", type: "attack" });
    expect(attack.overrides.id).toBe("ddbMagicStoneAtk");
    expect(attack.overrides.data.range).toEqual({ override: true, value: 60, units: "ft" });
    expect(attack.build).toMatchObject({
      attackData: { type: "ranged" },
      usesOverride: { max: "3", spent: 0, recovery: [] },
      consumeActivity: true,
    });
    expect(attack.build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, bonus: "@mod", types: ["bludgeoning"] });
  });
});

describe("PHB 2014 spell pass (2026-11-23)", () => {
  const changeValue = (effect: any, key: string): string | undefined =>
    effect.changes?.find((change: any) => change.key === key)?.value;

  it("Aura of Purity keeps the 2014 aura's creatures from becoming diseased", () => {
    const [legacy] = build(SpellEnrichers.AuraOfPurity, { is2014: true }).effects;
    expect(changeValue(legacy, "system.traits.ci.value")).toBe("diseased");
    const [modern] = build(SpellEnrichers.AuraOfPurity).effects;
    expect(modern.changes).toEqual([]);
  });

  it("Conjure Barrage and Conjure Volley deal a weapon damage type in 2014 and keep DDB's Force in 2024", () => {
    for (const [enricher, number] of [[SpellEnrichers.ConjureBarrage, 3], [SpellEnrichers.ConjureVolley, 8]] as const) {
      const [part] = build(enricher, { is2014: true }).activity.data.damage.parts;
      expect(part).toMatchObject({ number, denomination: 8, types: ["bludgeoning", "piercing", "slashing"], scaling: { mode: "none" } });
      expect(build(enricher).activity).toBeNull();
    }
  });

  it("Cordon of Arrows' strike neither scales with the slot nor deals damage on a success", () => {
    for (const is2014 of [true, false]) {
      const [save] = build(SpellEnrichers.CordonOfArrows, { is2014 }).additionalActivities;
      expect(save.build.damageParts[0].scaling.mode).toBe("none");
      expect(save.overrides.data.damage.onSave).toBe("none");
    }
  });

  it("Elemental Weapon gives +1 up to 4th-level slots and the bonus only to attack rolls", () => {
    const effects = build(SpellEnrichers.ElementalWeapon).effects;
    const acid1 = effects.find((effect: any) => effect.name === "Elemental Weapon: Acid +1");
    expect(acid1.data.flags.ddbimporter.effectIdLevel).toEqual({ min: null, max: 4 });
    expect(acid1.magicalBonus).toMatchObject({ makeMagical: true, bonus: null });
    expect(changeValue(acid1, "system.attack.bonus")).toBe("1");
    const fire3 = effects.find((effect: any) => effect.name === "Elemental Weapon: Fire +3");
    expect(changeValue(fire3, "system.attack.bonus")).toBe("3");
  });

  it("Ensnaring Strike frees the target with a Strength check in 2014 and Strength (Athletics) in 2024", () => {
    const escape = (is2014: boolean) => build(SpellEnrichers.EnsnaringStrike, { is2014 }).additionalActivities
      .find((activity: any) => activity.init.name === "Escape Check");
    expect(escape(true).build.checkOverride).toMatchObject({ ability: "str", associated: [], dc: { calculation: "spellcasting" } });
    expect(escape(false).build.checkOverride).toMatchObject({ ability: "", associated: ["ath"] });
    expect(escape(false).overrides).toMatchObject({ noeffect: true, activationType: "action" });
  });

  it("Grasping Vine leaves the grapple to the vine's attack rather than the summon", () => {
    expect(build(SpellEnrichers.GraspingVine).clearAutoEffects).toBe(true);
  });

  it("Grasping Vine summons a vine of its own printing", () => {
    expect(build(SpellEnrichers.GraspingVine, { is2014: true }).activity.profileKeys).toEqual([{ count: 1, name: "GraspingVine2014" }]);
    expect(build(SpellEnrichers.GraspingVine).activity.profileKeys).toEqual([{ count: 1, name: "GraspingVine" }]);
  });

  it("the 2014 vine lashes with a Dexterity save; the 2024 vine attacks and grapples", () => {
    const legacy = build(VineAttack, { is2014: true });
    expect(legacy.type).toBe("save");
    expect(legacy.activity).toMatchObject({ name: "Lash", activationType: "bonus", data: { save: { ability: ["dex"] }, damage: { parts: [] } } });
    expect(legacy.additionalActivities).toEqual([]);
    expect(legacy.effects).toEqual([]);

    const modern = build(VineAttack);
    expect(modern.type).toBe("attack");
    expect(modern.activity.data.attack.type).toEqual({ value: "melee", classification: "spell" });
    expect(modern.additionalActivities[0].init.name).toBe("Escape Check");
  });

  it("the Spirit of Death's Reaping Scythe attacks with advantage, scoped to its own rolls", () => {
    const scythe = build(ReapingScythe, { name: "Reaping Scythe" });
    expect(scythe.effects).toHaveLength(1);
    expect(scythe.effects[0].options.transfer).toBe(true);
    expect(scythe.effects[0].changes).toEqual([
      expect.objectContaining({ key: "attack", type: "dnd5e.advantage", value: "1" }),
    ]);
    expect(JSON.stringify(scythe.effects[0].changes[0].conditions)).toContain("item.identifier");
  });

  it("Searing Smite 2014 burns only on a failed save at a fixed 1d6; 2024 burns first and scales", () => {
    const ongoing = (is2014: boolean) => build(SpellEnrichers.SearingSmite, { is2014 }).additionalActivities[0];
    expect(ongoing(true).overrides.data.damage.onSave).toBe("none");
    expect(ongoing(true).build.damageParts[0].scaling.mode).toBe("none");
    expect(ongoing(false).overrides.data.damage.onSave).toBe("full");
    expect(ongoing(false).build.damageParts[0].scaling.mode).toBe("whole");
  });
});

describe("Elemental Evil spell pass (2026-11-23)", () => {
  it("Beast Bond targets one creature and, with AC5e, grants advantage near the caster", () => {
    const enricher = build(SpellEnrichers.BeastBond);
    expect(enricher.activity.data.target).toEqual({ override: true, affects: { count: "1", type: "creature" } });
    const [effect] = enricher.effects;
    expect(effect.name).toBe("Beast Bond");
    expect(effect.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.attack.advantage",
      value: "checkDistance(opponentId, effectOriginTokenId) <= 5",
    });
  });

  it("Bones of the Earth adds pillars per slot, takes nothing on a success and escapes by Strength or Dexterity", () => {
    const enricher = build(SpellEnrichers.BonesOfTheEarth);
    expect(enricher.activity.data.damage.onSave).toBe("none");
    expect(enricher.override.data["system.target.template"].count).toBe("2 * @item.level - 6");
    const checks = enricher.additionalActivities.map((activity: any) => [activity.init.name, activity.build.checkOverride.ability]);
    expect(checks).toEqual([["Escape Check (Strength)", "str"], ["Escape Check (Dexterity)", "dex"]]);
    for (const activity of enricher.additionalActivities) {
      expect(activity.build).toMatchObject({ noSpellslot: true, checkOverride: { dc: { calculation: "spellcasting" } } });
      expect(activity.overrides).toMatchObject({ noeffect: true, activationType: "action" });
    }
  });

  it("Maelstrom's turn-start save is all or nothing and does not scale", () => {
    const [ongoing] = build(SpellEnrichers.Maelstrom).additionalActivities;
    expect(ongoing.overrides.data.damage.onSave).toBe("none");
    expect(ongoing.build.damageParts[0].scaling.mode).toBe("none");
  });

  it("Primordial Ward resists five elements, then a reaction offers one immunity until the end of the next turn", () => {
    const enricher = build(SpellEnrichers.PrimordialWard);
    const [ward, ...immunities] = enricher.effects;
    expect(ward.changes.map((change: any) => change.value)).toEqual(["acid", "cold", "fire", "lightning", "thunder"]);
    expect(ward.name).toBe("Primordial Ward: Resistance");
    expect(ward.options.durationSeconds).toBe(60);
    expect(immunities.map((effect: any) => effect.changes[0])).toEqual(
      ["acid", "cold", "fire", "lightning", "thunder"].map((value) => expect.objectContaining({ key: "system.traits.di.value", value })),
    );
    expect(immunities.every((effect: any) => effect.activityMatch === "Elemental Immunity" && effect.options.expiry === "targetEnd")).toBe(true);
    const [reaction] = enricher.additionalActivities;
    expect(reaction.build.noSpellslot).toBe(true);
    // keeps the spell's concentration so the immunity is tied to it
    expect(reaction.build.durationOverride).toBeUndefined();
    expect(reaction.overrides).toMatchObject({ activationType: "reaction", midiDamageReaction: true, targetType: "self" });
  });
});

describe("SCAG spell pass (2026-11-23)", () => {
  const cantripTier = (part: any) => ({ number: part.number, mode: part.scaling.mode, formula: part.scaling.formula });

  it("Booming Blade adds thunder on the hit, sheathes the target, and is one creature within 5 feet", () => {
    const enricher = build(SpellEnrichers.BoomingBlade);
    const [extra, movement] = enricher.additionalActivities;
    expect(extra.build.activationOverride.condition).toBe("The weapon attack hits");
    expect(extra.overrides.data.visibility).toEqual({ level: { min: 5, max: null } });
    expect(cantripTier(extra.build.damageParts[0])).toEqual({ number: null, mode: "whole", formula: "1d8" });
    expect(movement.build.activationOverride.condition).toBe("The target willingly moves 5 feet or more");
    expect(enricher.effects[0].name).toBe("Booming Blade: Sheathed in Booming Energy");
    expect(enricher.override.data["system.range"]).toEqual({ value: "5", units: "ft" });
    expect(enricher.override.data["system.target"].affects).toEqual({ count: "1", type: "creature" });
  });

  it("Green-Flame Blade's extra fire on the hit starts, and shows, at 5th level", () => {
    const main = build(SpellEnrichers.GreenFlameBlade).additionalActivities.find((activity: any) => activity.init.name === "Main Weapon Damage");
    const [part] = main.build.damageParts;
    expect(part.custom?.enabled ?? false).toBe(false);
    expect(main.overrides.data.visibility).toEqual({ level: { min: 5, max: null } });
    expect(cantripTier(part)).toEqual({ number: null, mode: "whole", formula: "1d8" });
  });

  it("Lightning Lure targets one creature with no area", () => {
    expect(build(SpellEnrichers.LightningLure).override.data["system.target"]).toEqual({
      affects: { count: "1", type: "creature" },
      template: { size: "", type: "" },
    });
  });

  it("Sword Burst sweeps a 5-foot radius around the caster", () => {
    const data = build(SpellEnrichers.SwordBurst).override.data;
    expect(data["system.range"]).toEqual({ value: null, units: "self" });
    expect(data["system.target"].template).toEqual({ type: "radius", size: "5", units: "ft" });
    expect(data.flags["midi-qol"].AoETargetTypeIncludeSelf).toBe(false);
  });
});

describe("XGtE spell pass (2026-11-23)", () => {
  const changeKeys = (effect: any) => effect.changes.map((change: any) => `${change.key}=${change.value}`);

  it("Chaos Bolt offers the eight d8 types and upcasts by the 1d6 alone", () => {
    const [part] = build(SpellEnrichers.ChaosBolt).activity.data.damage.parts;
    expect(part).toMatchObject({ number: 2, denomination: 8, bonus: "1d6", scaling: { mode: "whole", number: 0, formula: "1d6" } });
    expect(part.custom.enabled).toBe(false);
    expect(part.types).toEqual(["acid", "cold", "fire", "force", "lightning", "poison", "psychic", "thunder"]);
  });

  it("Druid Grove summons up to four awakened trees", () => {
    const enricher = build(SpellEnrichers.DruidGrove, { is2014: true });
    expect(enricher.type).toBe("summon");
    expect(enricher.activity.profileKeys).toEqual([{ count: "4", name: expect.stringContaining("Awakened") }]);
  });

  it("Find Greater Steed offers the six named steeds as a celestial, fey or fiend", () => {
    const activity = build(SpellEnrichers.FindGreaterSteed, { is2014: true }).activity;
    expect(activity.profileKeys).toHaveLength(6);
    expect(activity.data.creatureTypes).toEqual(["celestial", "fey", "fiend"]);
  });

  it("Guardian of Nature gives each form its own activity and effect", () => {
    const enricher = build(SpellEnrichers.GuardianOfNature);
    const [beast, tree] = enricher.effects;
    expect(beast.activityMatch).toBe("Primal Beast");
    expect(changeKeys(beast)).toEqual(expect.arrayContaining([
      "system.attributes.movement.speeds.walk=10",
      "system.attributes.senses.ranges.darkvision=120",
      "system.rolls.damage.mwak.bonus=1d6[force]",
    ]));
    expect(tree.activityMatch).toBe("Great Tree");
    expect(changeKeys(tree)).toHaveLength(3);
    const [great] = enricher.additionalActivities;
    expect(great.init.type).toBe("heal");
    expect(great.build.healingPart).toMatchObject({ bonus: "10", types: ["temphp"] });
  });

  it("Healing Spirit's region skips constructs and undead", () => {
    const [behavior] = build(SpellEnrichers.HealingSpirit).activity.data.behaviors;
    expect(behavior.config.excludeTypes).toEqual(["construct", "undead"]);
  });

  it("Wrath of Nature splits the grove into its timed rolls", () => {
    const enricher = build(SpellEnrichers.WrathOfNature);
    const byName = Object.fromEntries(enricher.additionalActivities.map((activity: any) => [activity.init.name, activity]));
    expect(Object.keys(byName)).toEqual(["Trees", "Roots and Vines", "Escape Check", "Rock", "Rock: Prone"]);
    expect(byName.Trees.build.partialDamageParts).toEqual([0]);
    expect(byName.Trees.overrides.data.damage.onSave).toBe("none");
    expect(byName["Roots and Vines"].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(byName.Rock.build.partialDamageParts).toEqual([1]);
    expect(byName.Rock.overrides.data.attack.type).toEqual({ value: "ranged", classification: "spell" });
    expect(enricher.effects.map((effect: any) => [effect.activityMatch, effect.statuses[0]])).toEqual([
      ["Roots and Vines", "Restrained"],
      ["Rock: Prone", "Prone"],
    ]);
  });

  it("Zephyr Strike casts a lasting effect and strikes once for 1d8 force and 30 feet", () => {
    const enricher = build(SpellEnrichers.ZephyrStrike);
    expect(enricher.activity.name).toBe("Cast");
    const [strike, speedActivity] = enricher.additionalActivities;
    expect(strike.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, types: ["force"] });
    expect(strike.overrides.noeffect).toBe(true);
    // the speed lands on the caster, not on the struck target
    expect(speedActivity.init.name).toBe("Zephyr Speed");
    expect(speedActivity.overrides.targetType).toBe("self");
    const speed = enricher.effects.find((effect: any) => effect.name === "Zephyr Strike: Speed");
    expect(speed).toMatchObject({ activityMatch: "Zephyr Speed", midiNever: true, options: { expiry: "turnEnd", durationSeconds: null } });
  });
});

describe("PHB 2024 spell pass (2026-11-24)", () => {
  const changeKeys = (effect: any) => effect.changes.map((change: any) => `${change.key}=${change.value}`);

  it("Arcane Vigor spends and rolls two Hit Point Dice, one more per slot level the dialog picks", () => {
    const heals = build(SpellEnrichers.ArcaneVigor).additionalActivities;
    expect(heals.map((heal: any) => heal.build.consumptionOverride.targets[0].target)).toEqual(["d4", "d6", "d8", "d10", "d12"]);
    for (const heal of heals) {
      const { consumptionOverride, healingPart } = heal.build;
      // dnd5e scales a leveled spell's activities from the slot picked, spent or not
      expect(consumptionOverride.spellSlot).toBe(false);
      expect(consumptionOverride.targets[0]).toMatchObject({ type: "hitDice", value: 2, scaling: { mode: "amount", formula: "1" } });
      expect(healingPart).toMatchObject({ number: 2, bonus: "@mod", scaling: { mode: "whole", number: 1 } });
    }
  });

  it("Fount of Moonlight's reaction answers any damage, and blinds until the end of the caster's next turn", () => {
    const enricher = build(SpellEnrichers.FountOfMoonlight);
    const reaction = enricher.additionalActivities[0];
    expect(reaction.overrides.activationCondition).not.toMatch(/melee/i);
    const blinded = enricher.effects.find((effect: any) => effect.name === "Blinded by Moonlight");
    expect(blinded.options).toEqual({ expiry: "sourceEnd" });
  });

  it("Shining Smite's target can't benefit from Invisible and grants Advantage to attackers", () => {
    const [effect] = build(SpellEnrichers.ShiningSmite).effects;
    expect(changeKeys(effect)).toContain("system.traits.ci.value=invisible");
    expect(changeKeys({ changes: effect.ac5eChanges })).toEqual(["flags.automated-conditions-5e.grants.attack.advantage=1"]);
    expect(changeKeys({ changes: effect.midiChanges })).toEqual(["flags.midi-qol.grants.advantage.attack.all=1"]);
  });

  it("Starry Wisp's mote stops the target benefiting from Invisible", () => {
    const [effect] = build(SpellEnrichers.StarryWisp).effects;
    expect(changeKeys(effect)).toContain("system.traits.ci.value=invisible");
    expect(effect.options.expiry).toBe("sourceEnd");
  });

  it("Tasha's Bubbling Cauldron holds at least one potion", () => {
    expect(build(SpellEnrichers.TashasBubblingCauldron).override.uses.max).toBe("max(1, @attributes.spell.mod)");
  });
});

describe("Forge of the Artificer spell pass (2026-11-24)", () => {
  it("the Homunculus Servant's Channel Magic reaction reaches 120 feet from its creator", () => {
    const { activity } = build(ChannelMagic, { name: "Channel Magic" });
    expect(activity).not.toHaveProperty("activationCondition");
    expect(activity.data.range).toEqual({ value: 120, units: "ft", override: true });
  });
});

describe("Heroes of Faerûn spell pass (2026-11-24)", () => {
  const changeKeys = (changes: any[] = []) => changes.map((change: any) => `${change.key}=${change.value}`);

  it("Holy Star of Mystra has one profile carrying the bolt and the mote, and the bolt does not upcast", () => {
    const enricher = build(SpellEnrichers.HolyStarOfMystra);
    expect(enricher.effects.map((effect: any) => effect.name)).toEqual(["Mote of Light", "Holy Star of Mystra"]);
    const profile = enricher.effects[1];
    expect(profile.data.flags.ddbimporter.activityRiders).toEqual([SpellEnrichers.HolyStarOfMystra.ATTACK_ID]);
    expect(profile.data.flags.ddbimporter.effectRiders).toEqual([SpellEnrichers.HolyStarOfMystra.MOTE_ID]);
    const [part] = enricher.additionalActivities[0].overrides.data.damage.parts;
    expect(part).toMatchObject({ types: ["radiant", "force"], scaling: { mode: "none" } });
  });

  it("Elminster's Effulgent Spheres holds one sphere per slot level, by a profile for each level", () => {
    const profiles = build(SpellEnrichers.ElminstersEffulgentSpheres).effects.filter((effect: any) => effect.type === "enchant");
    expect(profiles.map((profile: any) => profile.changes.find((c: any) => c.key === "system.uses.max").value)).toEqual(["6", "7", "8", "9"]);
    for (const profile of profiles) expect(profile.options).toEqual({ durationSeconds: 3600, expiry: null });
    expect(profiles.map((profile: any) => profile.data.flags.ddbimporter.effectIdLevel)).toEqual([
      { min: 6, max: 6 }, { min: 7, max: 7 }, { min: 8, max: 8 }, { min: 9, max: null },
    ]);
  });

  it("Elminster's Effulgent Spheres blasts with one ranged spell attack of the chosen type", () => {
    const blast = build(SpellEnrichers.ElminstersEffulgentSpheres).additionalActivities.find((a: any) => a.init.name === "Energy Blast");
    expect(blast.overrides.data.attack.type).toEqual({ value: "ranged", classification: "spell" });
    expect(blast.overrides.data.damage.parts).toHaveLength(1);
    expect(blast.overrides.data.damage.parts[0]).toMatchObject({ number: 3, denomination: 6, scaling: { mode: "none" } });
    expect(blast.overrides.data.damage.parts[0].types).toHaveLength(5);
  });

  it("Alustriel's Mooncloak's Respite heals one creature within 20 feet without upcasting, and Liberation is the caster's", () => {
    const [liberation, respite] = build(SpellEnrichers.AlustrielsMooncloak).additionalActivities;
    expect(liberation.overrides).toMatchObject({ targetSelf: true, activationType: "reaction" });
    expect(liberation.overrides.activationCondition).toMatch(/\S/);
    expect(respite.build.healingPart.scaling.mode).toBe("none");
    expect(respite.build.rangeOverride).toEqual({ value: 20, units: "ft" });
    expect(respite.overrides.data.target.affects.count).toBe("1");
  });

  it("Backlash's save is part of the cast's reaction", () => {
    const { activity } = build(SpellEnrichers.Backlash);
    expect(activity).toMatchObject({ activationType: "special", overrideActivation: true, targetType: "creature" });
  });

  it("Cacophonic Shield gives Disadvantage to ranged attacks against the caster, not the caster's own", () => {
    const shielded = build(SpellEnrichers.CacophonicShield).effects.find((effect: any) => effect.name === "Shielded");
    expect(changeKeys(shielded.changes)).toEqual(["system.traits.dr.value=thunder"]);
    expect(changeKeys(shielded.ac5eChanges)).toEqual(["flags.automated-conditions-5e.grants.attack.disadvantage=rwak || rsak"]);
    expect(changeKeys(shielded.midiChanges)).toEqual([
      "flags.midi-qol.grants.disadvantage.attack.rwak=1",
      "flags.midi-qol.grants.disadvantage.attack.rsak=1",
    ]);
  });

  it("Death Armor gives the touched creature Advantage on Death Saving Throws and retaliates once per turn", () => {
    const enricher = build(SpellEnrichers.DeathArmor);
    expect(enricher.type).toBe("damage");
    expect(enricher.activity).toMatchObject({ name: "Retaliate", activationType: "special", data: { range: { value: 5, units: "ft" } } });
    const armor = enricher.effects.find((effect: any) => effect.name === "Death Armor");
    expect(armor.activityMatch).toBe("Cast");
    expect(changeKeys(armor.changes)).toEqual(["system.attributes.death.roll.mode=1"]);
  });

  it("Elminster's Elusion wards saves against magic through AC5e and midi", () => {
    const [effect] = build(SpellEnrichers.ElminstersElusion).effects;
    expect(effect.options.durationSeconds).toBe(600);
    expect(changeKeys(effect.ac5eChanges)).toEqual(["flags.automated-conditions-5e.save.advantage=isSpell || isMagical"]);
    // semi super saver: no damage on a success, a failure unchanged
    expect(changeKeys(effect.midiChanges)).toEqual(["flags.midi-qol.magicResistance.all=1", "flags.midi-qol.semiSuperSaver.all=1"]);
  });

  it("Circle of Power, like Elusion, leaves a failed save's damage alone under midi", () => {
    const [effect] = build(SpellEnrichers.CircleOfPower).effects;
    expect(changeKeys(effect.midiChanges)).toContain("flags.midi-qol.semiSuperSaver.all=1");
    expect(changeKeys(effect.midiChanges).some((key: string) => key.startsWith("flags.midi-qol.superSaver"))).toBe(false);
  });

  it("Simbul's Synostodweomer marks the touched creature and builds no modifier-only heal", () => {
    const enricher = build(SpellEnrichers.SimbulsSynostodweomer);
    expect(enricher.type).toBe("utility");
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.effects[0]).toMatchObject({ activityMatch: "Cast", options: { durationSeconds: 3600 } });
  });

  it("Songal's Elemental Suffusion offers one resistance with the flight, and its pulse is not an action", () => {
    const enricher = build(SpellEnrichers.SongalsElementalSuffusion);
    expect(enricher.activity).toMatchObject({ activationType: "special", overrideActivation: true });
    const suffusions = enricher.effects.filter((effect: any) => effect.activityMatch === "Cast");
    expect(suffusions.map((effect: any) => changeKeys(effect.changes)[0])).toEqual([
      "system.traits.dr.value=acid", "system.traits.dr.value=cold", "system.traits.dr.value=fire",
      "system.traits.dr.value=lightning", "system.traits.dr.value=thunder",
    ]);
    for (const effect of suffusions) expect(changeKeys(effect.changes)).toContain("system.attributes.movement.speeds.fly=30");
    expect(enricher.effects.find((effect: any) => effect.name === "Prone").options).toEqual({ durationSeconds: null });
  });

  it("Syluné's Viper names its attack Venomous Bite and keeps the activity id", () => {
    const enricher = build(SpellEnrichers.SylunsViper);
    const [bite] = enricher.additionalActivities;
    expect(bite.init.name).toBe("Venomous Bite");
    expect(bite.overrides.id).toBe("addSpecSnakAtta1");
    expect(enricher.effects.find((effect: any) => effect.name === "Viper Poison").activityMatch).toBe("Venomous Bite");
  });
});

describe("Exploring Eberron spell pass (2026-11-24)", () => {
  it("Concussive Burst adds 2d4 per slot level and deafens until the end of the caster's next turn", () => {
    const enricher = build(SpellEnrichers.ConcussiveBurst);
    expect(enricher.type).toBe("save");
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 2, denomination: 4, types: ["force"], scaling: { mode: "whole", number: 2, formula: "" } });
    expect(enricher.effects[0]).toMatchObject({ statuses: ["Deafened"], options: { expiry: "sourceEnd" } });
  });

  it("Magecraft offers a 1d6 tool bonus for each artisan's tool and the herbalism kit, once each", () => {
    const effects = build(SpellEnrichers.Magecraft).effects;
    const keys = effects.map((effect: any) => effect.changes[0].key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain("system.tools.smith.roll.bonus");
    expect(keys).toContain("system.tools.herb.roll.bonus");
    expect(keys).not.toContain("system.tools.thief.roll.bonus");
    for (const effect of effects) expect(effect).toMatchObject({ activityMatch: "Cast", options: { durationSeconds: 60 }, changes: [{ value: "1d6" }] });
  });
});

describe("D&D Beyond Drops spell pass (2026-11-24)", () => {
  const changeKeys = (changes: any[] = []) => changes.map((change: any) => `${change.key}=${change.value}`);

  it("Astral Flood rolls one part of the chosen type, with an effect for each type", () => {
    const enricher = build(SpellEnrichers.AstralFlood);
    expect(enricher.activity.data.damage.parts).toHaveLength(1);
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 4, denomination: 10, types: ["cold", "radiant"] });
    const [cold, radiant] = enricher.effects;
    expect(changeKeys(cold.changes)).toContain("system.rolls.attack.mode=-1");
    expect(changeKeys(cold.changes)).toContain("system.abilities.str.check.roll.mode=-1");
    expect(changeKeys(cold.changes)).toContain("system.abilities.cha.save.roll.mode=-1");
    expect(cold.changes).toHaveLength(15);
    expect(changeKeys(cold.changes)).toContain("system.attributes.concentration.roll.mode=-1");
    expect(changeKeys(cold.changes)).toContain("system.attributes.death.roll.mode=-1");
    expect(cold.daeSpecialDurations).toEqual(["1Attack", "isCheck", "isSkill", "isSave", "isInitiative"]);
    expect(changeKeys(cold.ac5eChanges)).toEqual([
      "flags.automated-conditions-5e.attack.disadvantage=once; 1",
      "flags.automated-conditions-5e.check.disadvantage=once; 1",
      "flags.automated-conditions-5e.save.disadvantage=once; 1",
    ]);
    expect(enricher.activity.data.midiProperties).toEqual({ chooseEffects: true });
    // the actor-wide modes are ignored by dnd5e 6.1 on actors that store no rolls.ability data
    expect(changeKeys(cold.changes).some((key: string) => key.startsWith("system.rolls.ability."))).toBe(false);
    expect(radiant).toMatchObject({ statuses: ["Blinded"], options: { expiry: "sourceEnd" } });
  });

  it("Buzzing Bee hinders Perception, Stealth and Concentration and stops Invisible", () => {
    const [effect] = build(SpellEnrichers.BuzzingBee).effects;
    expect(changeKeys(effect.changes)).toEqual([
      "system.skills.prc.roll.mode=-1", "system.skills.ste.roll.mode=-1",
      "system.attributes.concentration.roll.mode=-1", "system.traits.ci.value=invisible",
    ]);
  });

  it("Insidious Rhythm hinders Intelligence checks and Concentration", () => {
    const [effect] = build(SpellEnrichers.InsidiousRhythm).effects;
    expect(changeKeys(effect.changes)).toEqual(["system.abilities.int.check.roll.mode=-1", "system.attributes.concentration.roll.mode=-1"]);
  });

  it("Leomund's Lamentable Belaborment charms and holds a creature in place", () => {
    const [effect] = build(SpellEnrichers.LeomundsLamentableBelaborment).effects;
    expect(effect.statuses).toEqual(["Charmed"]);
    expect(changeKeys(effect.changes)).toEqual(["system.attributes.movement.multiplier=0"]);
  });

  it("Searing Orb's orb hits one creature and blinds through its save only, until the end of each creature's next turn", () => {
    const enricher = build(SpellEnrichers.SearingOrb);
    expect(enricher.additionalActivities[0].init).toEqual({ name: "Save", type: "save" });
    expect(enricher.effects[0]).toMatchObject({ activityMatch: "Save", statuses: ["Blinded"], options: { expiry: "targetEnd" } });
    expect(enricher.activity).toMatchObject({ targetType: "creature", noTemplate: true, data: { target: { affects: { count: "1" } } } });
  });

  it("Tortoise Shell gives +3 AC", () => {
    expect(changeKeys(build(SpellEnrichers.TortoiseShell).effects[0].changes)).toEqual(["system.attributes.ac.bonus=+3"]);
  });

  it("Void Star's hit is 6d12, with the 3d12 later damage and the heal as their own activities", () => {
    const enricher = build(SpellEnrichers.VoidStar);
    expect(enricher.activity.data.damage.parts).toHaveLength(1);
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 6, denomination: 12 });
    const [later, heal] = enricher.additionalActivities;
    expect(later.build.damageParts[0]).toMatchObject({ number: 3, denomination: 12, types: ["necrotic"] });
    expect(later.build.activationOverride.type).toBe("special");
    expect(heal.build.healingPart.custom.formula).toBe("0");
  });

  it("Pinky Swear's burn is a special activation, not an action", () => {
    const [burn] = build(SpellEnrichers.PinkySwear).additionalActivities;
    expect(burn.overrides).toMatchObject({ activationType: "special", overrideActivation: true });
  });
});

describe("Frontiers of Eberron spell pass (2026-11-24)", () => {
  const changeKeys = (changes: any[] = []) => changes.map((change: any) => `${change.type}:${change.key}=${change.value}`);

  it("Earthbind caps a flying speed at 0 without granting one", () => {
    const [effect] = build(SpellEnrichers.Earthbind).effects;
    expect(effect.options).toEqual({ durationSeconds: 60 });
    expect(changeKeys(effect.changes)).toEqual([
      "add:system.attributes.movement.speeds.fly=0",
      "downgrade:system.attributes.movement.speeds.fly=0",
    ]);
  });

  it("Orien Step teleports 5 feet", () => {
    const enricher = build(SpellEnrichers.OrienStep);
    expect(enricher.type).toBe("teleport");
    expect(enricher.activity.data.range).toMatchObject({ override: true, value: "5", units: "ft" });
    expect(enricher.activity.data.target.affects).toEqual({ count: "1", type: "self" });
  });

  it("Absorb Elements names the five damage types it triggers on", () => {
    const enricher = build(SpellEnrichers.AbsorbElements);
    expect(enricher.activity.data.description.chatFlavor).toContain("Thunder");
    expect(enricher.activity.data.description.chatFlavor).not.toContain("Poison");
  });
});

describe("Tal'Dorei Campaign Setting Reborn spell pass (2026-11-24)", () => {
  it("Freedom of the Waves deals nothing on a success and offers the in-area teleport without its Prone effect", () => {
    const enricher = build(SpellEnrichers.FreedomOfTheWaves);
    expect(enricher.activity.data.damage.onSave).toBe("none");
    expect(enricher.override.data["system.target.template"]).toEqual({ size: "15", height: "10" });
    const [teleport] = enricher.additionalActivities;
    expect(teleport.init).toEqual({ name: "Vanish into the Deluge", type: "teleport" });
    expect(teleport.build.activationOverride.type).toBe("special");
    expect(teleport.build.rangeOverride).toMatchObject({ value: "30", units: "ft" });
    expect(teleport.overrides).toMatchObject({ noeffect: true, noSpellslot: true });
  });

  it("Freedom of the Winds grants a 60 ft flying speed, save Advantage against restraint, and a reaction teleport", () => {
    const enricher = build(SpellEnrichers.FreedomOfTheWinds);
    const [effect] = enricher.effects;
    expect(effect.activityMatch).toBe("Cast");
    expect(effect.options.durationSeconds).toBe(600);
    expect(effect.changes).toEqual([expect.objectContaining({ key: "system.attributes.movement.speeds.fly", value: "60", type: "upgrade" })]);
    expect(effect.ac5eChanges).toEqual([
      expect.objectContaining({
        key: "flags.automated-conditions-5e.save.advantage",
        value: "riderStatuses.restrained || riderStatuses.paralyzed",
      }),
      expect.objectContaining({
        key: "flags.automated-conditions-5e.skill.advantage",
        value: expect.stringMatching(/^optin; .*skill\.ath \|\| skill\.acr$/),
      }),
    ]);
    const [teleport] = enricher.additionalActivities;
    expect(teleport.init.type).toBe("teleport");
    expect(teleport.build.activationOverride.type).toBe("reaction");
    expect(teleport.build.rangeOverride).toMatchObject({ value: "60", units: "ft" });
  });
});

describe("Lairs of Etharis spell pass (2026-11-24)", () => {
  it("Arboreal Curse restrains on the cast and petrifies through the repeat save, with 2024's Speed 0 on a success", () => {
    for (const is2014 of [true, false]) {
      const enricher = build(SpellEnrichers.ArborealCurse, { is2014 });
      const [repeat] = enricher.additionalActivities;
      expect(repeat.init).toEqual({ name: "Petrification Save", type: "save" });
      expect(repeat.build.activationOverride.type).toBe("special");
      expect(repeat.overrides.data.midiProperties).toEqual({ chooseEffects: true });
      const byName = Object.fromEntries(enricher.effects.map((effect: any) => [effect.name.replace("Arboreal Curse: ", ""), effect]));
      expect(byName.Restrained).toMatchObject({ activityMatch: "Cast", statuses: ["Restrained"] });
      expect(byName.Petrified).toMatchObject({
        activityMatch: "Petrification Save", statuses: ["Petrified"], options: { durationSeconds: null, expiry: null },
      });
      expect(byName["Successful Save"].onSave).toBe(true);
      expect(Boolean(byName["Unable to Move"])).toBe(!is2014);
    }
    const unable = build(SpellEnrichers.ArborealCurse, { is2014: false }).effects.find((effect: any) => effect.name.endsWith("Unable to Move"));
    expect(unable).toMatchObject({ onSave: true, options: { expiry: "sourceStart" } });
  });

  it("Heartseeker attacks for six Hit Point Dice of each size, then saves by ruleset", () => {
    for (const is2014 of [true, false]) {
      const activities = build(SpellEnrichers.Heartseeker, { is2014 }).additionalActivities;
      const attacks = activities.filter((activity: any) => activity.init.type === "attack");
      expect(attacks.map((activity: any) => activity.init.name)).toEqual(["Attack (d6)", "Attack (d8)", "Attack (d10)", "Attack (d12)"]);
      expect(attacks[1].build.damageParts[0]).toMatchObject({ number: 6, denomination: 8, types: ["piercing"] });
      expect(attacks[1].build.consumptionOverride.targets[0]).toMatchObject({ type: "hitDice", target: "d8", value: "6" });
      expect(attacks[0].build.noeffect).toBe(is2014);
      const save = activities.find((activity: any) => activity.init.name === "Heart Save");
      expect(save.overrides.id).toBe(is2014 ? "saveHeartsLegacy" : "saveHeartseekerI");
      expect(save.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
      expect(activities.some((activity: any) => activity.init.name === "Spell Ends Damage")).toBe(!is2014);
    }
    const [exposed] = build(SpellEnrichers.Heartseeker, { is2014: true }).effects;
    expect(exposed.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.criticalThreshold", value: "set=19" });
    expect(exposed.midiChanges[0]).toMatchObject({ key: "flags.midi-qol.grants.criticalThreshold", value: "19" });
    const [lodged] = build(SpellEnrichers.Heartseeker, { is2014: false }).effects;
    expect(lodged.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.grants.damage.critical");
    expect(lodged.ac5eChanges[0].value).toMatch(/^optin; /);
  });

  it("Hunter Sense raises the Perception d20 minimum to 10 without stacking", () => {
    expect(build(SpellEnrichers.HunterSense).effects[0].changes[0]).toMatchObject({
      key: "system.skills.prc.roll.min", value: "10", type: "upgrade",
    });
  });

  it("Magic Mirror adds a slot-free spellcasting check for higher-level spells", () => {
    const enricher = build(SpellEnrichers.MagicMirror);
    const [check] = enricher.additionalActivities;
    expect(check.init.type).toBe("check");
    expect(check.overrides.data.check.ability).toBe("spellcasting");
    expect(enricher.override.midiManualReaction).toBe(true);
  });
});

describe("Dungeons of Drakkenheim spell pass (2026-11-25)", () => {
  it("Contaminated Power applies a self effect with single-target spell damage and save opt-ins, and keeps a slot-free extra damage", () => {
    const enricher = build(SpellEnrichers.ContaminatedPower);
    expect(enricher.type).toBe("utility");
    const [extra] = enricher.additionalActivities;
    expect(extra.init).toEqual({ name: "Extra Damage", type: "damage" });
    expect(extra.build.damageParts[0]).toMatchObject({ number: 1, denomination: 12, types: ["necrotic"] });
    expect(extra.overrides.noSpellslot).toBe(true);
    const [effect] = enricher.effects;
    expect(effect.activityMatch).toBe("Cast");
    expect(effect.ac5eChanges.map((change: any) => change.key)).toEqual([
      "flags.automated-conditions-5e.damage.bonus",
      "flags.automated-conditions-5e.grants.save.disadvantage",
    ]);
    expect(effect.ac5eChanges[0].value).toMatch(/^bonus=1d12\[necrotic\]; oncePerTurn; optin; .*isSpell && singleTarget$/);
    expect(effect.ac5eChanges[1].value).toMatch(/^optin; .*isSpell$/);
    expect(effect.midiOptionalChanges).toBeUndefined();
  });

  it("Delerium Blast's Incapacitated ends at the end of the target's next turn", () => {
    expect(build(SpellEnrichers.DeleriumBlast).effects[0]).toMatchObject({
      statuses: ["Incapacitated"], options: { expiry: "targetEnd" },
    });
    expect(build(SpellEnrichers.DeleriumBlast).effects[0].options.durationSeconds).toBeUndefined();
  });

  it("Delerium Orb and Octarine Spray roll one part offering the listed damage types", () => {
    const orb = build(SpellEnrichers.DeleriumOrb).activity;
    expect(orb.damageParts).toHaveLength(1);
    expect(orb.damageParts[0]).toMatchObject({ number: 6, denomination: 6, scaling: { mode: "whole", number: 2 } });
    expect(orb.damageParts[0].types).toHaveLength(6);
    expect(orb.data.save.ability).toHaveLength(6);
    const spray = build(SpellEnrichers.OctarineSpray);
    expect(spray.activity.damageParts).toHaveLength(1);
    expect(spray.activity.damageParts[0]).toMatchObject({ number: 20, scaling: { mode: "none" } });
    expect(spray.additionalActivities.map((activity: any) => activity.build.saveOverride.ability)).toEqual([["wis"], ["con"]]);
    expect(spray.effects.every((effect: any) => effect.activityMatch === "Cast" && effect.options.expiry === null)).toBe(true);
  });

  it("Ray of Contamination and Warp Bolt scale targets, not damage", () => {
    const ray = build(SpellEnrichers.RayOfContamination);
    expect(ray.activity.data.target.affects.count).toBe("@item.level - 5");
    expect(ray.activity.damageParts[0].scaling.mode).toBe("none");
    expect(ray.additionalActivities[0].overrides.data.roll.formula).toBe("1d4");
    const bolt = build(SpellEnrichers.WarpBolt);
    expect(bolt.activity.data.target.affects.count).toBe("@item.level - 1");
    expect(bolt.activity.damageParts[0].scaling.mode).toBe("none");
    const [newBolt] = bolt.additionalActivities;
    expect(newBolt.init).toEqual({ name: "New Bolt", type: "attack" });
    expect(newBolt.build.noSpellslot).toBe(true);
  });

  it("Ride the Rifts teleports within the line after the save", () => {
    const [teleport] = build(SpellEnrichers.RideTheRifts).additionalActivities;
    expect(teleport.init.type).toBe("teleport");
    expect(teleport.build.rangeOverride.value).toBe("60");
    expect(teleport.overrides.noSpellslot).toBe(true);
  });
});

describe("Humblewood spell pass (2026-11-25)", () => {
  it("Ambush Prey turns the caster invisible with a spell-level opt-in that ends the effect, and keeps a scaling extra damage", () => {
    const enricher = build(SpellEnrichers.AmbushPrey);
    expect(enricher.type).toBe("utility");
    const [effect] = enricher.effects;
    expect(effect).toMatchObject({ activityMatch: "Cast", statuses: ["Invisible"] });
    expect(effect.changes.map((change: any) => change.key)).toEqual(["system.skills.ste.roll.mode"]);
    expect(effect.ac5eChanges[0].value).toMatch(/^bonus=\(@spellLevel - 1\)d6; once; optin; /);
    const [extra] = enricher.additionalActivities;
    expect(extra.init).toEqual({ name: "Extra Damage", type: "damage" });
    expect(extra.build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, scaling: { mode: "whole", number: 1 } });
    expect(extra.overrides.noSpellslot).toBe(true);
  });

  it("Feathered Reach adds slot-free flight and glide activities and a jump opt-in", () => {
    const enricher = build(SpellEnrichers.FeatheredReach);
    expect(enricher.additionalActivities.map((activity: any) => [activity.init.name, activity.build.activationOverride.type]))
      .toEqual([["Wing Flight", "bonus"], ["Glide", "reaction"]]);
    expect(enricher.additionalActivities.every((activity: any) => activity.overrides.noSpellslot)).toBe(true);
    expect(enricher.effects[0].ac5eChanges[0].value).toMatch(/skill\.ath$/);
  });

  it("Veil of Dusk targets one creature for +1 AC and Stealth Advantage", () => {
    const enricher = build(SpellEnrichers.VeilOfDusk);
    expect(enricher.activity.data.target.affects).toMatchObject({ count: "1", type: "creature" });
    expect(enricher.effects[0].changes.map((change: any) => [change.key, change.value])).toEqual([
      ["system.attributes.ac.bonus", "+1"],
      ["system.skills.ste.roll.mode", "1"],
    ]);
  });
});

describe("Grim Hollow Player's Pack spell pass (2026-11-25)", () => {
  it("Ride the Lightning's line and teleport grow with the slot, and both printings scale damage", () => {
    for (const is2014 of [true, false]) {
      const enricher = build(SpellEnrichers.RideTheLightning, { is2014 });
      expect(enricher.activity.data.target.template).toMatchObject({
        type: "line", size: "60 + (10 * (@item.level - 4))", width: is2014 ? "10" : "5",
      });
      expect(enricher.activity.damageParts[0]).toMatchObject({ number: 4, scaling: { mode: "whole", number: 1 } });
      const [teleport] = enricher.additionalActivities;
      expect(teleport.build.rangeOverride.value).toBe("60 + (10 * (@item.level - 4))");
      expect(teleport.overrides.noSpellslot).toBe(true);
    }
  });

  it("Supernal Smite can crit and adds a slot-free spellcasting check", () => {
    const enricher = build(SpellEnrichers.SupernalSmite);
    expect(enricher.activity.allowCritical).toBe(true);
    const [check] = enricher.additionalActivities;
    expect(check.init).toEqual({ name: "Spell Check", type: "check" });
    expect(check.build.checkOverride.ability).toBe("spellcasting");
    expect(check.build.noSpellslot).toBe(true);
  });
});

describe("Book of Ebon Tides spell pass (2026-11-25)", () => {
  it("Blade of Blood and Bone lowers the hit point maximum per cast level and its slot-free blade scales per two levels", () => {
    const enricher = build(SpellEnrichers.BladeOfBloodAndBone);
    const effects = enricher.effects;
    expect(effects).toHaveLength(9);
    expect(effects[0].changes[0]).toMatchObject({ key: "system.attributes.hp.tempmax", value: "-3" });
    expect(effects[0].data.flags.ddbimporter.effectIdLevel).toEqual({ min: 1, max: 1 });
    expect(effects[1].changes[0].value).toBe("-5");
    expect(effects[8].changes[0].value).toBe("-12");
    expect(effects[8].data.flags.ddbimporter.effectIdLevel).toEqual({ min: 9, max: null });
    const [blade] = enricher.additionalActivities;
    expect(blade.build.noSpellslot).toBe(true);
    expect(blade.build.damageParts[0].custom).toEqual({ enabled: true, formula: "(1 + floor(max(@item.level - 2, 0) / 2))d6" });
  });

  it("Krail's Rot deals no damage on the save and its slot-free rot steps up at 7th and 9th level", () => {
    const enricher = build(SpellEnrichers.KrailsRot);
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(enricher.activity.damageParts).toBeUndefined();
    const [rot] = enricher.additionalActivities;
    expect(rot.build.damageParts[0].custom.formula).toBe("(3 + (3 * floor(@item.level / 7)) + (3 * floor(@item.level / 9)))d8");
    expect(rot.build.activationOverride.type).toBe("special");
    expect(enricher.effects[0].options.durationSeconds).toBe(60);
  });

  it("Leiloch's Irritating Kazoo deals no damage on the save and links the success effect with onSave", () => {
    const enricher = build(SpellEnrichers.LeilochsIrritatingKazoo);
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(enricher.activity.damageParts).toBeUndefined();
    expect(enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name)).toEqual(["Success Damage", "Droning Damage", "Repeat Save"]);
    const [failure, success] = enricher.effects;
    expect(failure.options.expiry).toBeNull();
    expect(failure.onSave).toBeUndefined();
    expect(success.onSave).toBe(true);
    expect(success.options.expiry).toBe("targetEnd");
  });

  it("Doom of Stacked Stones applies Restrained on the cast and the stages on the concentration-joined turn save, Petrified apart without a duration", () => {
    const enricher = build(SpellEnrichers.DoomOfStackedStones);
    const effects = enricher.effects;
    expect(effects.map((effect: IDDBEffectHint) => effect.statuses?.[0])).toEqual(["Restrained", "Incapacitated", "Stunned", "Paralyzed", "Petrified"]);
    expect(effects[0].activitiesMatch).toEqual(["Cast", "Turn Save"]);
    expect(effects[1].activitiesMatch).toEqual(["Turn Save"]);
    expect(effects[4].activitiesMatch).toEqual(["Turned to Stone"]);
    expect(enricher.activity.data.target.affects.count).toBe("4");
    expect(enricher.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(effects[4].options.durationSeconds).toBeNull();
    expect(effects[3].options).not.toHaveProperty("durationSeconds");
  });

  it("Storm Door splits the indoor and outdoor damage and adds slot-free 120 and 240-foot teleports", () => {
    const enricher = build(SpellEnrichers.StormDoor);
    expect(enricher.activity.damageParts).toHaveLength(1);
    expect(enricher.activity.damageParts[0]).toMatchObject({ number: 1, denomination: 12 });
    const [teleport, outdoorTeleport, door, outdoor] = enricher.additionalActivities;
    expect(teleport.init.type).toBe("teleport");
    expect(teleport.build.rangeOverride.value).toBe("120");
    expect(outdoorTeleport.build.rangeOverride.value).toBe("240");
    expect(door.build.activationOverride.type).toBe("bonus");
    expect(outdoor.build.damageParts[0].number).toBe(2);
    for (const activity of [teleport, outdoorTeleport, door, outdoor]) expect(activity.overrides.noSpellslot).toBe(true);
  });

  it("Hero of Fable grants Advantage per ability rather than on the global ability roll keys", () => {
    const enricher = build(SpellEnrichers.HeroOfFable);
    const keys = enricher.effects[0].changes.map((change: IActiveEffectChangeData) => change.key);
    expect(keys).toContain("system.abilities.str.check.roll.mode");
    expect(keys).toContain("system.abilities.cha.save.roll.mode");
    expect(keys).toContain("system.rolls.attack.mode");
    expect(keys.some((key: string) => key.startsWith("system.rolls.ability"))).toBe(false);
    expect(enricher.activity.data.target.affects.count).toBe("1 + max(@item.level - 6, 0)");
  });

  it("Word of Misfortune uses a once bonus with AC5e and a save bonus without it, keeping the spell's range", () => {
    const enricher = build(SpellEnrichers.WordOfMisfortune);
    const [ac5e, plain] = enricher.effects;
    expect(ac5e.ac5eOnly).toBe(true);
    expect(ac5e.ac5eChanges[0].value).toBe("bonus=-1d4; once");
    expect(plain.ac5eNever).toBe(true);
    expect(plain.changes[0]).toMatchObject({ key: "system.rolls.ability.save.bonus", value: "-1d4" });
    expect(enricher.activity).not.toHaveProperty("targetType");
    expect(enricher.activity.data.target.affects).toMatchObject({ count: "1", type: "creature" });
  });

  it("target counts that grow with the slot read the cast level", () => {
    expect(build(SpellEnrichers.OminousWinds).activity.data.target.affects.count).toBe("@item.level + 1");
    expect(build(SpellEnrichers.PolychromaticBubble).activity.data.target.affects.count).toBe("@item.level - 3");
    expect(build(SpellEnrichers.UglyDuckling).activity.data.target.affects.count).toBe("@item.level - 1");
    expect(build(SpellEnrichers.DoomOfFalseFriends).activity.data.target.affects.count).toBe("2 + (2 * floor(@item.level / 9))");
  });
});

describe("Tales from the Shadows spell pass (2026-11-25)", () => {
  it("Become Nightwing grants a flying speed and spends the spell's recharging use on a slot-free breath that each cast refills", () => {
    const enricher = build(SpellEnrichers.BecomeNightwing);
    expect(enricher.type).toBe("utility");
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(enricher.effects[0].changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "60" });
    expect(enricher.override.uses.recovery[0]).toMatchObject({ period: "recharge", formula: "4" });
    expect(enricher.activity).toMatchObject({ addItemConsume: true, itemConsumeValue: "-@item.uses.spent" });
    const [breath] = enricher.additionalActivities;
    expect(breath.build.noSpellslot).toBe(true);
    expect(breath.overrides.addItemConsume).toBe(true);
    expect(breath.build.targetOverride.template).toMatchObject({ type: "cone", size: "30" });
  });

  it("Become Nightwing keeps the uses DDB gives a granted copy and puts the recharge on the breath instead", () => {
    const enricher = build(SpellEnrichers.BecomeNightwing, { ddbParser: { limitedUse: { maxUses: 1, resetType: "Long Rest" } } });
    expect(enricher.override).toEqual({});
    expect(enricher.activity).not.toHaveProperty("addItemConsume");
    const [breath] = enricher.additionalActivities;
    expect(breath.overrides.addActivityConsume).toBe(true);
    expect(breath.build.usesOverride.recovery[0]).toMatchObject({ period: "recharge", formula: "4" });
  });

  it("Black Well places the well on the cast and rolls the pull, entry and inside saves as slot-free activities", () => {
    const enricher = build(SpellEnrichers.BlackWell);
    expect(enricher.type).toBe("utility");
    expect(enricher.activity.data.target.template).toMatchObject({ type: "sphere", size: "2.5" });
    expect(enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name)).toEqual(["Pull Save", "Enter Well", "Inside Save"]);
    const [pull, enter] = enricher.additionalActivities;
    expect(pull.build.saveOverride.ability).toEqual(["str"]);
    expect(enter.build.damageParts[0]).toMatchObject({ number: 6, denomination: 8 });
    const [stunned, incapacitated] = enricher.effects;
    expect(stunned.onSave).toBeUndefined();
    expect(incapacitated.onSave).toBe(true);
    expect(incapacitated.options.expiry).toBe("targetStart");
  });

  it("follow-up saves that apply conditions join the concentration", () => {
    const creeping = build(SpellEnrichers.CreepingDarkness);
    expect(creeping.type).toBe("utility");
    expect(creeping.activity.data.behaviors[0].type).toBe("difficultTerrain");
    expect(creeping.effects[0].activityMatch).toBe("Turn Save");
    expect(creeping.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    const puppetSave = build(SpellEnrichers.ShadowPuppets).additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Save vs Incapacitation");
    expect(puppetSave.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    const tendrils = build(SpellEnrichers.ShadowTendrils);
    const save = tendrils.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Save");
    expect(save.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(tendrils.effects[0].activityMatch).toBe("Save");
    expect(tendrils.addAutoAdditionalActivities).toBe(false);
  });

  it("Shadow Bite is a save with no attack and a turn-edge speed effect", () => {
    const enricher = build(SpellEnrichers.ShadowBite);
    expect(enricher.type).toBe("save");
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.effects[0].options.expiry).toBe("sourceStart");
    expect(enricher.effects[0].changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0.5" });
  });

  it("Hide in One's Shadow is immune to every damage type but psychic and radiant", () => {
    const values = build(SpellEnrichers.HideInOnesShadow).effects[0].changes.map((change: IActiveEffectChangeData) => change.value);
    expect(values).toContain("fire");
    expect(values).not.toContain("psychic");
    expect(values).not.toContain("radiant");
  });

  it("Shadow Puppets splits the bonus action attack on the cast from the action attack on later turns", () => {
    const enricher = build(SpellEnrichers.ShadowPuppets);
    const [bonus, action] = enricher.additionalActivities;
    expect(bonus.build.activationOverride.type).toBe("bonus");
    expect(action.build.activationOverride.type).toBe("action");
    expect(enricher.effects[0].options.expiry).toBeNull();
  });

  it("Shadow Trove's duration reads the slot level", () => {
    expect(build(SpellEnrichers.ShadowTrove).activity.data.duration.value).toBe("1 + (2 * (@item.level - 3))");
  });
});

describe("The Illrigger Revised spell pass (2026-11-25)", () => {
  it("Hell's Lash takes no damage on a save, scales its tether damage by a die per level and burns a seal on a reaction", () => {
    const enricher = build(SpellEnrichers.HellsLash);
    expect(enricher.activity).toMatchObject({ splitDamage: true, data: { damage: { onSave: "none" } } });
    const [turnStart, turnEnd, burn] = enricher.additionalActivities;
    expect(turnStart.build.damageParts[0]).toMatchObject({ number: 2, denomination: 4, scaling: { mode: "whole", number: 1, formula: "" } });
    expect(turnEnd.build.saveOverride.ability).toEqual(["con"]);
    expect(burn.build.activationOverride.type).toBe("reaction");
    expect(burn.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    const seals = enricher.effects.filter((effect: IDDBEffectHint) => effect.activityMatch === "Burn Seal");
    expect(seals.map((effect: IDDBEffectHint) => [effect.ac5eNever ?? false, effect.ac5eOnly ?? false])).toEqual([[true, false], [false, true]]);
    // only the save against this spell: no native change, and the AC5e flag names the spell's identifier
    expect(seals[0].changes).toBeUndefined();
    expect(seals.map((effect: IDDBEffectHint) => effect.options?.expiry)).toEqual(["targetEnd", "targetEnd"]);
    expect(seals[1].ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.save.disadvantage", value: "once; ability.con && item.identifier === 'hells-lash'" });
  });

  it("Infernal Challenge adds a signed AC bonus and limits the target's disadvantage to other creatures", () => {
    const enricher = build(SpellEnrichers.InfernalChallenge);
    const [issued, answered] = enricher.effects;
    expect(issued.changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "+2" });
    expect(answered.ac5eChanges[0].value).toBe("effectOriginTokenId !== opponentId");
    expect(enricher.additionalActivities[0].build.durationOverride).toEqual({ units: "inst", concentration: false });
    // the caster's AC comes from a self activity, so midi never applies it to the target with the save's effects
    const challengeAnswered = enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Challenge Answered");
    expect(issued.activityMatch).toBe("Challenge Answered");
    expect(challengeAnswered.build.targetOverride.affects.type).toBe("self");
    expect(challengeAnswered.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(answered.activityMatch).toBe("Initial Save");
  });

  it("Maligned Weapon enchants a weapon and keeps the burst for a slot-free bonus action", () => {
    const enricher = build(SpellEnrichers.MalignedWeapon);
    expect(enricher.type).toBe("enchant");
    expect(enricher.activity.data.restrictions).toEqual({ type: "weapon", allowMagical: true });
    const [enchant, frightened] = enricher.effects;
    expect(enchant.type).toBe("enchant");
    expect(enchant.changes[0].key).toBe("activities[attack].damage.parts");
    expect(JSON.parse(enchant.changes[0].value)).toMatchObject({ number: 2, denomination: 6, types: ["necrotic"] });
    const [burst, repeat] = enricher.additionalActivities;
    expect(burst.build.activationOverride.type).toBe("bonus");
    expect(burst.build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
    expect(burst.build.onSave).toBe("half");
    expect(repeat.build.noeffect).toBe(true);
    expect(frightened.activityMatch).toBe("Dark Burst");
  });

  it("Vengeful Blade marks the target on a hit and scales both damages by cantrip tier", () => {
    const enricher = build(SpellEnrichers.VengefulBlade);
    expect(enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name)).toEqual(["Dark Aura", "Extra Attack Damage", "Aura Damage"]);
    const [, extra, aura] = enricher.additionalActivities;
    expect(extra.overrides.data.visibility.level.min).toBe(5);
    expect(aura.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, scaling: { mode: "whole", number: 1 } });
    expect(enricher.effects[0]).toMatchObject({ activityMatch: "Dark Aura", options: { expiry: "sourceStart" } });
  });
});

describe("Humblewood Tales spell pass (2026-11-25)", () => {
  it("Mend Plants gives the temporary hit points to one plant and splits the flourishing cube by form", () => {
    const enricher = build(SpellEnrichers.MendPlants);
    expect(enricher.activity).toMatchObject({ name: "Temporary Hit Points", noTemplate: true });
    expect(enricher.activity.data.target.affects).toMatchObject({ count: "1", type: "creature" });
    expect(enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name))
      .toEqual(["Mend or Grow", "Flourish (Concealing)", "Flourish (Difficult Terrain)"]);
    const [mend, conceal, overgrow] = enricher.additionalActivities;
    expect(mend.build.targetOverride.template).toEqual({});
    expect(conceal.build.targetOverride.template).toMatchObject({ type: "cube", size: "5" });
    expect(conceal.overrides.data.behaviors).toBeUndefined();
    expect(overgrow.overrides.data.behaviors[0]).toMatchObject({ type: "difficultTerrain", config: { types: ["plants"] } });
  });
});

describe("Obojima spell pass (2026-11-25)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);

  it("casts that DDB rolled as their follow-up become utilities with slot-free follow-ups", () => {
    const cases: [string, string[]][] = [
      ["CreateSpiritTrainStop", ["Short Rest Healing"]],
      ["CrustaceanForm", ["Claw Attack"]],
      ["EmberBelly", ["Exhale"]],
      ["MushroomBallista", ["Mushroom Hit", "Push Save"]],
      ["SproutFoliage", ["Hurl"]],
      ["VegetableBlade", ["Blade Attack", "Bite"]],
    ];
    for (const [key, followUps] of cases) {
      const enricher = build((SpellEnrichers as Record<string, any>)[key]);
      expect(enricher.type).toBe("utility");
      expect(enricher.addAutoAdditionalActivities).toBe(false);
      expect(names(enricher)).toEqual(followUps);
      for (const activity of enricher.additionalActivities) expect(activity.build.noSpellslot).toBe(true);
    }
  });

  it("weapon attacks on a spell set their attack block as data", () => {
    const blade = build(SpellEnrichers.VegetableBlade).additionalActivities[0];
    expect(blade.overrides.data.attack).toEqual({ ability: "dex", type: { value: "melee", classification: "weapon" } });
    const claw = build(SpellEnrichers.CrustaceanForm).additionalActivities[0];
    expect(claw.overrides.data.attack.type.classification).toBe("weapon");
  });

  it("Crustacean Form sets a minimum AC, a swim speed and blindsight with its token sense", () => {
    const keys = build(SpellEnrichers.CrustaceanForm).effects[0].changes.map((change: IActiveEffectChangeData) => change.key);
    expect(keys).toEqual(expect.arrayContaining([
      "system.attributes.ac.min",
      "system.attributes.movement.speeds.swim",
      "system.attributes.senses.ranges.blindsight",
      "token.detectionModes.blindsight.range",
    ]));
  });

  it("Divine Arrow has one vulnerability effect per listed damage type, chosen under midi", () => {
    const enricher = build(SpellEnrichers.DivineArrow);
    expect(enricher.effects.map((effect: IDDBEffectHint) => effect.changes![0].value)).toEqual(["acid", "cold", "fire", "lightning", "necrotic", "radiant", "thunder"]);
    expect(enricher.activity.data.midiProperties).toEqual({ chooseEffects: true });
  });

  it("target counts grow with the slot level", () => {
    const count = (key: string) => build((SpellEnrichers as Record<string, any>)[key]).activity.data.target.affects.count;
    expect(count("AtYourSide")).toBe("@item.level + 2");
    expect(count("MonkeysGrasp")).toBe("@item.level - 1");
    expect(count("WhelmWeapon")).toBe("2 * @item.level + 1");
    expect(count("SharedVision")).toBe("@item.level - 1");
    expect(count("PacifyMonster")).toBe("@item.level - 3");
  });

  it("Dara Blocks moves a block with a slot-free Strength check", () => {
    const [move] = build(SpellEnrichers.DaraBlocks).additionalActivities;
    expect(move.init).toMatchObject({ name: "Move Block", type: "check" });
    expect(move.build.checkOverride).toMatchObject({ ability: "str", dc: { calculation: "spellcasting" } });
  });

  it("Monkey's Grasp grapples on a failed Strength or Dexterity save and rolls damage and escape separately", () => {
    const enricher = build(SpellEnrichers.MonkeysGrasp);
    expect(enricher.type).toBe("save");
    expect(enricher.activity.data.save.ability).toEqual(["str", "dex"]);
    expect(names(enricher)).toEqual(["Turn Start Damage", "Escape"]);
    expect(enricher.effects[0]).toMatchObject({ activityMatch: "Grasp", statuses: ["Grappled"] });
  });

  it("Resilient Friendship's temporary hit point die grows with the cantrip tier", () => {
    const enricher = build(SpellEnrichers.ResilientFriendship);
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.additionalActivities[0].build.healingPart.custom).toEqual({ enabled: true, formula: "1d(4 + 2 * @scaling.increase)" });
  });

  it("Swallow Magic's three benefits each spend the slot, and the check bonus has native and AC5e forms", () => {
    const enricher = build(SpellEnrichers.SwallowMagic);
    expect(enricher.type).toBe("heal");
    expect(names(enricher)).toEqual(["Increase Speed", "Ability Check Bonus"]);
    for (const activity of enricher.additionalActivities) expect(activity.build.noSpellslot).toBeUndefined();
    const checks = enricher.effects.filter((effect: IDDBEffectHint) => effect.activityMatch === "Ability Check Bonus");
    expect(checks.map((effect: IDDBEffectHint) => [effect.ac5eNever ?? false, effect.ac5eOnly ?? false])).toEqual([[true, false], [false, true]]);
    // the bonus is for one check of the caster's choice
    expect(checks[0].daeSpecialDurations).toEqual(["isCheck", "isSkill"]);
    expect(checks[1].ac5eChanges[0].value).toBe("bonus=1d4; once; optin");
  });

  it("weapon-hit riders can crit and Beast Transmutation's duration scales", () => {
    expect(build(SpellEnrichers.WindSprint).additionalActivities[0].overrides.allowCritical).toBe(true);
    const [hit, push] = build(SpellEnrichers.MushroomBallista).additionalActivities;
    expect(hit).toMatchObject({ init: { type: "damage" }, overrides: { allowCritical: true } });
    expect(push.init.type).toBe("save");
    const beast = build(SpellEnrichers.BeastTransmutation);
    expect(beast.activity.data.duration).toMatchObject({ value: "@item.level - 1", units: "hour" });
    // the marker takes the scaled activity duration when applied
    expect(beast.effects[0].options).toMatchObject({ durationSeconds: null, expiry: null });
  });

  it("Beast Transmutation transforms into the ruleset's DDB Commoner, keeping mental scores", () => {
    const [modern] = build(SpellEnrichers.BeastTransmutation).additionalActivities;
    expect(modern.init.type).toBe("transform");
    expect(modern.build).toMatchObject({ noSpellslot: true, noConcentration: true });
    expect(modern.overrides.data.transform).toMatchObject({ customize: true, mode: "" });
    expect(modern.overrides.data.settings.keep).toEqual(["mental", "bio"]);
    expect(modern.overrides.data.profiles[0]).toMatchObject({ name: "Commoner#5194951" });
    const [legacy] = build(SpellEnrichers.BeastTransmutation, { is2014: true }).additionalActivities;
    expect(legacy.overrides.data.profiles[0]).toMatchObject({ name: "Commoner#16829" });
  });

  it("Storm Stallion is a line save, not an attack, with a separate carry save", () => {
    const enricher = build(SpellEnrichers.StormStallion);
    expect(enricher.type).toBe("save");
    expect(enricher.activity.data.target.template).toMatchObject({ type: "line", size: "60", width: "5" });
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 6, denomination: 8, scaling: { mode: "whole", number: 1 } });
    expect(names(enricher)).toEqual(["Carry Save"]);
  });

  it("Rageful Nimbus scales its attack by a die per two slot levels and Wind Sprint adds 2d6", () => {
    const nimbus = build(SpellEnrichers.RagefulNimbus).additionalActivities[0];
    expect(nimbus.build.damageParts[0].scaling).toMatchObject({ mode: "half", number: 1 });
    const sprint = build(SpellEnrichers.WindSprint);
    expect(sprint.effects[0].ac5eChanges[0].value).toBe("bonus=2d6[slashing]; once; mwak");
    expect(sprint.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 2, denomination: 6 });
  });

  it("turn-edge effects carry their pseudo expiry", () => {
    expect(build(SpellEnrichers.LightSnare).effects[0].options.expiry).toBe("targetEnd");
    expect(build(SpellEnrichers.RootGrab).effects[0].options.expiry).toBe("sourceStart");
    expect(build(SpellEnrichers.Transparency).effects[0]).toMatchObject({ options: { expiry: "sourceEnd" }, daeSpecialDurations: ["1Attack", "1Spell"] });
  });
});

describe("utility rolls on added activities", () => {
  it("ask the builder to generate the roll, which it skips by default", () => {
    const rolls = [
      ...build(SpellEnrichers.TimeDilation).additionalActivities,
      ...build(SpellEnrichers.MisfortunateMissile).additionalActivities,
      ...build(SpellEnrichers.AccelerateDecelerate).additionalActivities,
    ].filter((activity: IDDBAdditionalActivity) => activity.build?.rollOverride);
    expect(rolls).toHaveLength(4);
    for (const activity of rolls) expect(activity.build.generateRoll).toBe(true);
  });
});

describe("Heliana's Guide spell pass (2026-11-26)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);

  it("self-buff casts become utilities with slot-free attacks and follow-ups", () => {
    for (const [Enricher, follow] of [
      [SpellEnrichers.Feverskin, ["Burning Touch", "Turn Start Temporary Hit Points"]],
      [SpellEnrichers.Frogskin, ["Frog Touch", "Slime Save"]],
      [SpellEnrichers.BoneCage, ["Small Corpse", "Medium Corpse", "Large Corpse", "Huge Corpse", "Gargantuan Corpse", "Erupt"]],
    ] as const) {
      const enricher = build(Enricher);
      expect(enricher.type).toBe("utility");
      expect(enricher.addAutoAdditionalActivities).toBe(false);
      expect(names(enricher)).toEqual(follow);
      for (const activity of enricher.additionalActivities) expect(activity.build.noSpellslot).toBe(true);
    }
    const feverskin = build(SpellEnrichers.Feverskin).additionalActivities;
    expect(feverskin[0].overrides.data.attack).toMatchObject({ ability: "spellcasting", type: { value: "melee", classification: "spell" } });
    expect(feverskin[1].build.activationOverride.type).toBe("turnStart");
  });

  it("Bone Cage erupts for the remaining temporary hit points over a radius that grows with the slot", () => {
    const erupt = build(SpellEnrichers.BoneCage).additionalActivities.at(-1);
    expect(erupt.build.damageParts[0].custom).toEqual({ enabled: true, formula: "@attributes.hp.temp" });
    expect(erupt.build.targetOverride.template).toMatchObject({ type: "radius", size: "20 + 10 * (@item.level - 5)" });
    expect(build(SpellEnrichers.BoneCage).additionalActivities[1].build.healingPart).toMatchObject({ number: 1, denomination: 8, bonus: "2", types: ["temphp"] });
  });

  it("damage fixes: Depth Charge splits the submerged damage, Lungburst scales both types, Zippit! drops the cast damage", () => {
    const depth = build(SpellEnrichers.DepthCharge);
    expect(depth.activity.data.damage.parts).toHaveLength(1);
    expect(depth.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 9, denomination: 6, scaling: { mode: "whole", number: 1 } });
    const lung = build(SpellEnrichers.Lungburst).activity.data.damage.parts;
    expect(lung.map((part: any) => [part.types[0], part.scaling.mode])).toEqual([["thunder", "whole"], ["necrotic", "whole"]]);
    const zip = build(SpellEnrichers.Zippit);
    expect(zip.activity).toMatchObject({ removeDamageParts: true, data: { damage: { parts: [] } } });
    expect(names(zip)).toEqual(["Tear Open Save", "Tear Damage"]);
    const ichor = build(SpellEnrichers.CorruptingIchor);
    expect(ichor.activity.data.damage.parts).toHaveLength(1);
    expect(ichor.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, scaling: { mode: "whole" } });
  });

  it("scaled targets, range and cantrip damage", () => {
    expect(build(SpellEnrichers.ChameleonSkin).activity.data.target.affects.count).toBe("@item.level");
    expect(build(SpellEnrichers.Daydream).activity.data.target.affects.count).toBe("@item.level");
    expect(build(SpellEnrichers.Switcheroo).activity.data.range.value).toBe("90 + 30 * (@item.level - 3)");
    expect(build(SpellEnrichers.Swarm).activity.data.damage.parts[0].custom.formula).toBe("(@scaling.increase)d10");
    expect(build(SpellEnrichers.ConjureAnomaly).activity.data.profiles[0]).toMatchObject({ cr: "@item.level", types: ["aberration"] });
  });

  it("effects carry their turn edges and roll modes", () => {
    expect(build(SpellEnrichers.Concussion).effects[0].options.expiry).toBe("sourceStart");
    expect(build(SpellEnrichers.Swarm).effects[0].options.expiry).toBe("targetEnd");
    const [drained, metabolism] = build(SpellEnrichers.Endoleech).effects;
    expect(drained.options.expiry).toBe("targetEnd");
    expect(drained.changes[0]).toMatchObject({ key: "system.attributes.movement.bonus", value: "-15" });
    // no caster turn edge matches the end of the drained creature's next turn
    expect(metabolism).toMatchObject({ activityMatch: "Bolstered Metabolism", options: { durationSeconds: null, expiry: null } });
    expect(drained.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.use.fail");
    // dnd5e 6 speeds live under movement.speeds; the old keys are a shim removed in dnd5e 7
    expect(build(SpellEnrichers.Feverskin).effects[0].changes[0].key).toBe("system.attributes.movement.speeds.walk");
    expect(build(SpellEnrichers.Riptide).effects[1].changes[0].key).toBe("system.attributes.movement.speeds.swim");
    // the target's own spellcasting ability, which the caster's activity cannot name
    expect(build(SpellEnrichers.Cantrip).additionalActivities[0].build.checkOverride.ability).toBe("");
    const daydream = build(SpellEnrichers.Daydream).effects[0].changes;
    // dnd5e already lowers passive Perception by 5 for the disadvantage
    expect(daydream.map((change: any) => change.key)).toEqual(["system.skills.prc.roll.mode"]);
    const pins = build(SpellEnrichers.PinsNeedles);
    // midi applies a save's effects on any failure, so the margin effect has its own activity
    expect(names(pins)).toEqual(["Lost Control"]);
    const [native, ac5e] = pins.effects;
    expect(native).toMatchObject({ activityMatch: "Lost Control", ac5eNever: true, daeSpecialDurations: ["1Attack"] });
    expect(ac5e.activityMatch).toBe("Lost Control");
    expect(native.changes[0].key).toBe("system.rolls.attack.mode");
    expect(ac5e.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.disadvantage", value: "once" });
    // markers whose spell text holds a turn edge for a different effect keep the spell duration
    expect(build(SpellEnrichers.Riptide).effects[0].options.expiry).toBeNull();
    expect(build(SpellEnrichers.Frogskin).effects[0].options.expiry).toBeNull();
    expect(build(SpellEnrichers.Magnetobolt).effects[0].activityTypesMatch).toEqual(["save"]);
  });

  it("Preserve only enriches the 2nd-level spell, not a same-named cantrip from another source", () => {
    const heliana = build(SpellEnrichers.Preserve, { ddbParser: { ddbDefinition: { sources: [{ sourceId: 162 }] } } });
    expect(heliana.effects.map((effect: any) => effect.name)).toEqual(["Preserve: Soulbound"]);
    const other = build(SpellEnrichers.Preserve, { ddbParser: { ddbDefinition: { sources: [{ sourceId: 1 }] } } });
    expect(other.effects).toEqual([]);
    expect(other.clearAutoEffects).toBe(false);
  });
});

describe("Valda's Spire of Secrets Player Pack spell pass (2026-11-26)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);

  it("Accelerate adds damage of any type and Decelerate rolls the reduction, both scaling", () => {
    const enricher = build(SpellEnrichers.AccelerateDecelerate);
    expect(enricher.activity.name).toBe("Accelerate");
    const part = enricher.activity.data.damage.parts[0];
    expect(part).toMatchObject({ number: 2, denomination: 6, scaling: { mode: "whole", number: 1 } });
    expect(part.types.length).toBeGreaterThan(5);
    const [decelerate] = enricher.additionalActivities;
    expect(decelerate.init.name).toBe("Decelerate");
    expect(decelerate.build.noSpellslot).toBeUndefined();
    expect(decelerate.build.activationOverride.type).toBe("reaction");
    expect(decelerate.build.rollOverride.formula).toBe("(2 + @scaling.increase)d6");
  });

  it("saves that deal no damage on a success, or none at all", () => {
    expect(build(SpellEnrichers.Defenestration).activity.data.damage.onSave).toBe("none");
    const fate = build(SpellEnrichers.GameOfFate);
    expect(fate.activity.data.damage.parts).toEqual([]);
    expect(names(fate)).toEqual(["Loser's Damage"]);
    expect(fate.additionalActivities[0].build).toMatchObject({ noSpellslot: true, damageParts: [{ number: 6, denomination: 6, types: ["psychic"] }] });
    expect(fate.effects[0].activityMatch).toBe("Compel");
    expect(build(SpellEnrichers.Paradox).activity.data.target.affects.count).toBe("1");
  });

  it("Mandy's Feral Follower transforms each beast into the 2024 Commoner, or summons one per beast, both on the slot", () => {
    const enricher = build(SpellEnrichers.MandysFeralFollower);
    expect(enricher.type).toBe("transform");
    expect(enricher.activity.name).toBe("Transform");
    expect(enricher.activity.data.target.affects.count).toBe("@item.level - 3");
    expect(enricher.activity.data.range.units).toBe("touch");
    expect(enricher.activity.data.settings.keep).toEqual(["hp"]);
    expect(enricher.activity.data.profiles[0].name).toBe("Commoner#5194951");
    expect(names(enricher)).toEqual(["Summon", "Temporary Hit Points"]);
    const [summon, temp] = enricher.additionalActivities;
    // the summon is the alternative cast, so it keeps the slot; the temporary hit points follow either
    expect(summon.build.noSpellslot).toBeUndefined();
    expect(summon.overrides.data.profiles[0]).toMatchObject({ name: "Commoner#5194951", count: "@item.level - 3" });
    expect(summon.overrides.data.match.disposition).toBe(true);
    expect(temp.build.noSpellslot).toBe(true);
    expect(temp.build.healingPart).toMatchObject({ bonus: "10", types: ["temphp"] });
    expect([summon.overrides.data.range.units, temp.build.rangeOverride.units]).toEqual(["touch", "touch"]);
  });

  it("effects and follow-ups", () => {
    expect(build(SpellEnrichers.Hangover).effects[0]).toMatchObject({ statuses: ["Poisoned"], options: { expiry: "sourceEnd" } });
    expect(build(SpellEnrichers.Delay).effects[0].options).toMatchObject({ durationSeconds: null, expiry: null });
    expect(build(SpellEnrichers.Polybrachia).effects[0].changes[0].key).toBe("system.skills.ath.roll.mode");
    const recall = build(SpellEnrichers.Recall);
    expect(names(recall)).toEqual(["Teleport Back"]);
    expect(recall.additionalActivities[0].build).toMatchObject({ noSpellslot: true, activationOverride: { type: "reaction" } });
    expect(recall.effects[0]).toMatchObject({ activityMatch: "Record Location", options: { expiry: "sourceEnd" } });
    expect(build(SpellEnrichers.Clue).activity.data.range.units).toBe("self");
    // a munched copy is built without a character, so the range follows the cantrip tier at use
    const guns = build(SpellEnrichers.FingerGuns);
    expect(guns.activity.data.range.value).toBe("60 + 30 * @scaling.increase");
    expect(guns.override.data.system.range.value).toBe("60 + 30 * @scaling.increase");
  });
});

describe("The Crooked Moon Part One spell pass (2026-11-26)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("turns DDB's utilities and damage rolls into saves", () => {
    for (const [Enricher, ability] of [
      [SpellEnrichers.BuriedAlive, "str"],
      [SpellEnrichers.CreepingRot, "con"],
      [SpellEnrichers.CursedCacophony, "wis"],
      [SpellEnrichers.HarrowingBallad, "int"],
    ] as const) {
      const enricher = build(Enricher);
      expect(enricher.type).toBe("save");
      expect(enricher.activity.data.save.ability).toEqual([ability]);
    }
    expect(build(SpellEnrichers.CreepingRot).activity.data.target.affects.count).toBe("@item.level + 1");
    expect(build(SpellEnrichers.HarrowingBallad).activity.data.damage.parts).toEqual([]);
    expect(build(SpellEnrichers.CursedCacophony).activity.data.range.units).toBe("spec");
  });

  it("repeat saves are slot-free, apply nothing and sort last", () => {
    for (const Enricher of [
      SpellEnrichers.ChainOfConviction, SpellEnrichers.ChorusOfTheLost, SpellEnrichers.ConsumingPyre, SpellEnrichers.CreepingRot,
      SpellEnrichers.CursedCacophony, SpellEnrichers.HarrowingBallad, SpellEnrichers.Isolation, SpellEnrichers.MurderOfCrows,
      SpellEnrichers.PuppetMaster,
    ]) {
      const repeat = build(Enricher).additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === "Repeat Save");
      expect(repeat.init.type).toBe("save");
      expect(repeat.build).toMatchObject({ noSpellslot: true, noeffect: true, generateDamage: false });
      expect(repeat.overrides.data.sort).toBe(10);
    }
  });

  it("follow-up damage and healing spend no slot", () => {
    const pyre = build(SpellEnrichers.ConsumingPyre);
    expect(pyre.activity.data.damage.parts[1].types).toEqual(["necrotic", "radiant"]);
    expect(names(pyre)).toEqual(["Lingering Flames", "Repeat Save"]);
    const sickle = build(SpellEnrichers.CullingSickle);
    expect(sickle.activity.data.range.value).toBe("30");
    expect(names(sickle)).toEqual(["Sickle Strike", "Temporary Hit Points"]);
    expect(sickle.additionalActivities[1].build.healingPart.custom).toEqual({ enabled: true, formula: "0" });
    const blood = build(SpellEnrichers.BloodSacrifice);
    expect(blood.activity.data.target.affects.type).toBe("self");
    expect(blood.additionalActivities[0].build.damageParts[0].types.length).toBeGreaterThan(5);
    const moonglow = build(SpellEnrichers.HarvestMoonglow);
    expect(moonglow.type).toBe("utility");
    expect(moonglow.additionalActivities[0].build.healingPart).toMatchObject({ number: 2, denomination: 6, types: ["temphp"] });
    for (const activity of [...pyre.additionalActivities, ...sickle.additionalActivities, ...blood.additionalActivities, ...moonglow.additionalActivities]) {
      expect(activity.build.noSpellslot).toBe(true);
    }
  });

  it("Devil's Due heals with one Hit Point Die of each size, spent with the slot", () => {
    const enricher = build(SpellEnrichers.DevilsDue);
    expect(enricher.type).toBe("none");
    expect(names(enricher)).toEqual(["Absorb Essence (d6)", "Absorb Essence (d8)", "Absorb Essence (d10)", "Absorb Essence (d12)"]);
    const [d6] = enricher.additionalActivities;
    expect(d6.build.healingPart).toMatchObject({ number: 1, denomination: 6, bonus: "@mod", types: ["healing"], scaling: { mode: "whole", number: 1 } });
    expect(d6.build.consumptionOverride.spellSlot).toBe(true);
    expect(d6.build.consumptionOverride.targets[0]).toMatchObject({ type: "hitDice", target: "d6", value: "1", scaling: { mode: "amount", formula: "1" } });
    expect(d6.build.targetOverride.affects.type).toBe("self");
    expect(d6.build.generateRange).toBeUndefined();
  });

  it("Sacrificial Siphon's temporary hit points start no concentration, and Cursed Cacophony's item range is special", () => {
    for (const activity of build(SpellEnrichers.SacrificialSiphon).additionalActivities) {
      expect(activity.build.durationOverride).toEqual({ units: "inst", concentration: false });
      expect(activity.build.rangeOverride.units).toBe("self");
    }
    expect(build(SpellEnrichers.CursedCacophony).override.data.system.range.units).toBe("spec");
  });

  it("effects carry their turn edges and rule changes", () => {
    expect(effect(build(SpellEnrichers.CallOfTheWild), "Call of the Wild: Commanded").options).toMatchObject({ durationSeconds: 60, expiry: null });
    expect(effect(build(SpellEnrichers.CallOfTheWild), "Call of the Wild: Brief Charm").options.expiry).toBe("sourceStart");
    expect(effect(build(SpellEnrichers.EyeBurn), "Eye Burn: Stung").changes[0]).toMatchObject({ key: "attack", type: "dnd5e.bonus", value: "-1d4" });
    expect(effect(build(SpellEnrichers.CursedCacophony), "Cursed Cacophony: Cursed").options.durationSeconds).toBe(600);
    expect(effect(build(SpellEnrichers.Dissolution), "Dissolution: Weakened").changes[0].value).toBe("-1");
    expect(effect(build(SpellEnrichers.SanctumOfTheShepherd), "Sanctum of the Shepherd").changes[0].value).toBe("+1");
    const siphoned = effect(build(SpellEnrichers.SacrificialSiphon), "Siphoned");
    expect(siphoned.options.expiry).toBeNull();
    expect(siphoned.changes.map((change: IActiveEffectChangeData) => change.key)).toEqual(["attack", "check"]);
    const lucky = build(SpellEnrichers.LuckyCharm);
    expect(effect(lucky, "Lucky Charm: Lucky").changes[0]).toMatchObject({ key: "d20", value: "1" });
    expect(effect(lucky, "Lucky Charm: Luck Given")).toMatchObject({ activityMatch: "Luck Given", changes: [{ key: "d20", value: "-1" }] });
    expect(lucky.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    const whisper = build(SpellEnrichers.UnravelingWhisper);
    expect(whisper.activity.data.target.affects.count).toBe("@item.level - 1");
    expect(whisper.effects.map((hint: IDDBEffectHint) => hint.changes?.[0].value)).toEqual(["bludgeoning", "piercing", "slashing"]);
    const veil = build(SpellEnrichers.VeilOfTheReaper);
    expect(effect(veil, "Veil of the Reaper: Invisible")).toMatchObject({ activityMatch: "Fade", statuses: ["Invisible"], options: { expiry: "sourceStart" } });
    expect(build(SpellEnrichers.Martyr).activity.data.healing.custom.formula).toBe("@attributes.hp.value");
    expect(build(SpellEnrichers.MirroredAgony).activity.data.damage).toMatchObject({ onSave: "half", parts: [{ custom: { formula: "0" } }] });
  });

  it("success-only effects apply on a successful save, and alternatives are a midi choice", () => {
    for (const [Enricher, names] of [
      [SpellEnrichers.BuriedAlive, ["Buried Alive: Prone", "Buried Alive: Stuck"]],
      [SpellEnrichers.CallOfTheWild, ["Call of the Wild: Brief Charm"]],
      [SpellEnrichers.CaptivateUndead, ["Captivate Undead: Resisted"]],
      [SpellEnrichers.ChorusOfTheLost, ["Chorus of the Lost: Short Fear"]],
      [SpellEnrichers.EyeBurn, ["Eye Burn: Stung"]],
      [SpellEnrichers.SacrificialSiphon, ["Sacrificial Siphon: Resisted"]],
    ] as const) {
      const enricher = build(Enricher);
      for (const hint of enricher.effects) expect(hint.onSave ?? false).toBe((names as readonly string[]).includes(hint.name));
    }
    const resisted = effect(build(SpellEnrichers.SacrificialSiphon), "Sacrificial Siphon: Resisted");
    expect(resisted).toMatchObject({ options: { expiry: "sourceStart" }, changes: [{ key: "check", value: "-1d4" }] });
    expect(effect(build(SpellEnrichers.EyeBurn), "Eye Burn: Stung").daeSpecialDurations).toEqual(["1Attack"]);
    expect(build(SpellEnrichers.UnravelingWhisper).activity.data.midiProperties.chooseEffects).toBe(true);
  });

  it("the Sanctums last the rest of the day and Flock's Advantage needs a proficient Charisma skill", () => {
    expect(effect(build(SpellEnrichers.SanctumOfTheShepherd), "Sanctum of the Shepherd").options.durationSeconds).toBe(57600);
    const flock = effect(build(SpellEnrichers.SanctumOfTheFlock), "Sanctum of the Flock");
    expect(flock.options.durationSeconds).toBe(57600);
    expect(flock.changes).toHaveLength(1);
    expect(flock.changes[0]).toMatchObject({ key: "check", type: "dnd5e.advantage", value: "1" });
    expect(flock.changes[0].conditions).toContain("roll.proficient");
  });

  it("Veil's marker does not prefix its Invisible effect, and Fade joins the concentration", () => {
    const veil = build(SpellEnrichers.VeilOfTheReaper);
    expect(veil.effects.map((hint: IDDBEffectHint) => hint.name)).toEqual(["Veil of the Reaper: Veiled", "Veil of the Reaper: Invisible"]);
    expect(veil.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(build(SpellEnrichers.BloodSacrifice).additionalActivities[0].overrides.data.damage.critical.allow).toBe(true);
  });
});

describe("Monsters of Drakkenheim spell pass (2026-11-26)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("Bacterial Barrage splits the two dice into two attacks", () => {
    const enricher = build(SpellEnrichers.BacterialBarrage);
    expect(enricher.activity.data.damage.parts).toHaveLength(1);
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 8 });
    const [poisoned] = enricher.additionalActivities;
    expect(poisoned.duplicate).toBe(true);
    expect(poisoned.overrides.data.damage.parts[0]).toMatchObject({ number: 1, denomination: 12, scaling: { mode: "whole", number: 1 } });
  });

  it("casts with no save become utilities with slot-free follow-ups", () => {
    for (const Enricher of [SpellEnrichers.BanishToTheSpaceBetweenWorlds, SpellEnrichers.BloodWorm, SpellEnrichers.Infect, SpellEnrichers.GrievousWounds]) {
      const enricher = build(Enricher);
      expect(enricher.type).toBe("utility");
      expect(enricher.activity.data.target.affects.count).toBe("1");
      for (const activity of enricher.additionalActivities ?? []) expect(activity.build.noSpellslot).toBe(true);
    }
    expect(names(build(SpellEnrichers.BanishToTheSpaceBetweenWorlds))).toEqual(["Escape Check", "Failed Escape Damage"]);
    expect(build(SpellEnrichers.BanishToTheSpaceBetweenWorlds).additionalActivities[0].build.checkOverride.dc.calculation).toBe("spellcasting");
    expect(names(build(SpellEnrichers.BloodWorm))).toEqual(["Parasite Damage", "Attacker Healing", "Repeat Save"]);
    const infect = build(SpellEnrichers.Infect).additionalActivities[0];
    expect(infect.build.damageParts[0].scaling).toEqual({ mode: "half", number: 1, formula: "" });
    expect(infect.overrides.data.damage.onSave).toBe("half");
  });

  it("Blood Worm's AC5e bonus reads the effect's cast level", () => {
    const [change] = effect(build(SpellEnrichers.BloodWorm), "Blood Worm: Infected").ac5eChanges;
    expect(change.key).toBe("flags.automated-conditions-5e.grants.damage.bonus");
    expect(change.value).toContain("(spellLevel)d6[necrotic]");
    expect(build(SpellEnrichers.BloodWorm).additionalActivities[0].overrides.data.damage.critical.allow).toBe(true);
  });

  it("Caustic Grip attacks, restrains until the caster's next turn ends and escapes with a check", () => {
    const enricher = build(SpellEnrichers.CausticGrip);
    expect(enricher.activity.data.range.value).toBe("5");
    expect(names(enricher)).toEqual(["Grip Attack", "Escape Check", "Turn End Damage"]);
    expect(enricher.additionalActivities[1].init.type).toBe("check");
    const restrained = effect(enricher, "Caustic Grip: Restrained");
    expect(restrained.activitiesMatch).toEqual(["Cast", "Grip Attack"]);
    expect(restrained.options.expiry).toBe("sourceEnd");
    expect(enricher.additionalActivities[0].overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
  });

  it("Comet Shards adds the modifier and one target per comet", () => {
    const data = build(SpellEnrichers.CometShards).activity.data;
    expect(data.damage.parts[0]).toMatchObject({ number: 2, denomination: 4, bonus: "@mod" });
    expect(data.target.affects.count).toBe("2 + @item.level");
  });

  it("Controlled Mutation offers a plain and a contaminated effect per ability", () => {
    const enricher = build(SpellEnrichers.ControlledMutation);
    expect(enricher.activity.data.midiProperties.chooseEffects).toBe(true);
    expect(enricher.effects).toHaveLength(12);
    const strength = effect(enricher, "Controlled Mutation: Strength");
    expect(strength.changes.map((change: IActiveEffectChangeData) => change.key)).toContain("system.abilities.str.attack.roll.mode");
    const constitution = effect(enricher, "Controlled Mutation: Contaminated Constitution");
    expect(constitution.changes.filter((change: IActiveEffectChangeData) => change.key === "system.traits.dr.value")).toHaveLength(3);
    const wisdom = effect(enricher, "Controlled Mutation: Wisdom");
    expect(wisdom.changes.find((change: IActiveEffectChangeData) => change.key === "attack").conditions).toBeDefined();
    expect(effect(enricher, "Controlled Mutation: Contaminated Dexterity").ac5eChanges[0].value).toMatch(/^set=18;/);
    const strengthBoon = effect(enricher, "Controlled Mutation: Contaminated Strength").changes.find((change: IActiveEffectChangeData) => change.key === "damage");
    expect(strengthBoon).toMatchObject({ type: "dnd5e.bonus", value: "2d6[necrotic]" });
    expect(effect(enricher, "Controlled Mutation: Contaminated Strength").ac5eChanges).toEqual([]);
  });

  it("effects carry their saves, turn edges and levels", () => {
    expect(effect(build(SpellEnrichers.GrievousWounds), "Grievous Wounds").options.expiry).toBe("sourceEnd");
    expect(effect(build(SpellEnrichers.SepticShock), "Septic Shock: Exhaustion").statuses).toEqual(["Exhaustion:1"]);
    const siphon = build(SpellEnrichers.SiphonTime);
    expect(siphon.activity.data.target.affects.count).toBe("3");
    expect(names(siphon)).toEqual(["Action Save"]);
    expect(build(SpellEnrichers.StormOfContamination).activity.data.target.affects).toMatchObject({ count: "6", type: "creatureOrObject" });
    expect(names(build(SpellEnrichers.VileNecrosis))).toEqual(["Repeat Save"]);
    const weave = build(SpellEnrichers.WeaveTheElderSign);
    expect(weave.activity.data.damage.parts).toEqual([]);
    expect(names(weave)).toEqual(["Stupor Damage"]);
    expect(effect(weave, "Weave the Elder Sign: Blinded")).toMatchObject({ onSave: true, options: { expiry: "sourceEnd" } });
    expect(effect(weave, "Weave the Elder Sign: Stunned").daeSpecialDurations).toEqual(["isDamaged"]);
    expect(effect(build(SpellEnrichers.Infect), "Infect: Infected").midiChanges).toBeUndefined();
  });
});

describe("The Gunslinger Class spell pass (2026-11-26)", () => {
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("Antiballistics Field places a 40-foot emanation that hinders ranged weapon attacks inside it", () => {
    const enricher = build(SpellEnrichers.AntiballisticsField);
    expect(enricher.activity.data.target.template).toMatchObject({ type: "radius", size: "40" });
    expect(enricher.activity.data.behaviors[0]).toMatchObject({ type: "applyActiveEffect", config: { effects: ["Antiballistics Field"] } });
    const field = effect(enricher, "Antiballistics Field");
    expect(field.standalone).toBe(true);
    expect(field.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.disadvantage", value: "actionType.rwak" });
    expect(field.midiChanges[0]).toMatchObject({ key: "flags.midi-qol.grants.disadvantage.attack.rwak", value: "1" });
  });

  it("Ballistic Smite keeps the trigger on its bonus action", () => {
    expect(build(SpellEnrichers.BallisticSmite).activity.activationCondition).toMatch(/Ranged weapon/);
  });

  it("weapon enchantments target ranged weapons without making them magical", () => {
    for (const Enricher of [SpellEnrichers.ConcealedShot, SpellEnrichers.JethrosInstantReload]) {
      const enricher = build(Enricher);
      expect(enricher.type).toBe("enchant");
      expect(enricher.activity.data.restrictions.categories).toEqual(["simpleR", "martialR"]);
      expect(enricher.effects[0].magicalBonus.makeMagical).toBe(false);
    }
    const reload = build(SpellEnrichers.JethrosInstantReload).effects[0];
    expect(reload.changes.map((change: IActiveEffectChangeData) => change.value)).toEqual(["-lod", "-rel"]);
    expect(reload.options.durationSeconds).toBe(28800);
  });

  it("Conjure Cannonball's explosion is a slot-free save that rolls nothing of its own", () => {
    const enricher = build(SpellEnrichers.ConjureCannonball);
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.activity.data.target.affects.type).toBe("creatureOrObject");
    const [explosion] = enricher.additionalActivities;
    expect(explosion.init).toMatchObject({ name: "Explosion Save", type: "save" });
    expect(explosion.build).toMatchObject({ noSpellslot: true, onSave: "none" });
    expect(explosion.build.damageParts[0].custom).toEqual({ enabled: true, formula: "0" });
  });

  it("Jam Weapon marks the attacker until the weapon is fixed", () => {
    const jam = effect(build(SpellEnrichers.JamWeapon), "Jam Weapon: Malfunctioning Weapon");
    expect(jam.activityMatch).toBe("Cast");
    expect(jam.options.durationSeconds).toBeNull();
  });

  it("Perforating Shot rolls only the slot dice and takes the weapon damage by hand", () => {
    const data = build(SpellEnrichers.PerforatingShot).activity.data;
    expect(data.damage.onSave).toBe("half");
    expect(data.damage.parts[0]).toMatchObject({ custom: { enabled: true, formula: "0" }, scaling: { mode: "whole", formula: "1d8" }, types: ["force"] });
  });
});

describe("The Cthulhu by Torchlight spell pass (2026-11-27)", () => {
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);

  it("Cat's Spring rolls one claw part of a picked type and marks the target for the caster's next attack", () => {
    const enricher = build(SpellEnrichers.CatsSpring);
    const parts = enricher.activity.data.damage.parts;
    expect(parts).toHaveLength(1);
    expect(parts[0].types).toEqual(["slashing", "force"]);
    expect(enricher.activity.data.target.affects.type).toBe("creatureOrObject");
    const pounced = effect(enricher, "Cat's Spring: Pounced");
    expect(pounced.options.expiry).toBe("sourceEnd");
    expect(pounced.ac5eChanges[0].value).toBe("once; effectOriginTokenId === tokenId");
  });

  it("Clutch of Darkness rolls the running total and applies each threshold from its own activity", () => {
    const enricher = build(SpellEnrichers.ClutchOfDarkness);
    expect(enricher.activity.data.roll.formula).toBe("2d6");
    const turnStart = extra(enricher, "Turn Start Roll");
    expect(turnStart.build).toMatchObject({ noSpellslot: true, noeffect: true });
    expect(turnStart.overrides.data.roll.formula).toBe("2d6");
    for (const name of ["Total Above Strength", "Total Above Dexterity"]) {
      const threshold = extra(enricher, name);
      expect(threshold.build.noSpellslot).toBe(true);
      expect(threshold.overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
      expect(effect(enricher, `Clutch of Darkness: ${name}`).activityMatch).toBe(name);
    }
    expect(effect(enricher, "Clutch of Darkness").activityMatch).toBe("Cast");
    const dexterity = effect(enricher, "Clutch of Darkness: Total Above Dexterity");
    expect(dexterity.changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0.5" });
    expect(effect(enricher, "Clutch of Darkness: Total Above Strength").changes[0].key).toBe("system.abilities.str.attack.roll.mode");
  });

  it("Curse of the Putrid Husk lets midi pick one illusion", () => {
    expect(build(SpellEnrichers.CurseOfThePutridHusk).activity.data.midiProperties.chooseEffects).toBe(true);
  });

  it("Chant of Thoth's benefit is a slot-free use that a Short Rest restores", () => {
    const benefit = extra(build(SpellEnrichers.ChantOfThoth), "Use Benefit");
    expect(benefit.build.usesOverride).toMatchObject({ max: "1", recovery: [{ period: "sr" }] });
    expect(benefit.overrides.addActivityConsume).toBe(true);
  });

  it("Feline Chaos deals no damage on the cast and saves with Constitution when moving", () => {
    const enricher = build(SpellEnrichers.FelineChaos);
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(extra(enricher, "Movement Save").build.saveOverride.ability).toEqual(["con"]);
    expect(extra(enricher, "Repeat Save").build.saveOverride.ability).toEqual(["dex"]);
    const chaos = effect(enricher, "Feline Chaos");
    expect(chaos.changes.map((change: IActiveEffectChangeData) => change.key)).toEqual([
      ...["str", "dex", "con", "int", "wis", "cha"].map((ability) => `system.abilities.${ability}.check.roll.mode`),
      "system.rolls.attack.mode",
    ]);
    expect(effect(enricher, "Feline Chaos: Prone").options.durationSeconds).toBeNull();
    expect(chaos.midiChanges[0].value).toMatch(/saveAbility=dex/);
  });

  it("Feline Grace's Prone immunity holds only while not Incapacitated", () => {
    const enricher = build(SpellEnrichers.FelineGrace);
    const [immunity] = effect(enricher, "Feline Grace").changes;
    expect(immunity).toMatchObject({ key: "system.traits.ci.value", value: "prone" });
    expect(JSON.stringify(immunity.conditions)).toMatch(/incapacitated/);
    expect(extra(enricher, "Fall Reaction").overrides.data.roll.formula).toBe("5 * @details.level");
  });

  it("Fist of Yog-Sothoth deals full damage on a success", () => {
    expect(build(SpellEnrichers.FistOfYogSothoth).activity.data.damage.onSave).toBe("full");
  });

  it("Phantom Panther scales the pounce by 1d6 and frees the target with an Athletics check", () => {
    const enricher = build(SpellEnrichers.PhantomPanther);
    expect(enricher.activity.data.damage.parts[0]).toMatchObject({ number: 8, denomination: 6, scaling: { number: 1, formula: "" } });
    expect(extra(enricher, "Escape Check").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"] });
  });

  it("Red Sign fires its damage at the end of the caster's turns", () => {
    const enricher = build(SpellEnrichers.RedSign);
    expect(enricher.activity.data.target.template).toMatchObject({ type: "radius", size: "30" });
    expect(enricher.activity.data.behaviors[0].config).toMatchObject({ events: ["tokenTurnEnd"], ownerTurn: true });
    expect(extra(enricher, "Sign Damage").init.type).toBe("damage");
  });

  it("Shadowy Eruption casts each option as its own save", () => {
    const enricher = build(SpellEnrichers.ShadowyEruption);
    expect(enricher.activity.data.save.ability).toEqual(["dex"]);
    expect(enricher.activity.data.damage.parts[0].types).toEqual(["psychic"]);
    const tomb = extra(enricher, "Tomb of Shadows");
    expect(tomb.build.saveOverride.ability).toEqual(["con"]);
    expect(tomb.build.damageParts[0].types).toEqual(["necrotic"]);
    expect(effect(enricher, "Shadowy Eruption: Tomb of Shadows").changes[0]).toMatchObject({ key: "system.attributes.movement.bonus", value: "-20" });
  });

  it("Tide of Darkness grows its cube from the slot", () => {
    expect(build(SpellEnrichers.TideOfDarkness).activity.data.target.template.size).toBe("10 + 5 * @scaling.increase");
  });

  it("Umbral Tendril's Temporary Hit Points roll 0 for the damage to be entered", () => {
    const enricher = build(SpellEnrichers.UmbralTendril);
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    const temp = extra(enricher, "Temporary Hit Points");
    expect(temp.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" }, types: ["temphp"] });
  });

  it("Evil Eye grants the lower critical threshold under AC5e and midi", () => {
    const eye = effect(build(SpellEnrichers.EvilEye), "Evil Eye: Increased Critical Range");
    expect(eye.ac5eOnly).toBeUndefined();
    expect(eye.midiChanges[0]).toMatchObject({ key: "flags.midi-qol.grants.criticalThreshold", value: "19" });
  });

  it("Breath of the Deep silences the target", () => {
    expect(effect(build(SpellEnrichers.BreathOfTheDeep), "Breath of the Deep: Silenced").statuses).toEqual(["Silenced"]);
  });
});

describe("Abomination Vaults spell pass (2026-11-27)", () => {
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);

  it.each([
    ["DaydreamersCurse", "Daydreamer's Curse", "wis", ["system.skills.ins.roll.mode", "system.skills.prc.roll.mode"]],
    ["OutcastsCurse", "Outcast's Curse", "cha", ["system.abilities.cha.check.roll.mode"]],
    ["SagesCurse", "Sage's Curse", "int", ["arc", "his", "nat", "rel"].map((skill) => `system.skills.${skill}.roll.mode`)],
  ])("%s lasts until removed, with one repeat save", (key, name, ability, keys) => {
    const enricher = build((SpellEnrichers as any)[key]);
    const curse = effect(enricher, name);
    expect(curse.options.durationSeconds).toBeNull();
    expect(curse.changes.map((change: IActiveEffectChangeData) => change.key)).toEqual(keys);
    const repeat = extra(enricher, "Repeat Save");
    expect(repeat.build).toMatchObject({ noSpellslot: true, saveOverride: { ability: [ability] } });
  });

  it("Worm's Repast rolls the worms apart from the initial damage", () => {
    const enricher = build(SpellEnrichers.WormsRepast);
    const parts = enricher.activity.data.damage.parts;
    expect(parts).toHaveLength(1);
    expect(parts[0]).toMatchObject({ number: 4, denomination: 6, scaling: { number: 1 } });
    const turn = extra(enricher, "End of Turn Damage");
    expect(turn.build.damageParts[0]).toMatchObject({ number: 2, denomination: 6, scaling: { number: 1 } });
    expect(effect(enricher, "Worm's Repast").midiChanges[0].value).toMatch(/turn=end,damageRoll=\(@spellLevel\)d6/);
  });

  it("Awaken Portal's cast has no save and the rest risk rolls the reduction", () => {
    const enricher = build(SpellEnrichers.AwakenPortal);
    expect(enricher.type).toBe("utility");
    expect(enricher.activity.data.target.affects.type).toBe("object");
    const risk = extra(enricher, "Long Rest Risk");
    expect(risk.build.activationOverride.type).toBe("longRest");
    expect(risk.overrides.data.roll.formula).toBe("1d4");
  });

  it("Ectoplasmic Expulsion offers an opt-in for saves against the expelled effects", () => {
    const expulsion = effect(build(SpellEnrichers.EctoplasmicExpulsion), "Ectoplasmic Expulsion");
    expect(expulsion.activityMatch).toBe("Cast");
    expect(expulsion.ac5eChanges).toHaveLength(1);
    expect(expulsion.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value: "optin; name=Ectoplasmic Expulsion; description=A saving throw against an expelled spell or effect",
    });
  });

  it("Sage's Curse offers an opt-in for Intelligence checks outside the recall skills", () => {
    const [optin] = effect(build(SpellEnrichers.SagesCurse), "Sage's Curse").ac5eChanges;
    expect(optin.key).toBe("flags.automated-conditions-5e.check.disadvantage");
    expect(optin.value).toMatch(/^optin; .*; ability\.int && !\(skill\.arc \|\| skill\.his \|\| skill\.nat \|\| skill\.rel\)$/);
  });
});

describe("Grim Hollow: Player's Guide spell pass (2026-11-27)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name);
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);
  const DIE_NAMES = (name: string) => [6, 8, 10, 12].map((die) => `${name} (d${die})`);

  it("a blood magic save spends the Hit Point Dice of its size with the slot and rolls them", () => {
    const enricher = build(SpellEnrichers.BloodTide);
    expect(enricher.type).toBe("none");
    expect(names(enricher)).toEqual(DIE_NAMES("Cast Spell"));
    const d8 = extra(enricher, "Cast Spell (d8)");
    expect(d8.init.type).toBe("save");
    expect(d8.build).toMatchObject({ generateSave: true, onSave: "half", saveOverride: { ability: ["dex"] }, generateConsumption: true });
    expect(d8.build.damageParts[0]).toMatchObject({ number: 6, denomination: 8, bonus: "@mod", types: ["bludgeoning"], scaling: { mode: "whole", number: 1 } });
    expect(d8.build.consumptionOverride).toMatchObject({ spellSlot: true, targets: [{ type: "hitDice", target: "d8", value: "6", scaling: { mode: "amount", formula: "1" } }] });
    expect(effect(enricher, "Blood Tide: Prone").activitiesMatch).toEqual(DIE_NAMES("Cast Spell"));
  });

  it.each([
    ["BloodbaneRune", "Radiant Damage"],
    ["Consumption", "End of Turn Save"],
    ["SanguineFusillade", "Dart"],
    ["SanguinePoppet", "Detonate"],
    ["SenseLifeblood", "Extra Necrotic Damage"],
    ["SplatteringSmite", "Regain Hit Points"],
    ["ViscousSheath", "Retaliation"],
  ])("%s rolls the dice spent at the cast without spending or concentrating again", (key, name) => {
    const enricher = build((SpellEnrichers as any)[key]);
    for (const activityName of DIE_NAMES(name)) {
      const activity = extra(enricher, activityName);
      expect(activity.build).toMatchObject({ noSpellslot: true, generateConsumption: false, durationOverride: { units: "inst", concentration: false } });
      expect(activity.build.activationOverride.type).not.toBe("");
      expect(activity.overrides).toMatchObject({ noConsumeTargets: true, noSpellslot: true });
    }
  });

  it("Blood Rush rolls each spent die twice", () => {
    const d10 = extra(build(SpellEnrichers.BloodRush), "Cast Spell (d10)");
    expect(d10.build.healingPart).toMatchObject({ number: 2, denomination: 10, bonus: "@mod", scaling: { mode: "whole", number: 2 } });
    expect(d10.build.consumptionOverride.targets[0]).toMatchObject({ value: "1", scaling: { mode: "amount", formula: "1" } });
  });

  it("utility rolls of spent dice read the slot from roll data", () => {
    const wisp = extra(build(SpellEnrichers.BloodWisp), "Cast Spell (d6)");
    expect(wisp.build.rollOverride).toMatchObject({ name: "Wisp Hit Points", formula: "(2 + @scaling.increase)d6 + @mod" });
    const somnolence = extra(build(SpellEnrichers.Somnolence), "Cast Spell (d12)");
    expect(somnolence.build.rollOverride.formula).toBe("(1 + 2 * @scaling.increase)d12 + (2 + @scaling.increase)d12");
    expect(somnolence.build.consumptionOverride.targets[0]).toMatchObject({ value: "1", scaling: { mode: "amount", formula: "2" } });
    expect(extra(build(SpellEnrichers.CreepingDeath), "Cast Spell (d8)").build.rollOverride.formula).toBe("8d8");
  });

  it("Crimson Lash attacks with the best of Strength, Dexterity and the spell's casting modifier", () => {
    const lash = extra(build(SpellEnrichers.CrimsonLash), "Lash Attack (d12)");
    expect(lash.build.attackData).toMatchObject({ ability: "spellcasting", classification: "weapon" });
    expect(lash.build.attackData.bonus).toBe("max(0, @abilities.str.mod - @mod, @abilities.dex.mod - @mod)");
    expect(lash.build.damageParts[0]).toMatchObject({ number: 1, denomination: 12, bonus: "max(@mod, @abilities.str.mod, @abilities.dex.mod)", types: ["necrotic"] });
  });

  it.each([
    ["CurseOfConceitedObsession", "cha", [8, 10], [4, 6]],
    ["CurseOfCrushingSensation", "con", [8, 10], [4, 6]],
    ["CurseOfDamnedAging", "str", [6, 10], [2, 10]],
    ["CurseOfFastidiousPride", "int", [4, 10], [2, 10]],
    ["CurseOfFoulBlight", "cha", [7, 10], [3, 10]],
    ["CurseOfIllFatedFortune", "dex", [7, 10], [3, 10]],
    ["CurseOfInsatiableGreed", "wis", [6, 10], [4, 10]],
    ["CurseOfLostSentiment", "int", [6, 10], [3, 10]],
    ["CurseOfRavenousHunger", "con", [4, 10], [2, 10]],
    ["CurseOfUncontrollableWrath", "wis", [8, 10], [4, 10]],
  ])("%s splits the failed and successful save damage and stages the curse", (key, ability, fail, success) => {
    const enricher = build((SpellEnrichers as any)[key]);
    expect(enricher.type).toBe("save");
    expect(enricher.addAutoAdditionalActivities).toBe(false);
    expect(enricher.activity.data.save.ability).toEqual([ability]);
    expect(enricher.activity.data.damage).toMatchObject({ onSave: "none", parts: [{ number: fail[0], denomination: fail[1] }] });
    expect(extra(enricher, "Successful Save Damage").build.damageParts[0]).toMatchObject({ number: success[0], denomination: success[1] });
    const [curse] = enricher.effects;
    expect(curse.name).toBe(`${enricher.data.name}: Cursed`);
    expect(curse.activityMatch).toBe("Cast");
    expect(curse.options).toMatchObject({ durationSeconds: null, expiry: null });
    const stages = enricher.effects.filter((hint: IDDBEffectHint) => hint.activityMatch === "Curse Advances");
    expect(stages.map((hint: IDDBEffectHint) => hint.name)).toEqual([1, 2, 3].map((stage) => `Curse of ${key.replace(/^CurseOf/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace("Ill Fated", "Ill-Fated")}: Stage ${stage}`));
  });

  it("a curse's success effects ride on Successful Save Damage, and alternatives ask midi for one", () => {
    const aging = build(SpellEnrichers.CurseOfDamnedAging);
    const success = aging.effects.filter((hint: IDDBEffectHint) => hint.activityMatch === "Successful Save Damage");
    expect(success.map((hint: IDDBEffectHint) => hint.changes?.[0].value)).toEqual(["bludgeoning", "piercing", "slashing"]);
    expect(aging.effects.some((hint: IDDBEffectHint) => hint.onSave)).toBe(false);
    const damage = extra(aging, "Successful Save Damage");
    expect(damage.build.noeffect).toBe(false);
    expect(damage.overrides.data.midiProperties).toEqual({ chooseEffects: true });
    expect(extra(aging, "Curse Advances").overrides.data.midiProperties).toEqual({ chooseEffects: true });
    const sentiment = build(SpellEnrichers.CurseOfLostSentiment);
    expect(effect(sentiment, "Curse of Lost Sentiment: Stunned")).toMatchObject({ activityMatch: "Cast", options: { expiry: "targetEnd" } });
    expect(effect(sentiment, "Curse of Lost Sentiment: Incapacitated").activityMatch).toBe("Successful Save Damage");
    expect(extra(sentiment, "Successful Save Damage").overrides.data.midiProperties).toBeUndefined();
    expect(extra(build(SpellEnrichers.CurseOfFastidiousPride), "Successful Save Damage").build.noeffect).toBe(true);
    expect(effect(build(SpellEnrichers.CurseOfIllFatedFortune), "Curse of Ill-Fated Fortune: Bad Luck").daeSpecialDurations).toContain("isSave");
  });

  it("alternative effects ask midi for one", () => {
    expect(build(SpellEnrichers.PrimordialPower).activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(extra(build(SpellEnrichers.Somnolence), "Cast Spell (d8)").overrides.data.midiProperties).toEqual({ chooseEffects: true });
    expect(extra(build(SpellEnrichers.DarkSacrament), "Dark Blessing").overrides.data.midiProperties).toEqual({ chooseEffects: true });
    const perfection = build(SpellEnrichers.Perfection);
    expect(perfection.activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(perfection.effects).toHaveLength(6);
    for (const blessing of perfection.effects) {
      expect(blessing.changes.filter((change: IActiveEffectChangeData) => (/^system\.abilities\.\w+\.value$/).test(change.key))).toHaveLength(6);
    }
  });

  it("fixes DDB's save results", () => {
    expect(build(SpellEnrichers.DazingBlast).activity.data.damage.onSave).toBe("full");
    expect(build(SpellEnrichers.MeltingCurse).activity.data.damage).toMatchObject({ onSave: "none", parts: [{ number: 5, denomination: 8, scaling: { mode: "whole", number: 1 } }] });
    const maim = build(SpellEnrichers.PowerWordMaim);
    expect(maim.type).toBe("damage");
    expect(maim.activity.name).toBe("Cast (125 HP or Fewer)");
    expect(names(maim)).toEqual(["Cast (More Than 125 HP)", "Repeat Save"]);
    expect(effect(maim, "Power Word Maim: Speed 0").activityMatch).toBe("Cast (More Than 125 HP)");
    expect(build(SpellEnrichers.FlashFever).activity.data.damage).toEqual({ onSave: "none", parts: [] });
  });

  it("Thorn Armor and Arcane Aegis add their dice per slot level and leave retaliation to a situational bonus", () => {
    expect(build(SpellEnrichers.ThornArmor).activity.data.healing).toMatchObject({ number: 3, denomination: 6, types: ["temphp"], scaling: { mode: "whole", number: 2, formula: "" } });
    const aegis = build(SpellEnrichers.ArcaneAegis);
    expect(aegis.type).toBe("heal");
    expect(aegis.activity.data.healing).toMatchObject({ number: 2, denomination: 10, scaling: { number: 2 } });
    expect(extra(aegis, "Retaliation").build.damageParts[0]).toMatchObject({ types: ["force"], custom: { enabled: true, formula: "0" } });
  });

  it("Enspelled Armament enchants with one effect per slot level", () => {
    const effects = build(SpellEnrichers.EnspelledArmament).effects;
    expect(effects).toHaveLength(8);
    expect(effects[0].data.flags.ddbimporter.effectIdLevel).toEqual({ min: null, max: 2 });
    expect(effects[7].data.flags.ddbimporter.effectIdLevel).toEqual({ min: 9, max: null });
    expect(effects[3].changes.map((change: IActiveEffectChangeData) => change.value)).toContain("[[\"3d4[force]\", \"force\"]]");
    expect(effects[0].changes.map((change: IActiveEffectChangeData) => change.key)).not.toContain("system.damage.parts");
  });
});

describe("Heliana's Guide to Monster Hunting: Part 2 spell pass (2026-11-27)", () => {
  const names = (enricher: any) => enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => activity.init?.name ?? activity.overrides?.name);
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => (activity.init?.name ?? activity.overrides?.name) === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it.each([
    ["Eelskin", "Discharge"],
    ["FirthersShadow", "Ongoing Save"],
    ["HumperdinksHalitosis", "Lingering Fumes"],
    ["PeppermintPlate", "Hot Icing"],
    ["TentacleLash", "Lash"],
    ["FungalInfection", "Amanita Rotgut Damage"],
  ])("%s rolls its later damage on a slot-free %s", (key, name) => {
    const activity = extra(build((SpellEnrichers as any)[key]), name);
    expect(activity.build).toMatchObject({ noSpellslot: true, generateConsumption: false, durationOverride: { units: "inst", concentration: false } });
    expect(activity.overrides).toMatchObject({ noConsumeTargets: true, noSpellslot: true });
  });

  it("splits damage DDB rolled together into the cast and its follow-up", () => {
    const shadow = build(SpellEnrichers.FirthersShadow);
    expect(shadow.activity).toMatchObject({ removeDamageParts: true, damageParts: [{ number: 4, denomination: 10, types: ["psychic"] }] });
    expect(extra(shadow, "Ongoing Save").build.damageParts[0]).toMatchObject({ number: 4, denomination: 6, scaling: { mode: "whole", number: 1 } });
    const bends = build(SpellEnrichers.TheBends);
    expect(bends.activity.damageParts[0]).toMatchObject({ number: 5, denomination: 8 });
    expect(extra(bends, "Cast (Submerged)")).toMatchObject({ duplicate: true, overrides: { removeDamageParts: true, damageParts: [{ number: 5, denomination: 10 }] } });
    expect(effect(bends, "The Bends: Poisoned").activitiesMatch).toEqual(["Cast", "Cast (Submerged)"]);
  });

  it("Eelskin's extra damage grows every two slot levels and can crit", () => {
    const discharge = extra(build(SpellEnrichers.Eelskin), "Discharge");
    expect(discharge.build.damageParts[0]).toMatchObject({ number: 1, denomination: 8, types: ["lightning"], scaling: { mode: "half", number: 1 } });
    expect(discharge.overrides.allowCritical).toBe(true);
  });

  it("puts riders that need a Critical Hit or a failure by 5 on their own activities", () => {
    expect(effect(build(SpellEnrichers.Spark), "Spark: Blinded")).toMatchObject({ activityMatch: "Critical Hit", options: { expiry: "targetEnd" } });
    expect(effect(build(SpellEnrichers.SporeCloud), "Spore Cloud: Poisoned").activityMatch).toBe("Failed by 5 or More");
    const flare = effect(build(SpellEnrichers.Flare), "Flare: Glittering");
    expect(flare.activityMatch).toBe("Glittering Light");
    expect(flare.midiChanges[0].key).toBe("flags.midi-qol.grants.advantage.attack.all");
  });

  it("Fungal Infection offers one effect per fungus and leaves the one repeat save to Repeat Save", () => {
    const fungal = build(SpellEnrichers.FungalInfection);
    expect(fungal.type).toBe("save");
    expect(fungal.activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(fungal.effects).toHaveLength(6);
    for (const hint of fungal.effects) {
      expect(hint.midiChanges.some((change: IActiveEffectChangeData) => String(change.value).includes("saveAbility"))).toBe(false);
    }
    expect(effect(fungal, "Fungal Infection: Amanita Rotgut").midiChanges[0].value).toContain("damageRoll=(@spellLevel - 2)d6");
    expect(names(fungal)).toContain("Repeat Save");
  });

  it("joins the spell's concentration where a follow-up's effect lasts the spell", () => {
    const joins = (key: string, name: string) => extra(build((SpellEnrichers as any)[key]), name).overrides.data.flags?.ddbimporter?.joinConcentration;
    expect(joins("Inequality", "Favour")).toBe(true);
    expect(joins("Influenza", "Spread")).toBe(true);
    expect(joins("Protection", "Ward Triggers")).toBe(true);
    expect(joins("TotemArrows", "Change Spirit")).toBe(true);
    expect(joins("TotemArrows", "Snake Save")).toBe(true);
    expect(joins("TotemArrows", "Hogweed Save")).toBeUndefined();
    expect(joins("SugarRush", "Stomach Ache")).toBeUndefined();
  });

  it("keeps a chosen Prone off the save that offers it", () => {
    expect(effect(build(SpellEnrichers.TentacleLash), "Tentacle Lash: Prone").activityMatch).toBe("Knock Prone");
    expect(effect(build(SpellEnrichers.TotemArrows), "Totem Arrows: Prone").activityMatch).toBe("Elk Knock Prone");
  });

  it("scales target counts from the slot or the cantrip tier", () => {
    expect(build(SpellEnrichers.Flipperform).activity.data.target.affects.count).toBe("@item.level");
    expect(build(SpellEnrichers.SugarRush).activity.data.target.affects.count).toBe("@item.level - 1");
    expect(build(SpellEnrichers.Enrage).additionalActivities[0].build.targetOverride.affects.count).toBe("@item.level - 2");
    expect(build(SpellEnrichers.CantTrip).activity.data.target.affects.count).toBe("1 + @scaling.increase");
  });

  it("Smokescreen's cylinder steps through its tier sizes", () => {
    const template = build(SpellEnrichers.Smokescreen).activity.data.target.template;
    const evaluate = (formula: string, tier: number) => Function(`return ${formula.replaceAll("@scaling.increase", String(tier)).replaceAll("floor", "Math.floor")}`)();
    expect([0, 1, 2, 3].map((tier) => evaluate(template.size, tier))).toEqual([2.5, 7.5, 12.5, 20]);
    expect([0, 1, 2, 3].map((tier) => evaluate(template.height, tier))).toEqual([10, 15, 25, 40]);
  });

  it("Power Word Shield and Protection cover every damage type but psychic", () => {
    const shield = effect(build(SpellEnrichers.PowerWordShield), "Power Word Shield");
    const immunities = shield.changes.filter((change: IActiveEffectChangeData) => change.key === "system.traits.di.value").map((change: IActiveEffectChangeData) => change.value);
    expect(immunities).toHaveLength(12);
    expect(immunities).not.toContain("psychic");
    const warded = effect(build(SpellEnrichers.Protection), "Protection: Warded");
    expect(warded.activityMatch).toBe("Ward Triggers");
    expect(warded.changes.map((change: IActiveEffectChangeData) => change.value)).not.toContain("psychic");
    expect(effect(build(SpellEnrichers.Protection), "Protection: Warding Sigil").options.expiry).toBeNull();
  });

  it("Stalker's Eye has one effect per tier, each ended after one attack", () => {
    const effects = build(SpellEnrichers.StalkersEye).effects;
    expect(effects.map((hint: IDDBEffectHint) => hint.name)).toEqual(["Stalker's Eye: Advantage", "Stalker's Eye: Critical 19", "Stalker's Eye: Critical 18", "Stalker's Eye: Critical 17"]);
    expect(effects[2].changes.find((change: IActiveEffectChangeData) => change.key === "flags.dnd5e.spellCriticalThreshold").value).toBe("18");
    for (const hint of effects) expect(hint.daeSpecialDurations).toEqual(["1Attack"]);
  });

  it("Weavebend is the caster's own spellcasting check and Shackles of Pain a Charisma save", () => {
    const weavebend = build(SpellEnrichers.Weavebend);
    expect(weavebend.type).toBe("check");
    expect(weavebend.activity.data.check).toMatchObject({ ability: "spellcasting", dc: { calculation: "", formula: "" } });
    expect(build(SpellEnrichers.ShacklesOfPain).activity.data.save.ability).toEqual(["cha"]);
    expect(extra(build(SpellEnrichers.ShacklesOfPain), "Linked Damage").build.damageParts[0]).toMatchObject({ custom: { enabled: true, formula: "0" } });
  });

  it("Totem Arrows switches spirits and gives each its rider", () => {
    const totem = build(SpellEnrichers.TotemArrows);
    expect(names(totem)).toEqual(["Change Spirit", "Cat Damage", "Cat Damage (Advantage)", "Elk Save", "Elk Knock Prone", "Hogweed Save", "Psilocybin Save", "Roc Save", "Snake Save", "Spider Save", "Repeat Save"]);
    expect(effect(totem, "Totem Arrows: Hawk Spirit").activitiesMatch).toEqual(["Cast", "Change Spirit"]);
    expect(extra(totem, "Snake Save").build).toMatchObject({ onSave: "full", damageParts: [{ number: 1, denomination: 6, types: ["poison"] }] });
    expect(extra(totem, "Change Spirit").build.activationOverride.type).toBe("bonus");
  });
});

describe("Dr Dhrolin's Dictionary of Dinosaurs spell pass (2026-11-27)", () => {
  it("Evolution/Devolution offers one effect per change and clamps lowered speeds and senses at 0", () => {
    const enricher = build(SpellEnrichers.EvolutionDevolution);
    expect(enricher.activity.data.midiProperties).toEqual({ chooseEffects: true });
    expect(enricher.effects).toHaveLength(12);
    const slower = enricher.effects.find((hint: IDDBEffectHint) => hint.name === "Evolution/Devolution: Slower");
    expect(slower.changes).toEqual([
      expect.objectContaining({ key: "system.attributes.movement.speeds.walk", type: "subtract", value: "20", priority: 40 }),
      expect.objectContaining({ key: "system.attributes.movement.speeds.walk", type: "upgrade", value: "0", priority: 45 }),
    ]);
    const blurred = enricher.effects.find((hint: IDDBEffectHint) => hint.name === "Evolution/Devolution: Blurred Vision");
    expect(blurred.changes.map((change: IActiveEffectChangeData) => [change.key, change.value, change.priority])).toEqual([
      ["token.sight.range", "60", 50],
      ["token.detectionModes.lightPerception.range", "60", 50],
    ]);
    const parts = enricher.additionalActivities.map((activity: IDDBAdditionalActivity) => [activity.init?.name, activity.build?.healingPart ?? activity.build?.damageParts?.[0]]);
    expect(parts).toEqual([
      ["Hardier", expect.objectContaining({ number: 1, denomination: 4, bonus: "4", types: ["maximum"] })],
      ["Frailer", expect.objectContaining({ number: 1, denomination: 4, bonus: "4", types: ["maximum"] })],
    ]);
  });
});

describe("Northlands Worldbook spell pass (2026-11-27)", () => {
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => (activity.init?.name ?? activity.overrides?.name) === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);
  const evaluate = (formula: string, level: number) => Function(`return ${formula.replaceAll("@item.level", String(level)).replaceAll("floor", "Math.floor").replaceAll("min", "Math.min")}`)();
  const dice = (formula: string, level: number) => {
    const split = formula.indexOf(")d(");
    const faces = formula.slice(split + 2).replace(/ \+ @mod$/, "");
    return `${evaluate(formula.slice(0, split + 1), level)}d${evaluate(faces, level)}`;
  };

  it.each([
    ["FierySiege", "Extra Fire Damage"],
    ["Giantbane", "Extra Force Damage"],
    ["GiantsTeeth", "Crushing Teeth"],
    ["TalonsOfTheEagle", "Talon Attack"],
    ["HungryJawsOfFenris", "Bite"],
    ["SunRune", "Rune Triggers"],
    ["AwakenShipGuardian", "Guardian's Wrath"],
    ["StormMaidensEdge", "Extra Lightning Damage"],
  ])("%s's cast is a utility and %s spends no slot", (key, name) => {
    const enricher = build((SpellEnrichers as any)[key]);
    expect(enricher.type).toBe("utility");
    expect(enricher.activity.removeDamageParts).toBe(true);
    expect(extra(enricher, name).build).toMatchObject({ noSpellslot: true, generateConsumption: false, durationOverride: { units: "inst", concentration: false } });
  });

  it("steps Claws of the Bear and Giant's Teeth through their slot tables", () => {
    const claw = build(SpellEnrichers.ClawsOfTheBear).activity.damageParts[0].custom.formula;
    expect([4, 5, 6, 7, 8, 9].map((level) => dice(claw, level))).toEqual(["3d10", "4d10", "4d10", "5d10", "5d10", "6d8"]);
    const teeth = extra(build(SpellEnrichers.GiantsTeeth), "Crushing Teeth").build.damageParts[0].custom.formula;
    expect([3, 4, 5, 6, 7, 8, 9].map((level) => dice(teeth, level))).toEqual(["2d10", "2d10", "3d10", "3d10", "5d8", "5d8", "6d8"]);
    const storm = extra(build(SpellEnrichers.StormMaidensEdge), "Extra Lightning Damage").build.damageParts[0].custom.formula;
    expect([4, 5, 6, 7].map((level) => `${evaluate(storm.replace(/d8$/, ""), level)}d8`)).toEqual(["2d8", "3d8", "3d8", "4d8"]);
  });

  it("offers one effect per choice where the caster picks a damage type", () => {
    const fury = build(SpellEnrichers.AngrbodasFury);
    expect(fury.activity.data.midiProperties).toEqual({ chooseEffects: true });
    const fire = effect(fury, "Angrboda's Fury: Fire Vulnerability");
    expect(fire.changes).toEqual([
      expect.objectContaining({ key: "system.traits.dv.value", value: "fire" }),
      expect.objectContaining({ key: "system.traits.di.value", value: "-fire" }),
    ]);
    const beast = build(SpellEnrichers.BeastOfRagnarok);
    expect(beast.effects).toHaveLength(12);
    const thunder = effect(beast, "Beast of Ragnarok: 12. Thunder");
    const immune = thunder.changes.filter((change: IActiveEffectChangeData) => change.key === "system.traits.di.value").map((change: IActiveEffectChangeData) => change.value);
    expect(immune).toContain("cold");
    expect(immune).not.toContain("thunder");
    expect(build(SpellEnrichers.ProtectionRune).effects).toHaveLength(13);
  });

  it("puts riders that need a failure by 5 on their own activities", () => {
    expect(effect(build(SpellEnrichers.SkaldicScolding), "Skaldic Scolding: Stunned").activityMatch).toBe("Failed by 5 or More");
    expect(effect(build(SpellEnrichers.SkaldicScolding), "Skaldic Scolding: Incapacitated")).toMatchObject({ activityMatch: "Cast", options: { expiry: "sourceStart" } });
    expect(effect(build(SpellEnrichers.StormMaidensEdge), "Storm Maiden's Edge: Prone").activityMatch).toBe("Failed by 5 or More");
  });

  it("fixes DDB's damage shapes", () => {
    expect(build(SpellEnrichers.RepairHull).activity.data.healing).toMatchObject({ number: 4, denomination: 12, bonus: "@mod", types: ["healing"], scaling: { mode: "whole", number: 1 } });
    expect(build(SpellEnrichers.MurmursOfDoom).activity.data.damage.onSave).toBe("none");
    expect(build(SpellEnrichers.ShieldMaidensFavor).activity.data.roll.formula).toBe("(1 + @scaling.increase)d10 + @mod");
    const fist = build(SpellEnrichers.FistOfTheFrostJarl);
    expect(fist.activity.damageParts[0]).toMatchObject({ number: 4, denomination: 8, scaling: { mode: "whole", number: 1 } });
    expect(extra(fist, "Fist's Grip").build.damageParts[0]).toMatchObject({ number: 2, denomination: 8 });
    expect(extra(build(SpellEnrichers.AegirsBreath), "Cast (Submerged Target)").overrides.damageParts[0]).toMatchObject({ number: 1, denomination: 12 });
    expect(build(SpellEnrichers.Extinguish).activity.data.target.template.size).toBe("50 + 10 * @item.level");
  });

  it("joins the concentration where a follow-up's effect lasts the spell", () => {
    expect(extra(build(SpellEnrichers.InfectiousSkal), "Spread the Song").overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
    expect(extra(build(SpellEnrichers.HungryJawsOfFenris), "Swallow").overrides.data.flags.ddbimporter.joinConcentration).toBe(true);
  });

  it("Fist of the Frost Jarl fills its Line and grapples only the chosen creature", () => {
    const fist = build(SpellEnrichers.FistOfTheFrostJarl);
    expect(fist.activity.data.target.template).toEqual({ type: "line", size: "120", width: "5", units: "ft" });
    expect(effect(fist, "Fist of the Frost Jarl: Grappled").activityMatch).toBe("Seize");
    expect(effect(build(SpellEnrichers.Coldheart), "Coldheart: Exhaustion")).toMatchObject({ activityMatch: "Cast", statuses: ["Exhaustion:1"] });
  });

  it("keeps DDB's Study Check apart from Bragi's cast", () => {
    const bragi = build(SpellEnrichers.BragisTheatricalFall);
    expect(bragi.activity.primaryOnly).toBe(true);
    expect(effect(bragi, "Bragi's Theatrical Fall: Invisible").activityMatch).toBe("Cast");
  });
});

describe("Steinhardt's Guide to the Eldritch Hunt Player Pack spell pass (2026-11-27)", () => {
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("moves damage DDB put on the wrong activity", () => {
    const cannon = build(SpellEnrichers.ArmCannon);
    expect(cannon.activity.damageParts[0]).toMatchObject({ number: 4, denomination: 8, types: ["piercing"], scaling: { mode: "whole", number: 1 } });
    expect(cannon.addAutoAdditionalActivities).toBe(false);
    expect(effect(cannon, "Arm Cannon: Impaled")).toMatchObject({ activityMatch: "Impaled", options: { expiry: "targetEnd" } });
    const ambush = build(SpellEnrichers.BlindAmbush);
    expect(ambush.type).toBe("utility");
    expect(extra(ambush, "Maw Erupts").build.damageParts[0]).toMatchObject({ number: 2, denomination: 10, scaling: { mode: "whole", number: 1 } });
    expect(effect(ambush, "Blind Ambush: Prone").activityMatch).toBe("Knock Prone");
    expect(extra(build(SpellEnrichers.MaidenOfBones), "Bone Spikes").build.damageParts[0]).toMatchObject({ number: 3, denomination: 6 });
    expect(build(SpellEnrichers.MaidenOfBones).activity.removeDamageParts).toBe(true);
  });

  it("splits the follow-up damage from the cast", () => {
    expect(extra(build(SpellEnrichers.BrittleBoneThrow), "Redirected Shard").build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, scaling: { mode: "whole", number: 1 } });
    const impalement = build(SpellEnrichers.OsseousImpalement);
    expect(impalement.activity.data.damage.onSave).toBe("none");
    expect(impalement.activity.data.target.affects.count).toBe("4");
    expect(extra(impalement, "Break Free").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"] });
    expect(extra(build(SpellEnrichers.FracturedShell), "Spiked Retaliation").build.damageParts[0]).toMatchObject({ number: 2, denomination: 4 });
  });

  it("fixes DDB's save results", () => {
    expect(build(SpellEnrichers.GravitySpike).activity.data.damage.onSave).toBe("half");
    expect(build(SpellEnrichers.PhalangealShot).activity.data).toMatchObject({ damage: { onSave: "none" }, target: { template: { type: "line", size: "30", width: "1" } } });
  });

  it("offers every damage type for the weapon's damage", () => {
    expect(build(SpellEnrichers.SpectralFury).activity.damageParts[0]).toMatchObject({ number: 4, denomination: 8, scaling: { mode: "whole", number: 2 } });
    expect(build(SpellEnrichers.SpectralSlash).activity.damageParts[0].types).toHaveLength(13);
  });

  it("Dread Scarecrow's fear holds the creature Prone at Speed 0", () => {
    const fear = effect(build(SpellEnrichers.DreadScarecrow), "Dread Scarecrow: Frightened");
    expect(fear.statuses).toEqual(["Frightened", "Prone"]);
    expect(fear.changes[0]).toMatchObject({ key: "system.attributes.movement.multiplier", value: "0" });
    expect(JSON.parse(fear.data.system.conditions)).toEqual({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "frightened" } });
  });
});

describe("Valda's Spire of Secrets: Player Pack 2 spell pass (2026-11-27)", () => {
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("enchants the weapon for the blade cantrips, as True Strike does", () => {
    for (const [key, type] of [["BurningBlade", "fire"], ["FrigidBlade", "cold"]] as const) {
      const enricher = build((SpellEnrichers as any)[key]);
      expect(enricher.type).toBe("enchant");
      expect(enricher.activity.data.restrictions.categories).toEqual(["simpleM", "martialM"]);
      const changes = enricher.effects[0].changes.map((change: IActiveEffectChangeData) => [change.key, change.value]);
      expect(changes).toContainEqual(["system.damage.base.types", type]);
      expect(changes).toContainEqual(["activities[attack].attack.ability", "spellcasting"]);
    }
    const step = build(SpellEnrichers.FrigidBlade).effects[0].changes.find((change: IActiveEffectChangeData) => change.key === "system.damage.base.denomination");
    expect(step).toMatchObject({ value: "2<=12" });
    expect(JSON.parse(step.conditions)).toEqual({ k: "item.damage.base.number", o: "exact", v: 1 });
    expect(build(SpellEnrichers.BurningBlade).effects[0].originReplacement).toBe(true);
  });

  it("Elegant Flair is a d20 minimum rule for Charisma rolls", () => {
    const flair = effect(build(SpellEnrichers.MandysMarvelousDress), "Mandy's Marvelous Dress").changes[0];
    expect(flair).toMatchObject({ key: "d20", type: "dnd5e.minimum", value: "10" });
    expect(JSON.parse(flair.conditions)).toEqual({ k: "roll.ability", o: "exact", v: "cha" });
  });

  it("moves damage DDB put on the cast to the later trigger", () => {
    for (const [key, name, ability, number, denomination] of [["ProtectThreshold", "Eldritch Guardian", "wis", 4, 6], ["SwordOfJudgment", "Falling Sword", "dex", 4, 8]] as const) {
      const enricher = build((SpellEnrichers as any)[key]);
      expect(enricher.type).toBe("utility");
      const follow = extra(enricher, name);
      expect(follow.build).toMatchObject({ noSpellslot: true, saveOverride: { ability: [ability] }, onSave: "half" });
      expect(follow.build.damageParts[0]).toMatchObject({ number, denomination, scaling: { mode: "whole", number: 1 } });
    }
  });

  it("keeps the caster's choices and the riders on their own activities", () => {
    expect(effect(build(SpellEnrichers.Blunder), "Blunder: Prone").activityMatch).toBe("Prat Fall");
    expect(effect(build(SpellEnrichers.RocksFall), "Rocks Fall: Buried")).toMatchObject({ statuses: ["Prone", "Restrained"], activityMatch: "Cast" });
    expect(extra(build(SpellEnrichers.RocksFall), "Dig Free").build.checkOverride).toMatchObject({ ability: "str", associated: ["ath"] });
    expect(extra(build(SpellEnrichers.FlawedReconstruction), "Imperfect Mending").build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["maximum"], scaling: { mode: "whole", number: 1 } });
    expect(build(SpellEnrichers.MandysMarvelousDress).type).toBe("utility");
  });

  it("Transient Bulwark's -10 is a one-time grants bonus", () => {
    const bulwark = effect(build(SpellEnrichers.TransientBulwark), "Transient Bulwark");
    expect(bulwark.daeSpecialDurations).toEqual(["isAttacked"]);
    expect(bulwark.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.grants.attack.bonus", value: "bonus=-10; once" });
  });
});

describe("World of Warcraft spell pass (2026-11-27)", () => {
  const extra = (enricher: any, name: string) => enricher.additionalActivities.find((activity: IDDBAdditionalActivity) => activity.init?.name === name);
  const effect = (enricher: any, name: string) => enricher.effects.find((hint: IDDBEffectHint) => hint.name === name);

  it("sets the traps at the cast and fires them as slot-free saves", () => {
    const explosive = build(SpellEnrichers.ExplosiveTrap);
    expect(explosive.type).toBe("utility");
    const explosion = extra(explosive, "Explosion");
    expect(explosion.build).toMatchObject({ noSpellslot: true, onSave: "none", saveOverride: { ability: ["dex"] } });
    expect(explosion.build.damageParts[0]).toMatchObject({ number: 8, denomination: 6, types: ["fire"] });
    expect(explosion.build.targetOverride.template).toMatchObject({ type: "sphere", size: "20" });
    const freezing = build(SpellEnrichers.FreezingTrap);
    expect(extra(freezing, "Frost Burst").build.saveOverride.ability).toEqual(["con"]);
    expect(effect(freezing, "Freezing Trap: Frozen")).toMatchObject({ activityMatch: "Frost Burst", statuses: ["Restrained"], daeSpecialDurations: ["isDamaged"] });
  });

  it("heals at the end of the caster's turns from Emerald Blossom's bulb", () => {
    const blossom = build(SpellEnrichers.EmeraldBlossom);
    expect(blossom.type).toBe("utility");
    const healing = extra(blossom, "Blossom Healing");
    expect(healing.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "5" }, types: ["healing"] });
    expect(healing.build.targetOverride.template).toMatchObject({ type: "radius", size: "10", stationary: true });
  });

  it("Entropic Embrace passes concentration saves under AC5e and rolls Touch of the Void without a slot", () => {
    const embrace = build(SpellEnrichers.EntropicEmbrace);
    const hint = effect(embrace, "Entropic Embrace");
    expect(hint.options.expiry).toBeNull();
    expect(hint.ac5eChanges[0]).toMatchObject({ key: "flags.automated-conditions-5e.concentration.success", value: "1" });
    expect(extra(embrace, "Touch of the Void Damage").overrides.allowCritical).toBe(true);
    expect(extra(embrace, "Touch of the Void Damage").build.damageParts[0]).toMatchObject({ number: 1, denomination: 4, types: ["necrotic"], scaling: { mode: "whole", number: 1 } });
    expect(extra(embrace, "Touch of the Void Healing").build.healingPart).toMatchObject({ number: 1, denomination: 4, scaling: { mode: "whole", number: 1 } });
  });

  it("Eye Beam repeats the burst as a slot-free Magic action", () => {
    const burst = build(SpellEnrichers.EyeBeam).additionalActivities[0];
    expect(burst).toMatchObject({ duplicate: true, overrides: { name: "Fel Burst", noSpellslot: true, data: { activation: { type: "action" } } } });
  });

  it("Living Flame casts either option at more targets from higher slots", () => {
    const flame = build(SpellEnrichers.LivingFlame);
    expect(flame.activity.name).toBe("Searing Flames");
    expect(flame.activity.data.target.affects.count).toBe("1 + floor((@item.level - 1) / 2)");
    const heal = extra(flame, "Healing Flames");
    expect(heal.build.healingPart).toMatchObject({ number: 2, denomination: 6 });
    expect(heal.build.targetOverride.affects.count).toBe("1 + floor((@item.level - 1) / 2)");
  });
});

describe("Companion stat block pass (2026-11-27)", () => {
  it("Fleshcrawl's save spends the slot and the summon follows without one", () => {
    const fleshcrawl = build(SpellEnrichers.Fleshcrawl);
    expect(fleshcrawl.activity).toMatchObject({
      name: "Animate Flayed Skin",
      noSpellslot: true,
      data: { activation: { type: "special" }, flags: { ddbimporter: { joinConcentration: true } } },
    });
    const cast = fleshcrawl.additionalActivities[0];
    expect(cast.init).toMatchObject({ name: "Cast", type: "save" });
    expect(cast.build).toMatchObject({ onSave: "half", saveOverride: { ability: ["con"] } });
    expect(cast.build.damageParts[0]).toMatchObject({ number: 8, denomination: 10, types: ["necrotic"] });
    expect(cast.build.noSpellslot).toBeUndefined();
  });
});

describe("Slot-free follow-up helpers (2026-11-28)", () => {
  /** The spell activity build ignores these overrides unless their generate flag is on. */
  const OVERRIDE_FLAGS: Record<string, string> = {
    targetOverride: "generateTarget",
    rangeOverride: "generateRange",
    durationOverride: "generateDuration",
  };
  // Hail of Thorns passes a duration override that only its 2014 branch generates
  const RULESET_GATED = new Set(["HailOfThorns 2024 durationOverride"]);
  // enrichers whose additional activities read real spell or character data the stub lacks
  const NEEDS_REAL_DATA: string[] = [];

  it("never passes a target, range or duration override that the build would ignore", () => {
    const ignored: string[] = [];
    const failed: string[] = [];
    let checked = 0;
    for (const [name, Enricher] of Object.entries(SpellEnrichers)) {
      if (typeof Enricher !== "function") continue;
      for (const is2014 of [true, false]) {
        const label = `${name} ${is2014 ? "2014" : "2024"}`;
        let activities: any[];
        try {
          activities = build(Enricher as TEnricher, { is2014 }).additionalActivities ?? [];
        } catch {
          failed.push(label);
          continue;
        }
        checked += 1;
        for (const activity of activities) {
          for (const [override, flag] of Object.entries(OVERRIDE_FLAGS)) {
            if (RULESET_GATED.has(`${label} ${override}`)) continue;
            if (activity?.build?.[override] && activity.build[flag] !== true) {
              ignored.push(`${label} ${activity.init?.name}: ${override}`);
            }
          }
        }
      }
    }
    // an enricher that starts throwing on the stub would otherwise drop out of the sweep unseen
    expect(failed).toEqual(NEEDS_REAL_DATA);
    expect(checked).toBeGreaterThan(1000);
    expect(ignored).toEqual([]);
  });

  it.each([
    ["MortalTerror", ["Terror Damage", "Hasty Movement"]],
    ["Provoke", ["Reaction Strike Damage"]],
  ])("%s's follow-ups do not begin a second concentration", (name, activityNames) => {
    const activities = build((SpellEnrichers as Record<string, TEnricher>)[name]).additionalActivities;
    for (const activityName of activityNames) {
      const activity = activities.find((entry: any) => entry.init.name === activityName);
      expect(activity.build).toMatchObject({
        generateDuration: true,
        durationOverride: { units: "inst", concentration: false },
        noSpellslot: true,
      });
    }
  });

  it("Disguise Self's Study Check takes its own self target, any range and instant duration", () => {
    const [study] = build(SpellEnrichers.DisguiseSelf).additionalActivities;
    expect(study.build).toMatchObject({
      generateTarget: true,
      targetOverride: { affects: { type: "self" } },
      generateRange: true,
      rangeOverride: { units: "any" },
      generateDuration: true,
      durationOverride: { units: "inst" },
    });
    expect(study.overrides).toMatchObject({ noConsumeTargets: true });
  });

  it("repeat saves apply nothing and spend no slot", () => {
    for (const Enricher of [SpellEnrichers.FesteringBlast, SpellEnrichers.PowerWordPain]) {
      const save = build(Enricher).additionalActivities.find((entry: any) => entry.init.type === "save");
      expect(save.build).toMatchObject({ noeffect: true, generateSave: true, noSpellslot: true, saveOverride: { ability: ["con"] } });
      expect(save.overrides).toMatchObject({ noSpellslot: true, noConsumeTargets: true });
    }
  });
});

describe("WallOfLight", () => {
  it("blinds from the placing save only, for a minute, and repeats the save to end it", () => {
    const wall = build(SpellEnrichers.WallOfLight, { is2014: true });
    expect(wall.clearAutoEffects).toBe(true);
    expect(wall.effects).toEqual([expect.objectContaining({
      name: "Wall of Light: Blinded",
      statuses: ["blinded"],
      activityMatch: "Place Wall",
      options: { durationSeconds: 60 },
    })]);
    const [turnEnd, beam, save] = wall.additionalActivities;
    expect(turnEnd.build.noeffect).toBe(true);
    expect(beam.build).toMatchObject({ noeffect: true, activationOverride: { type: "action", value: 1 }, rangeOverride: { units: "spec" } });
    expect(save.init).toMatchObject({ name: "Repeat Save", type: "save" });
    expect(save.build.saveOverride.ability).toEqual(["con"]);
  });
});

describe("DetectThoughts", () => {
  it("casts as Probe Deeper or Sense Thoughts, each spending the slot as the official spell", () => {
    const [sense] = build(SpellEnrichers.DetectThoughts).additionalActivities;
    expect(sense.init).toMatchObject({ name: "Sense Thoughts", type: "utility" });
    expect(sense.build.generateConsumption).toBe(true);
    expect(sense.build.noSpellslot).toBeUndefined();
    expect(sense.overrides?.noConsumeTargets).toBeUndefined();
    expect(sense.build.durationOverride).toBeUndefined();
    // it casts at the spell's activation, so a potion's Bonus Action reaches it
    expect(sense.build.activationOverride).toBeUndefined();
    expect(build(SpellEnrichers.DetectThoughts).activity.noSpellslot).toBeUndefined();
  });

  it("casts the 2014 printing to read thoughts or detect presence, with Probe Deeper free while it lasts", () => {
    const legacy = build(SpellEnrichers.DetectThoughts, { is2014: true });
    expect(legacy.activity).toMatchObject({ name: "Probe Deeper", noSpellslot: true, noConsumeTargets: true, data: { duration: { units: "inst" } } });
    const casts = legacy.additionalActivities;
    expect(casts.map((a: any) => a.init.name)).toEqual(["Cast", "Detect Presence"]);
    expect(casts.every((a: any) => a.build.generateConsumption === true && a.build.noSpellslot === undefined)).toBe(true);
    // the casts carry the spell's effects (vision-5e's detection), the free follow-up none
    expect(casts.every((a: any) => !a.build.noeffect)).toBe(true);
    expect(legacy.activity.noeffect).toBe(true);
    // the official 2014 order: Cast, Probe Deeper, Detect Presence
    expect([casts[0].overrides.data.sort, legacy.activity.data.sort, casts[1].overrides.data.sort]).toEqual([100000, 200000, 300000]);
  });
});

describe("spell loop-back fixes, set 2 (2026-12-08)", () => {
  it("leaves Control Weather on the spell's own range, so an item cast can set one", () => {
    const enricher = build(SpellEnrichers.ControlWeather);
    expect(enricher.activity.data?.range).toBeUndefined();
    expect(enricher.override?.data?.["system.range"]).toBeUndefined();
  });

  it("leaves the spell's own range to the activities that repeated it", () => {
    for (const name of ["DimensionDoor", "PacifyMonster", "SongOfTheShieldWall", "StellarBodies"] as const) {
      expect(build(SpellEnrichers[name]).activity.data?.range, name).toBeUndefined();
    }
    const shadowStep = build(SpellEnrichers.ShadowStep).additionalActivities[0];
    expect(shadowStep.build.rangeOverride).toBeUndefined();
    const barbs = build(SpellEnrichers.SilveryBarbs).additionalActivities.find((a: any) => a.init.name === "Ally Advantage");
    expect(barbs.build.rangeOverride).toBeUndefined();
    expect(barbs.build.activationOverride.condition).toContain("within range");
  });
});
