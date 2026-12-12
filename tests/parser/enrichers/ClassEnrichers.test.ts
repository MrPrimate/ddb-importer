/**
 * A cross-section of the branchier class enrichers, one or two per class.
 *
 * These target the conditional paths - `is2014`, `isAction`, subclass, chosen
 * option, level band - which the audit harness structurally cannot reach: a
 * capture exercises exactly the configuration it was taken from, so the other
 * side of every branch is invisible to it. The audit is also skipped entirely
 * in CI (its fixtures are a private submodule), which makes these the only
 * enricher assertions that run on a PR.
 *
 * These assert the enricher's *hints* - the getters a DDBFeature consumes -
 * not the built document. Whether a hint produces a working activity is a live
 * Foundry import question; whether the right hint is produced for the right
 * configuration is this file's job.
 *
 * No vi.mock preamble: DDBEnricherData and the enricher effects modules import
 * leaf modules directly, so the enricher tree loads first without re-entering
 * itself (pinned by tests/smoke/enricherFirstLoad.test.ts).
 */
import * as ClassEnrichers from "../../../src/parser/enrichers/class/_module";
import SoulOfTheStormGiant from "../../../src/parser/enrichers/feat/SoulOfTheStormGiant";
import * as GenericEnrichers from "../../../src/parser/enrichers/generic/_module";
import Utils from "../../../src/lib/Utils";
import { SWARM_FORMS_ACTIVITIES } from "../../../src/parser/companions/types/FindFamiliar";
import { makeDdbClass, makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs, setDnd5e61Features } from "../../_fixtures/ddb/stubs";
import { withSystemVersion } from "../../_fixtures/systemVersion";

beforeAll(() => {
  // ChangeHelper's advantage/disadvantage getters read CONFIG.Dice.D20Roll.ADV_MODE
  installActivityConfigStubs();
});
type TEnricher = new (options: any) => any;

function build(Enricher: TEnricher, options: Parameters<typeof makeEnricherData>[1] = {}): any {
  return makeEnricherData(Enricher, options);
}

/** Most branches key off ddbParser.originalName rather than the enricher's own name. */
function named(Enricher: TEnricher, originalName: string, options: Record<string, any> = {}): any {
  return build(Enricher, { name: originalName, ddbParser: { originalName }, ...options });
}

describe("feat SoulOfTheStormGiant", () => {
  const Enricher = SoulOfTheStormGiant;
  const names = ["Aura Save (Strength DC)", "Aura Save (Wisdom DC)", "Aura Save (Charisma DC)"];

  it("emits one save activity per ability when the ASI choice is unknown (muncher)", () => {
    const e = build(Enricher);
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(names);
    expect(e.additionalActivities.map((a: any) => a.build.saveOverride.dc.calculation)).toEqual(["str", "wis", "cha"]);
    // every variant saves with Strength; only the DC ability differs
    for (const a of e.additionalActivities) expect(a.build.saveOverride.ability).toEqual(["str"]);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    // prefix-resolves whichever variant the user keeps
    expect(macro.config.args).toEqual({ activityName: "Aura Save" });
    expect(macro.config.excludeSelf).toBe(true);
    expect(e.effects[1].activitiesMatch).toEqual(names);
  });

  it("emits a singular save keyed to the chosen ability on character imports", () => {
    const e = build(Enricher, { ddbParser: { _chosen: [{ label: "Wisdom" }] } });
    expect(e.additionalActivities).toHaveLength(1);
    expect(e.additionalActivities[0].init.name).toBe("Aura Save");
    expect(e.additionalActivities[0].build.saveOverride.dc.calculation).toBe("wis");
    expect(e.effects[1].activitiesMatch).toEqual(["Aura Save"]);
  });
});

describe("warlock CloakOfFlies", () => {
  it("activates a 5 ft aura whose region damages other creatures at turn start", () => {
    const e = build(ClassEnrichers.Warlock.CloakOfFlies);
    expect(e.type).toBe("utility");
    expect(e.activity.name).toBe("Activate Aura");
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "5" });
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenTurnStart"]);
    // "any OTHER creature" - the warlock is excluded from their own aura
    expect(macro.config.excludeSelf).toBe(true);
    expect(macro.config.args).toEqual({ activityName: "Aura Damage" });
    const [damage] = e.additionalActivities;
    expect(damage.init).toEqual({ name: "Aura Damage", type: "damage" });
    expect(damage.build.damageParts[0].custom).toEqual({ enabled: true, formula: "max(0, @abilities.cha.mod)" });
    expect(damage.build.generateConsumption).toBe(false);
    const [effect] = e.effects;
    expect(effect.activityMatch).toBe("Activate Aura");
    expect(effect.changes).toEqual([
      expect.objectContaining({ key: "system.skills.itm.roll.mode", type: "add", value: "1" }),
    ]);
  });
});

describe("artificer FlashOfGenius", () => {
  it("is a reaction roll on the action and inert on the feature", () => {
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { isAction: true }).type).toBe("utility");
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { isAction: false }).type).toBe("none");
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { isAction: true }).activity.data.roll.formula)
      .toBe("max(@abilities.int.mod,1)");
    // the feature carries no activity of its own, so it must not carry a roll either
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { isAction: false }).activity).toEqual({});
  });

  it("only rewrites recovery for 2024 muncher imports", () => {
    const args = { isAction: true, ddbParser: { isMuncher: true } };
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { ...args, is2014: true }).override).toEqual({});
    // a character import keeps whatever DDB reported, so the override must stay empty
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, { isAction: true }).override).toEqual({});
    expect(build(ClassEnrichers.Artificer.FlashOfGenius, args).override.uses.recovery)
      .toEqual([{ period: "lr", type: "recoverAll", formula: undefined }]);
  });
});

describe("barbarian Rage", () => {
  it("marks the raging actor with AC5e's raging status, which weapon rule conditions test", () => {
    const [rage] = build(ClassEnrichers.Barbarian.Rage).effects;
    expect(rage.data.statuses).toEqual(["raging"]);
  });
});

describe("barbarian FormOfTheBeastWeapons", () => {
  const Enricher = ClassEnrichers.Barbarian.FormOfTheBeastWeapons;

  it.each([
    ["Form of the Beast: Tail", "Tail Attack"],
    ["Form of the Beast: Claw", "Claw Attack"],
    ["Form of the Beast: Bite", "Bite Attack"],
    ["Form of the Beast: Tail (reaction)", "Tail (reaction)"],
  ])("names the %s activity %s", (originalName, activityName) => {
    expect(named(Enricher, originalName).activity.name).toBe(activityName);
  });

  it("gives the tail 10 ft reach and leaves the others at default", () => {
    expect(named(Enricher, "Form of the Beast: Tail").activity.data.range).toEqual({ value: 10, units: "ft" });
    expect(named(Enricher, "Form of the Beast: Claw").activity.data).toBeUndefined();
  });

  it("only the reaction tail suppresses the default activity type", () => {
    expect(named(Enricher, "Form of the Beast: Tail (reaction)").type).toBe("utility");
    expect(named(Enricher, "Form of the Beast: Tail").type).toBeNull();
  });

  it("adds the proficiency heal only to the bite", () => {
    const bite = named(Enricher, "Form of the Beast: Bite").additionalActivities;
    expect(bite).toHaveLength(1);
    expect(bite[0].init.name).toBe("Bite (Healing Bonus - 1/your turn)");
    expect(bite[0].build.healingPart.custom.formula).toBe("@prof");
    expect(named(Enricher, "Form of the Beast: Claw").additionalActivities).toEqual([]);
  });

  it("adds the rolled-d8 AC effects to both tail variants only", () => {
    // ac.bonus resolves dice to 0, so one effect per d8 result is applied after the reaction's roll
    const tail = named(Enricher, "Form of the Beast: Tail").effects;
    expect(tail.map((effect: IDDBEffectHint) => effect.name)).toEqual(Array.from({ length: 8 }, (_, i) => `Form of the Beast: Tail AC +${i + 1}`));
    expect(tail[7].changes?.[0].value).toBe("8");
    expect(named(Enricher, "Form of the Beast: Tail (reaction)").effects).toHaveLength(8);
    expect(named(Enricher, "Form of the Beast: Tail (reaction)").activity.data.roll.formula).toBe("1d8");
    expect(named(Enricher, "Form of the Beast: Bite").effects).toEqual([]);
  });

  it("makes the weapon magical only once Bestial Soul is known", () => {
    const withoutFeature = named(Enricher, "Form of the Beast: Claw", {
      data: { system: { properties: ["fin"] } },
    });
    expect(withoutFeature.override.data["system.properties"]).toEqual(["fin"]);

    const withFeature = named(Enricher, "Form of the Beast: Claw", {
      data: { system: { properties: ["fin"] } },
      character: {
        classes: [{
          level: 6,
          definition: { name: "Barbarian" },
          subclassDefinition: null,
          classFeatures: [{ definition: { name: "Bestial Soul", requiredLevel: 6 } }],
        }],
      },
    });
    expect(withFeature.override.data["system.properties"]).toContain("mgc");
  });
});

describe("bard BragisRuneOfSpeech", () => {
  const Enricher = ClassEnrichers.Bard.BragisRuneOfSpeech;

  it("puts the save on the action and the other two modes on the feature", () => {
    const action = build(Enricher, { isAction: true });
    expect(action.type).toBe("save");
    expect(action.activity.name).toBe("Scorn");
    expect(action.additionalActivities).toEqual([]);

    const feature = build(Enricher, { isAction: false });
    expect(feature.type).toBe("none");
    expect(feature.additionalActivities.map((a: any) => a.init.name)).toEqual(["Eloquence", "Vitality"]);
  });

  it("spends Bardic Inspiration from its own item in every mode", () => {
    expect(build(Enricher, { isAction: true }).activity.itemConsumeTargetName).toBe("Bardic Inspiration");
    for (const activity of build(Enricher, { isAction: false }).additionalActivities) {
      expect(activity.overrides.itemConsumeTargetName).toBe("Bardic Inspiration");
    }
  });

  it("attaches the disadvantage effect only to the action", () => {
    expect(build(Enricher, { isAction: true }).effects[0]).toMatchObject({ name: "Scorn", activityMatch: "Scorn" });
    expect(build(Enricher, { isAction: false }).effects).toEqual([]);
  });
});

describe("bard BardicInspiration", () => {
  const Enricher = ClassEnrichers.Bard.BardicInspiration;

  it("recovers on a Long Rest until Font of Inspiration makes it a Short Rest at 5th level", () => {
    for (const is2014 of [false, true]) {
      const e = build(Enricher, { is2014 });
      expect(e.additionalAdvancements).toHaveLength(1);
      expect(e.additionalAdvancements[0]).toMatchObject({ type: "ScaleValue", name: "Recovery",
        configuration: { identifier: "recovery", type: "usage", scale: { 1: { period: "lr" }, 5: { period: "sr" } } } });
      expect(e.override.uses.recovery).toEqual([{ period: "@scale.bardic-inspiration.recovery", type: "recoverAll" }]);
      expect(e.override.data.system.identifier).toBe("bardic-inspiration");
    }
  });

  it("refills to two on initiative from Bard 18 in 2024 only", () => {
    expect(build(Enricher, { is2014: true }).additionalActivities).toEqual([]);
    const [regain] = build(Enricher).additionalActivities;
    expect(regain.init).toMatchObject({ name: "Regain Inspiration", type: "utility" });
    expect(regain.build.activationOverride.type).toBe("encounter");
    expect(regain.build.noeffect).toBe(true);
    expect(regain.overrides).toMatchObject({ addItemConsume: true, itemConsumeValue: "min(0, @item.uses.value - 2)",
      data: { visibility: { level: { min: 18, max: null } } } });
  });
});

describe("cleric WardingFlare", () => {
  const Enricher = ClassEnrichers.Cleric.WardingFlare;

  it("recovers on a Long Rest until Improved Warding Flare makes it a Short Rest, in 2024 only", () => {
    const e = build(Enricher);
    expect(e.additionalAdvancements).toHaveLength(1);
    expect(e.additionalAdvancements[0]).toMatchObject({ type: "ScaleValue", name: "Usage Recovery",
      configuration: { identifier: "recovery", type: "usage", scale: { 3: { period: "lr" }, 6: { period: "sr" } } } });
    expect(e.override.uses.recovery).toEqual([{ period: "@scale.warding-flare.recovery", type: "recoverAll" }]);
    expect(e.override.data.system.identifier).toBe("warding-flare");
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.additionalAdvancements).toEqual([]);
    expect(legacy.override).toBeNull();
  });
});

describe("teleporting features", () => {
  it("are teleport activities as in the PHB", () => {
    for (const Enricher of [
      ClassEnrichers.Fighter.ArcaneCharge,
      ClassEnrichers.Monk.ShadowStep,
      ClassEnrichers.Monk.ImprovedShadowStep,
      ClassEnrichers.Cleric.TrickstersTransposition,
      ClassEnrichers.Druid.MoonlightStep,
      ClassEnrichers.Ranger.ShadowyDodge,
    ]) {
      expect(build(Enricher).type).toBe("teleport");
    }
  });

  it("keeps the 2014 Shadowy Dodge a utility, as it does not teleport", () => {
    expect(build(ClassEnrichers.Ranger.ShadowyDodge, { is2014: true }).type).toBe("utility");
  });

  it("adds a teleport for the creature that fails the Branches of the Tree save", () => {
    const teleport = build(ClassEnrichers.Barbarian.BranchesOfTheTree).additionalActivities
      .find((a: any) => a.init.name === "Teleport Creature");
    expect(teleport.init.type).toBe("teleport");
  });
});

describe("no Concentration casts", () => {
  it("cast the summon spell for 1 minute without Concentration", () => {
    for (const [Enricher, spell] of [
      [ClassEnrichers.Sorcerer.DragonCompanion, "Summon Dragon"],
      [ClassEnrichers.Ranger.FeyReinforcements, "Summon Fey"],
    ] as const) {
      const cast = build(Enricher).additionalActivities.find((a: any) => a.init.name === `${spell} (No Concentration)`);
      expect(cast.init.type).toBe("cast");
      expect(cast.overrides.addSpellUuid).toBe(spell);
      expect(cast.overrides.data.duration).toMatchObject({ value: "1", units: "minute", concentration: false, override: true });
      // dnd5e 6.0 drops Concentration only for an ignored property
      expect(cast.overrides.data.spell.properties).toEqual(["material", "concentration"]);
    }
  });

  it("lets Mantle of Majesty's Command keep the spell's duration, with the mantle holding the Concentration", () => {
    const mantle = build(ClassEnrichers.Bard.MantleOfMajesty);
    expect(mantle.activity.data.duration).toMatchObject({ concentration: true, override: true });
    const command = mantle.additionalActivities.find((a: any) => a.init.name === "Cast Command");
    expect(command.overrides.data.duration).toBeUndefined();
  });

  it("summons the 2024 thrall for a pact slot, without Concentration, with its temporary Hit Points", () => {
    const e = build(ClassEnrichers.Warlock.CreateThrall);
    expect(e.type).toBe("summon");
    expect(e.activity.data).toMatchObject({
      duration: { value: "1", units: "minute", concentration: false, override: true },
      // dnd5e's spellSlots consumption never reaches pact slots
      consumption: { targets: [{ type: "attribute", target: "spells.pact.value", value: "1" }], scaling: { allowed: false } },
      tempHP: "@abilities.cha.mod + @classes.warlock.levels",
    });
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Hex damage"]);
    expect(e.additionalActivities[0].build.damageParts[0]).toMatchObject({ number: 1, denomination: 6, types: ["psychic"] });
  });

  it("keeps the 2014 Create Thrall's Hex damage and temporary Hit Points activities", () => {
    const e = build(ClassEnrichers.Warlock.CreateThrall, { is2014: true });
    expect(e.type).toBe("damage");
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Thrall Temp HP"]);
  });
});

describe("bard SuperiorInspiration", () => {
  const Enricher = ClassEnrichers.Bard.SuperiorInspiration;

  it("regains one use on initiative in 2014 and carries no activity in 2024", () => {
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.type).toBe("utility");
    expect(legacy.stopDefaultActivity).toBe(false);
    expect(legacy.activity).toMatchObject({ itemConsumeValue: "-1", activationType: "encounter" });
    const modern = build(Enricher);
    expect(modern.type).toBeNull();
    expect(modern.stopDefaultActivity).toBe(true);
    expect(modern.activity).toBeNull();
    expect(legacy.override).toBeNull();
    expect(modern.override.descriptionSuffix).toContain("Regain Inspiration activity on Bardic Inspiration");
  });
});

describe("cleric ChannelDivinity", () => {
  const Enricher = ClassEnrichers.Cleric.ChannelDivinity;

  it("increases both Divine Spark dice pools at levels 7, 13 and 18", () => {
    const e = build(Enricher);
    const formulas: string[] = [e.activity.data.healing.custom.formula,
      e.additionalActivities[0].build.damageParts[0].custom.formula];
    for (const formula of formulas) {
      expect(formula).toBe("(@scale.channel-divinity-cleric.spark)d8 + @abilities.wis.mod");
    }
    expect(e.additionalAdvancements).toHaveLength(1);
    expect(e.additionalAdvancements[0]).toMatchObject({ type: "ScaleValue", name: "Divine Spark Die Count",
      configuration: { identifier: "spark", type: "number",
        scale: { 2: { value: 1 }, 7: { value: 2 }, 13: { value: 3 }, 18: { value: 4 } } } });
    expect(e.override.data.system.identifier).toBe("channel-divinity-cleric");
    expect(e.override.data.system.advancement).toBeUndefined();
  });

  it("adds no Divine Spark scale for 2014", () => {
    const e = build(Enricher, { is2014: true });
    expect(e.additionalAdvancements).toEqual([]);
  });

  it("gives 2014 only Turn Undead and no base activity", () => {
    const e = build(Enricher, { is2014: true });
    expect(e.activity).toBeNull();
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Turn Undead"]);
    expect(e.effects).toEqual([]);
    expect(e.override).toEqual({ uses: { max: "@scale.cleric.channel-divinity" } });
  });

  it("gives 2024 Divine Spark plus Turn Undead and the Turned effect", () => {
    const e = build(Enricher);
    expect(e.activity).toMatchObject({ type: "heal", name: "Divine Spark (Healing)" });
    expect(e.additionalActivities.map((a: any) => a.init.name))
      .toEqual(["Divine Spark (Save vs Damage)", "Turn Undead"]);
    expect(e.effects[0]).toMatchObject({ name: "Turned", statuses: ["Frightened", "Incapacitated"] });
  });

  it("recovers one 2024 use on a short rest and all on a long rest", () => {
    const e = build(Enricher, { actions: { class: [{ name: "Channel Divinity", limitedUse: { maxUses: 2, numberUsed: 1 } }] } });
    expect(e.override.uses.recovery).toEqual([
      { period: "sr", type: "formula", formula: "1" },
      { period: "lr", type: "recoverAll", formula: undefined },
    ]);
    expect(e.override.uses.spent).toBe(1);
    expect(e.override.data.flags.ddbimporter.skipScale).toBe(true);
  });

  it("links the feature scale to the imported Cleric class", () => {
    const e = build(Enricher, { ddbParser: { ddbCharacter: { raw: {
      classes: [{ _id: "clericClass00000", name: "Cleric" }],
    } } } });
    expect(e.override.data.flags.dnd5e.advancementRoot).toBe("clericClass00000");
  });
});

describe("druid DefileGround", () => {
  it("uses a 10-foot radius below level 10 and 20 feet thereafter for placement and movement", () => {
    const e = build(ClassEnrichers.Druid.DefileGround);
    const formulas: string[] = [e.activity.data.target.template.size,
      e.additionalActivities[0].overrides.data.target.template.size];
    for (const formula of formulas) {
      expect([9, 10, 20].map((level) => Function("min", "floor",
        `return ${formula.replaceAll("@classes.druid.levels", String(level))};`)(Math.min, Math.floor)))
        .toEqual([10, 20, 20]);
    }
  });
});

/**
 * Features build hints-only, so an enricher that only declares `type` used to produce no activity
 * at all and silently dropped the DDB action the Generic fallback had matched (War Priest lost its
 * bonus attack). The guard in DDBFeatureMixin now treats a bare `type` as a request; these pin
 * the explicit activities the two cleric enrichers grew when that was found.
 */
describe("cleric WarPriest and WarGodsBlessing", () => {
  it("gives War Priest a self-targeted bonus action on its own Wisdom pool", () => {
    const e = build(ClassEnrichers.Cleric.WarPriest);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Bonus Attack", activationType: "bonus", targetType: "self" });
    expect(e.override.uses).toMatchObject({ max: "max(1, @abilities.wis.mod)" });
    expect(e.override.uses.recovery).toEqual([{ period: "sr", type: "recoverAll", formula: undefined }]);
  });

  it("shapes War God's Blessing as a 2014 reaction with no extra activities", () => {
    const e = build(ClassEnrichers.Cleric.WarGodsBlessing, { is2014: true });
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ activationType: "reaction", targetType: "creature" });
    expect(e.additionalActivities).toEqual([]);
  });

  it("casts Shield of Faith and Spiritual Weapon off Channel Divinity without Concentration in 2024", () => {
    const e = build(ClassEnrichers.Cleric.WarGodsBlessing);
    expect(e.type).toBe("cast");
    const expected = {
      noSpellslot: true,
      addItemConsume: true,
      itemConsumeTargetName: "Channel Divinity",
      data: {
        duration: { value: "1", units: "minute", concentration: false, override: true },
        spell: { properties: ["concentration"], spellbook: true },
      },
    };
    expect(e.activity).toMatchObject({ name: "Cast Shield of Faith", addSpellUuid: "Shield of Faith", ...expected });
    expect(e.additionalActivities).toHaveLength(1);
    expect(e.additionalActivities[0]).toMatchObject({
      init: { name: "Cast Spiritual Weapon", type: "cast" },
      build: { generateSpell: true, generateConsumption: false },
      overrides: { name: "Cast Spiritual Weapon", addSpellUuid: "Spiritual Weapon", ...expected },
    });
  });
});

describe("SRD option and feature advancements", () => {
  it("gives Protector and Warden their armor and weapon training, recorded as applied on an import", () => {
    for (const [Enricher, grants] of [
      [ClassEnrichers.Cleric.DivineOrderProtector, ["armor:hvy", "weapon:mar"]],
      [ClassEnrichers.Druid.PrimalOrderWarden, ["armor:med", "weapon:mar"]],
    ] as [TEnricher, string[]][]) {
      const [munched] = build(Enricher, { ddbParser: { isMuncher: true } }).additionalAdvancements;
      expect(munched).toMatchObject({ type: "Trait", level: 1, configuration: { grants, mode: "default" } });
      expect(munched.value?.chosen).toBeUndefined();
      const [imported] = build(Enricher).additionalAdvancements;
      expect(imported).toMatchObject({ type: "Trait", level: 1, configuration: { grants }, value: { chosen: grants } });
    }
  });

  it("offers Magical Discoveries' two spells from the Cleric, Druid and Wizard lists", () => {
    const [choice] = build(ClassEnrichers.Bard.MagicalDiscoveries).additionalAdvancements;
    expect(choice.configuration).toMatchObject({
      type: "spell",
      restriction: { level: "available", list: ["class:cleric", "class:druid", "class:wizard"] },
      spell: { method: "spell", prepared: 2 },
    });
    expect(choice.configuration.choices["6"]).toEqual({ count: 2, replacement: false });
    expect(choice.configuration.choices["7"].replacement).toBe(true);
    expect(build(ClassEnrichers.Bard.MagicalDiscoveries, { is2014: true }).additionalAdvancements).toEqual([]);
  });
});

describe("warlock class features", () => {
  const W = ClassEnrichers.Warlock;

  it("gives the 2024 Pact of the Tome its Book of Shadows cantrip and ritual choices", () => {
    expect(build(W.EldritchInvocationsPactOfTheTome, { is2014: true }).additionalAdvancements).toEqual([]);
    const [cantrips, rituals] = build(W.EldritchInvocationsPactOfTheTome).additionalAdvancements;
    expect(cantrips).toMatchObject({ type: "ItemChoice", name: "Book of Shadows Cantrips",
      configuration: { choices: { 0: { count: 3 } }, restriction: { level: "0", list: [] }, spell: { ability: ["cha"], method: "pact" } } });
    expect(rituals).toMatchObject({ type: "ItemChoice", name: "Book of Shadows Rituals",
      configuration: { choices: { 0: { count: 2 } }, restriction: { level: "1", list: [] }, spell: { method: "pact", uses: { requireSlot: true } } } });
  });

  it("gates Magical Cunning's half and full rites on Warlock 20", () => {
    const e = build(W.MagicalCunning);
    expect(e.activity).toMatchObject({ name: "Perform Esoteric Rite", activationType: "minute" });
    expect(e.activity.data.visibility.level).toEqual({ min: null, max: 19 });
    expect(e.activity.additionalConsumptionTargets[0].value).toBe("-(ceil(@spells.pact.max / 2))");
    const [master] = e.additionalActivities;
    expect(master.init.name).toBe("Perform Master Rite");
    expect(master.overrides).toMatchObject({ addItemConsume: true, data: { visibility: { level: { min: 20, max: null } } } });
    expect(master.overrides.additionalConsumptionTargets[0].value).toBe("-@spells.pact.max");
  });

  it("leaves 2024 Eldritch Master to Magical Cunning and keeps the 2014 rite", () => {
    expect(build(W.EldritchMaster).type).toBe("none");
    expect(build(W.EldritchMaster).activity).toBeNull();
    const e14 = build(W.EldritchMaster, { is2014: true });
    expect(e14.type).toBe("utility");
    expect(e14.activity.activationType).toBe("minute");
  });

  it("triggers Dark One's Blessing on a kill instead of as an action", () => {
    expect(build(W.DarkOnesBlessing).activity.activationType).toBe("special");
  });

  it("rolls Dark One's Own Luck from a utility with Charisma (min 1) uses per Long Rest", () => {
    const e = build(W.DarkOnesOwnLuck);
    expect(e.type).toBe("utility");
    expect(e.activity.data.roll.formula).toBe("1d10");
    expect(e.override.uses).toMatchObject({ max: "max(1, @abilities.cha.mod)", recovery: [{ period: "lr", type: "recoverAll" }] });
    expect(build(W.DarkOnesOwnLuck, { is2014: true }).type).toBeNull();
  });

  it("deals Hurl Through Hell's psychic damage and ends it at the end of the warlock's next turn", () => {
    const e = build(W.HurlThroughHell);
    expect(e.type).toBe("save");
    expect(e.activity.data.damage.onSave).toBe("none");
    expect(e.activity.data.damage.parts[0]).toMatchObject({ number: 8, denomination: 10, types: ["psychic"] });
    expect(e.effects[0].options.expiry).toBe("sourceEnd");
    expect(e.additionalActivities).toHaveLength(1);
    const e14 = build(W.HurlThroughHell, { is2014: true });
    expect(e14.type).toBe("damage");
    expect(e14.activity.data.damage.parts[0]).toMatchObject({ number: 10, denomination: 10 });
    expect(e14.additionalActivities).toEqual([]);
  });

  it("keeps Lifedrinker's extra damage free and gives 2014 its Charisma necrotic damage only", () => {
    const e = build(W.InvocationLifedrinker);
    expect(e.activity.noConsumeTargets).toBe(true);
    expect(e.additionalActivities).toHaveLength(2);
    const e14 = build(W.InvocationLifedrinker, { is2014: true });
    expect(e14.activity.data.damage.parts[0]).toMatchObject({ custom: { formula: "max(1, @abilities.cha.mod)" }, types: ["necrotic"] });
    expect(e14.additionalActivities).toEqual([]);
  });

  it("spends a pact slot on Eldritch Smite and links the Prone effect", () => {
    const e = build(W.EldritchSmite);
    expect(e.type).toBe("damage");
    expect(e.activity.additionalConsumptionTargets).toEqual([{ type: "attribute", value: "1", target: "spells.pact.value", scaling: { mode: "", formula: "" } }]);
    expect(e.activity.data.damage.parts[0].custom.formula).toBe("(1 + @spells.pact.level)d8");
    expect(e.effects[0]).toMatchObject({ statuses: ["Prone"], activityMatch: "Smite" });
  });

  it.each([
    ["EldritchInvocationsAgonizingBlast"],
    ["EldritchInvocationsEldritchSpear"],
    ["EldritchInvocationsRepellingBlast"],
  ])("points the 2014 %s Modify Item advancement at an effect no activity applies", (enricherName) => {
    const Enricher = (W as Record<string, any>)[enricherName];
    const advancementEffectId = Enricher.ADVANCEMENT_EFFECT_ID;
    const advancementEffect = (e: any) => e.effects.find((effect: any) => effect.data._id === advancementEffectId);

    // character imports and compendium copies both keep the enchant activity and its own effect
    // beside the advancement's copy, so the spell can still be enchanted by hand
    for (const isMuncher of [false, true]) {
      const legacy = build(Enricher, { is2014: true, ddbParser: { isMuncher } });
      expect(legacy.type).toBe("enchant");
      expect(legacy.activity).not.toBeNull();
      expect(legacy.effects.map((effect: any) => effect.data._id)).toEqual([Enricher.EFFECT_ID, advancementEffectId]);
      expect(advancementEffect(legacy).activityMatch).toBeUndefined();
      expect(advancementEffect(legacy).data.flags.ddbimporter.noeffect).toBe(true);
      expect(legacy.additionalAdvancements[0].configuration.changes[0]._id).toBe(advancementEffectId);
    }

    // the 2024 invocation has no advancement and keeps its activity
    const modern = build(Enricher, { ddbParser: { isMuncher: true } });
    expect(modern.type).toBe("enchant");
    expect(modern.effects.map((effect: any) => effect.data._id)).toEqual([Enricher.EFFECT_ID]);
    expect(modern.additionalAdvancements).toEqual([]);
  });
});

describe("wizard 2024 class features", () => {
  it("recovers Arcane Recovery slots from the Short Rest card", () => {
    expect(build(ClassEnrichers.Wizard.ArcaneRecovery).activity).toMatchObject({ name: "Recover Spell Slots", activationType: "shortRest" });
  });

  it("lists Memorize Spell on the Short Rest card", () => {
    const e = build(ClassEnrichers.Wizard.MemorizeSpell);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Memorize", activationType: "shortRest" });
  });

  it("builds Overchannel with First Use / Second+ Use activities and uses that count up", () => {
    const e = build(ClassEnrichers.Wizard.Overchannel);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "First Use", addItemConsume: true, itemConsumeValue: "@item.uses.value - 1" });
    expect(e.override.uses).toMatchObject({ spent: 20, max: "20", recovery: [{ period: "lr", type: "loseAll" }] });
    expect(e.override.retainUseSpent).toBe(true);
  });

  it("rolls Overchannel's dice per spell level from the second use", () => {
    const [second] = build(ClassEnrichers.Wizard.Overchannel).additionalActivities;
    expect(second.init).toEqual({ name: "Second+ Use", type: "damage" });
    expect(second.overrides).toEqual({ addItemConsume: true, itemConsumeValue: "-1", addConsumptionScalingMax: "5" });
    expect(second.build.damageParts[0].scaling.mode).toBe("none");
  });

  it("reads Overchannel's use count before the spend on dnd5e 6.0 and after it from 6.1", () => {
    // 6.1.0 (dnd5e #7691) rolls the automatic damage from the live item after consumption
    const formula = (version: string) => {
      let result = "";
      withSystemVersion(version, () => {
        result = build(ClassEnrichers.Wizard.Overchannel).additionalActivities[0].build.damageParts[0].custom.formula;
      });
      return result;
    };
    expect(formula("6.0.6")).toBe("((1 + @item.uses.value) * @scaling)d12");
    expect(formula("6.1.0")).toBe("(@item.uses.value * @scaling)d12");
    expect(formula("6.1.2")).toBe("(@item.uses.value * @scaling)d12");
  });

  it("adds an Overchannel macro activity that rolls the spell's maximum damage", () => {
    const [, maximum] = build(ClassEnrichers.Wizard.Overchannel).additionalActivities;
    expect(maximum.init).toEqual({ name: "Calculate Maximum Damage", type: "ddbmacro" });
    expect(maximum.build.generateConsumption).toBe(false);
    expect(maximum.build.ddbMacroOverride.function).toBe("ddb.generic.maximumDamage");
    expect(JSON.parse(maximum.build.ddbMacroOverride.parameters)).toEqual({ title: "Maximum Damage", sources: [{ type: "spell" }] });
  });

  it("keeps the Foundry count for a 2014 Overchannel whatever DDB records", () => {
    const e = build(ClassEnrichers.Wizard.Overchannel, {
      is2014: true,
      actions: { class: [{ name: "Overchannel", limitedUse: { numberUsed: 1 } }] },
    });
    expect(e.override.uses.spent).toBe(20);
    expect(e.override.retainUseSpent).toBe(true);
    expect(e.activity.activationCondition).toContain("1st through 5th level");
  });
});

describe("wizard SculptSpells", () => {
  it("transfers the midi sculpt flag to the actor, since nothing ever activates it", () => {
    const e = build(ClassEnrichers.Wizard.SculptSpells);
    expect(e.activity).toBeNull();
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].midiOnly).toBe(true);
    expect(e.effects[0].options).toMatchObject({ transfer: true });
    expect(e.effects[0].midiChanges?.map((c: any) => c.key)).toEqual(["flags.midi-qol.sculptSpell"]);
  });
});

/**
 * Potent Spellcasting's bonus is a native damage rule generated from the DDB modifier
 * (EffectGenerator._addCantripDamageBonus, pinned in EffectGenerator.cantripDamage.test.ts); the
 * enrichers must not add a second channel for it.
 */
describe("cleric and druid PotentSpellcasting", () => {
  it.each([
    ["Cleric", ClassEnrichers.Cleric.BlessedStrikesPotentSpellcasting],
    ["Druid", ClassEnrichers.Druid.ElementalFuryPotentSpellcasting],
  ])("declares no effect hint for %s (the bonus is the generated damage rule)", (_klass, Enricher) => {
    expect(build(Enricher).effects ?? []).toEqual([]);
  });

  it("routes the bare 2014 and homebrew feature name to the cleric enricher", async () => {
    // 2014 Divine Domain and homebrew domains report "Potent Spellcasting" with no parent prefix,
    // which pascal-cases to a key the cleric barrel does not export
    const { default: DDBClassFeatureEnricher } = await import("../../../src/parser/enrichers/DDBClassFeatureEnricher");
    // NAME_HINTS is a class field, so it only exists on an instance
    const factory = new DDBClassFeatureEnricher({ activityGenerator: null as any });
    const hint = factory.NAME_HINTS["Potent Spellcasting"];
    expect(hint).toBe("Blessed Strikes: Potent Spellcasting");
    expect(ClassEnrichers.Cleric[Utils.pascalCase(hint) as keyof typeof ClassEnrichers.Cleric]).toBeDefined();
  });

  it("carries no activity on the cleric, and keeps the manual damage claim on the druid", () => {
    expect(build(ClassEnrichers.Cleric.BlessedStrikesPotentSpellcasting).type).toBe("none");
    const druid = build(ClassEnrichers.Druid.ElementalFuryPotentSpellcasting);
    expect(druid.type).toBe("damage");
    expect(druid.activity.data.damage.parts[0].custom.formula).toBe("@abilities.wis.mod");
    expect(druid.activity.data.damage.parts[0].types).toEqual(["cold", "fire", "lightning", "thunder"]);
  });
});

describe("druid 2024 class features", () => {
  it("offers lightning on Primal Strike", () => {
    const e = build(ClassEnrichers.Druid.ElementalFuryPrimalStrike);
    expect(e.activity.data.damage.parts[0].types).toEqual(["cold", "fire", "lightning", "thunder"]);
  });

  it("gives Magician's Arcana and Nature bonus a minimum of +1", () => {
    const e = build(ClassEnrichers.Druid.PrimalOrderMagician);
    expect(e.clearAutoEffects).toBe(true);
    expect(e.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.skills.arc.roll.bonus", "max(1, @abilities.wis.mod)"],
      ["system.skills.nat.roll.bonus", "max(1, @abilities.wis.mod)"],
    ]);
  });

  it("picks Magician's extra cantrip from the Druid list, as the SRD feature does", () => {
    for (const ddbParser of [{}, { isMuncher: true }]) {
      const e = build(ClassEnrichers.Druid.PrimalOrderMagician, { ddbParser });
      expect(e.additionalAdvancements).toHaveLength(1);
      expect(e.additionalAdvancements[0]).toMatchObject({ type: "ItemChoice", name: "Extra Druid Cantrip",
        configuration: { type: "spell", choices: { 1: { count: 1 } }, restriction: { level: "0", list: ["class:druid"] },
          spell: { ability: ["wis"], method: "spell", prepared: 2 } } });
    }
  });

  it("adds Magician's cantrip to cantrips known only on munched copies", () => {
    expect(build(ClassEnrichers.Druid.PrimalOrderMagician).effects[0].changes).toHaveLength(2);
    const munched = build(ClassEnrichers.Druid.PrimalOrderMagician, { ddbParser: { isMuncher: true } });
    expect(munched.effects[0].changes).toHaveLength(3);
    expect(munched.effects[0].changes.at(-1)).toMatchObject({ key: "system.scale.druid.cantrips-known.value", value: "1" });
  });

  it("recovers Natural Recovery slots from the Short Rest card", () => {
    const [recover] = build(ClassEnrichers.Druid.NaturalRecovery).additionalActivities;
    expect(recover.init.name).toBe("Recover Spell Slots");
    expect(recover.build.activationOverride.type).toBe("shortRest");
  });
});

describe("druid CircleForms", () => {
  afterEach(() => {
    setDnd5e61Features(false);
  });

  it("builds the transform CR bands off both forms of the subclass identifier", () => {
    // real DDBDataUtils: "Circle of the Moon" is "moon" before dnd5e 6.1 and "circle-moon" after
    const e = build(ClassEnrichers.Druid.CircleForms, { subKlass: "Circle of the Moon" });
    expect(e.type).toBe("transform");
    expect(e.activity.itemConsumeTargetName).toBe("Wild Shape");
    expect(e.activity.data.profiles.map((p: any) => p.cr)).toEqual([
      "max(1/4, @subclasses.moon.levels / 3, @subclasses.circle-moon.levels / 3)",
      "max(1/2, @subclasses.moon.levels / 3, @subclasses.circle-moon.levels / 3)",
      "max(1, @subclasses.moon.levels / 3, @subclasses.circle-moon.levels / 3)",
    ]);
  });

  it("names the dnd5e 6.1 identifier first on 6.1", () => {
    setDnd5e61Features(true);
    const e = build(ClassEnrichers.Druid.CircleForms, { subKlass: "Circle of the Moon" });
    expect(e.activity.data.profiles[0].cr).toBe("max(1/4, @subclasses.circle-moon.levels / 3, @subclasses.moon.levels / 3)");
  });

  it("names a 2014 Druid's Moon circle as dnd5e 6.1 names the 2024 one", () => {
    setDnd5e61Features(true);
    const druid2014 = { _class: { definition: { id: 1, sources: [{ sourceId: 1, sourceType: 1 }] } } };
    const e = build(ClassEnrichers.Druid.CircleForms, { subKlass: "Circle of the Moon", ddbParser: druid2014 });
    expect(e.activity.data.profiles[0].cr).toBe("max(1/4, @subclasses.circle-moon.levels / 3, @subclasses.moon.levels / 3)");
  });

  it("falls back to Circle of the Moon when no subclass is set", () => {
    const e = build(ClassEnrichers.Druid.CircleForms);
    expect(e.activity.data.profiles[0].cr).toBe("max(1/4, @subclasses.moon.levels / 3, @subclasses.circle-moon.levels / 3)");
  });
});

describe("druid StarryForm", () => {
  afterEach(() => {
    setDnd5e61Features(false);
  });

  const dieFormulas = (e: any) => [
    e.formActivities[0].build.damageParts[0].custom.formula,
    e.formActivities[1].build.healingPart.custom.formula,
  ];
  const druid = (sourceId: number) => ({ _class: { definition: { id: 1, sources: [{ sourceId, sourceType: 1 }] } } });

  it("reads the Starry Form die off the subclass of the Druid's ruleset on 6.1", () => {
    setDnd5e61Features(true);
    const form2014 = build(ClassEnrichers.Druid.StarryForm, { is2014: true, ddbParser: druid(67) });
    expect(dieFormulas(form2014)).toEqual(Array(2).fill("@scale.stars-circle.die + @abilities.wis.mod"));
    const form2024 = build(ClassEnrichers.Druid.StarryForm, { ddbParser: druid(145) });
    expect(dieFormulas(form2024)).toEqual(Array(2).fill("@scale.circle-stars.die + @abilities.wis.mod"));
  });

  it("finds the class's ruleset by name when the parsed class is not resolved", () => {
    setDnd5e61Features(true);
    // a 2014-sourced feature on the 2024 Druid, as an action whose parent feature did not resolve
    const ddbData = { character: { classes: [{ definition: { name: "Druid", sources: [{ sourceId: 145, sourceType: 1 }] } }] } };
    const form = build(ClassEnrichers.Druid.StarryForm, { is2014: true, klass: "Druid", ddbParser: { ddbData } });
    expect(dieFormulas(form)[0]).toBe("@scale.circle-stars.die + @abilities.wis.mod");
  });
});

describe("druid WildShape", () => {
  const cr = (e: any) => e.activity.data.profiles[0].cr as string;

  it("scales the CR cap with the WoW Druid's Feral and Guardian Specializations, which reprint the Moon", () => {
    const wow = build(ClassEnrichers.Druid.WildShape, { klass: "Druid", ddbParser: { _class: { definition: { id: 2921846 } } } });
    expect(cr(wow)).toContain("@subclasses.moon.levels / 3");
    expect(cr(wow)).toContain("@subclasses.feral-specialization.levels / 3");
    expect(cr(wow)).toContain("@subclasses.guardian-specialization.levels / 3");
  });

  it("names only the Moon for the core Druid", () => {
    const core = build(ClassEnrichers.Druid.WildShape, { klass: "Druid", ddbParser: { _class: { definition: { id: 2190876, sources: [{ sourceId: 145, sourceType: 1 }] } } } });
    expect(cr(core)).toBe("max(1/4, @subclasses.moon.levels / 3, @subclasses.circle-moon.levels / 3)");
  });
});

describe("fighter SecondWind", () => {
  const Enricher = ClassEnrichers.Fighter.SecondWind;

  it("recovers all on a Long Rest and one on a Short Rest in 2024, once each", () => {
    const data = { system: { uses: { max: "2", recovery: [
      { period: "lr", type: "recoverAll" }, { period: "sr", type: "formula", formula: "1" },
    ] } } };
    expect(build(Enricher, { data }).override.uses.recovery).toEqual([
      { period: "lr", type: "recoverAll" }, { period: "sr", type: "formula", formula: "1" },
    ]);
    const fromReset = { system: { uses: { max: "2", recovery: [{ period: "sr", type: "recoverAll" }] } } };
    expect(build(Enricher, { data: fromReset }).override.uses.recovery).toEqual([
      { period: "lr", type: "recoverAll" }, { period: "sr", type: "formula", formula: "1" },
    ]);
    expect(build(Enricher, { data, is2014: true }).override).toBeNull();
  });
});

describe("fighter Indomitable and TacticalMind", () => {
  it("rerolls a failed save as a special activation, adding the Fighter level in 2024", () => {
    const modern = build(ClassEnrichers.Fighter.Indomitable).activity;
    expect(modern).toMatchObject({ name: "Reroll", activationType: "special",
      activationCondition: "When you fail a saving throw", data: { roll: { formula: "@classes.fighter.levels" } } });
    const legacy = build(ClassEnrichers.Fighter.Indomitable, { is2014: true }).activity;
    expect(legacy.activationType).toBe("special");
    expect(legacy.data.roll).toBeUndefined();
  });

  it("adds the Tactical Mind bonus when an ability check fails", () => {
    expect(build(ClassEnrichers.Fighter.TacticalMind).activity).toMatchObject({ name: "Add Bonus",
      activationType: "special", activationCondition: "When you fail an ability check", data: { roll: { formula: "1d10" } } });
  });
});

describe("fighter GraspingArrow", () => {
  const Enricher = ClassEnrichers.Fighter.GraspingArrow;

  it("puts the damage on the action and the riders on the feature", () => {
    const action = build(Enricher, { isAction: true });
    expect(action.type).toBe("damage");
    expect(action.additionalActivities).toEqual([]);
    expect(action.effects).toEqual([]);
    expect(action.addToDefaultAdditionalActivities).toBe(true);

    const feature = build(Enricher, { isAction: false });
    expect(feature.type).toBe("none");
    expect(feature.activity).toBeNull();
    expect(feature.additionalActivities).toHaveLength(2);
    expect(feature.additionalActivities[1].init.name).toBe("Escape Check");
    expect(feature.effects[0]).toMatchObject({ name: "Grasped", activityMatch: "Cast" });
  });

  it("scales the movement damage off the arcane shot scale", () => {
    const [movement] = build(Enricher, { isAction: false }).additionalActivities;
    expect(movement.duplicate).toBe(true);
    expect(movement.overrides.data.damage.parts[0].custom.formula)
      .toBe("@scale.arcane-archer.arcane-shot-options");
  });
});

describe("fighter native bonus checks", () => {
  const battleMasterOptions = {
    klass: "Fighter",
    character: {
      classes: [{
        level: 5,
        definition: { name: "Fighter" },
        subclassDefinition: { name: "Battle Master" },
        classFeatures: [{ definition: { name: "Combat Superiority", requiredLevel: 3 } }],
      }],
    },
  };

  it("rolls Commanding Presence as a Charisma skill check with its superiority die", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverCommandingPresence, battleMasterOptions);
    expect(e.type).toBe("check");
    expect(e.activity).toMatchObject({
      name: "Commanding Presence Check",
      targetType: "self",
      activationType: "special",
      addItemConsume: true,
    });
    expect(e.activity.data.check).toEqual({
      associated: ["itm", "prf", "per"],
      ability: "cha",
      bonus: "@scale.battle-master.superiority.die",
      dc: { calculation: "", formula: "" },
      visible: true,
    });
    expect(e.effects).toEqual([]);
  });

  it("Distracting Strike makes the struck target grant advantage rather than gain it", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverDistractingStrike, battleMasterOptions);
    const [effect] = e.effects;
    expect(effect.daeSpecialDurations).toEqual(["isAttacked"]);
    expect(effect.midiChanges.map((c: any) => c.key)).toEqual(["flags.midi-qol.grants.advantage.attack.all"]);
  });

  it("uses each Tactical Assessment skill's normal ability", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverTacticalAssessment, battleMasterOptions);
    expect(e.type).toBe("check");
    expect(e.activity.data.check).toMatchObject({
      associated: ["his", "inv", "ins"],
      ability: "",
      bonus: "@scale.battle-master.superiority.die",
      visible: true,
    });
    expect(e.effects).toEqual([]);
  });

  it("rolls Grappling Strike on the fighter and leaves the opposing contest manual", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverGrapplingStrike, battleMasterOptions);
    expect(e.type).toBe("check");
    expect(e.activity).toMatchObject({
      name: "Grappling Strike Check",
      targetType: "self",
      activationType: "bonus",
      addItemConsume: true,
    });
    expect(e.activity.activationCondition).toMatch(/opposing contest manually/);
    expect(e.activity.data.check).toMatchObject({
      associated: ["ath"],
      ability: "str",
      bonus: "@scale.battle-master.superiority.die",
    });
    expect(e.effects).toEqual([]);
  });

  it("splits Ambush into a native Stealth check and the existing Initiative effect", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverAmbush, battleMasterOptions);
    expect(e.type).toBe("check");
    expect(e.activity).toMatchObject({ name: "Stealth Check", targetType: "self", addItemConsume: true });
    expect(e.activity.data.check).toMatchObject({
      associated: ["ste"],
      ability: "dex",
      bonus: "@scale.battle-master.superiority.die",
    });
    expect(e.additionalActivities).toEqual([expect.objectContaining({
      init: { name: "Initiative Bonus", type: "utility" },
      overrides: expect.objectContaining({ targetType: "self", addItemConsume: true }),
    })]);
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({
      name: "Ambush Bonus",
      activityMatch: "Initiative Bonus",
      daeSpecialDurations: ["Initiative"],
    });
    expect(e.effects[0].changes).toEqual([
      expect.objectContaining({ key: "system.attributes.init.roll.bonus" }),
    ]);
  });

  it("uses a d6 for maneuver feats without Combat Superiority", () => {
    const e = build(ClassEnrichers.Fighter.ManeuverCommandingPresence);
    expect(e.activity.data.check.bonus).toBe("1d6");
  });
});

describe("gunslinger Overkill", () => {
  const Enricher = ClassEnrichers.Gunslinger.Overkill;

  // Inventory weapons handle Overkill through the importer or MHP's damage hook.
  // This activity is the fallback for a weapon without either form of automation.
  it("rolls 1d8 of the weapon's own damage type on a ranged weapon that already adds the modifier", () => {
    const e = build(Enricher);
    expect(e.type).toBe("damage");
    expect(e.activity.activationType).toBe("special");
    expect(e.activity.activationCondition).toMatch(/already adds your ability modifier/);
    expect(e.activity.data.damage.parts[0]).toMatchObject({
      number: 1,
      denomination: 8,
      types: expect.arrayContaining(["bludgeoning", "piercing", "slashing", "fire", "force", "radiant", "necrotic"]),
    });
  });

  it("notes that imported weapons handle both halves themselves", () => {
    const suffix = build(Enricher).override.descriptionSuffix;
    expect(suffix).toMatch(/Firearm property/);
    expect(suffix).toMatch(/extra 1d8/);
    expect(suffix).toMatch(/fallback/);
  });
});

describe("kindred BloodPotency", () => {
  it("pools Blood Points with no rest recovery and pulls both spenders", () => {
    // points come back by feeding, so a rest recovery here would be wrong
    const e = build(ClassEnrichers.Kindred.BloodPotency);
    expect(e.override.data.system.uses).toMatchObject({
      max: "@scale.kindred.blood-points",
      recovery: [],
    });
    expect(e.additionalActivities.map((a: any) => a.action.rename[0])).toEqual(["Heal Wounds", "Hunger Sated"]);
    for (const activity of e.additionalActivities) {
      // empty consume target = this item, i.e. the pool itself
      expect(activity.overrides).toEqual({ addItemConsume: true });
    }
  });

  it("keeps the bare scale as the maximum when the character has the Blood Point feats", () => {
    // the feats raise the scale value with an effect, so adding here would count them twice
    const e = build(ClassEnrichers.Kindred.BloodPotency, {
      character: {
        feats: ["Boon of Generations", "Vitae Concentration"].map((name, id) => ({ definition: { id, name } })),
      },
    });
    expect(e.override.data.system.uses.max).toBe("@scale.kindred.blood-points");
  });
});

describe("Kindred class feature consumption targets", () => {
  const CONSUMERS = [
    ["BurningWrath", ClassEnrichers.Kindred.BurningWrath],
    ["FightingFury", ClassEnrichers.Kindred.FightingFury],
    ["LiveFastBeAGoodLookingCorpse", ClassEnrichers.Kindred.LiveFastBeAGoodLookingCorpse],
    ["ProteanRewards", ClassEnrichers.Kindred.ProteanRewards],
  ] as const;

  it.each(CONSUMERS)("%s uses the portable Blood Potency identifier", (_name, Enricher) => {
    expect(build(Enricher).activity.itemConsumeTargetName).toBe("feat:blood-potency");
  });
});

describe("monk ElementalAttunement", () => {
  const Enricher = ClassEnrichers.Monk.ElementalAttunement;

  it("is inert in 2014 and an enchantment in 2024", () => {
    expect(build(Enricher, { is2014: true }).type).toBeNull();
    expect(build(Enricher, { is2014: true }).activity).toEqual({});
    expect(build(Enricher, { is2014: true }).additionalActivities).toEqual([]);
    expect(build(Enricher, { is2014: true }).effects).toEqual([]);

    expect(build(Enricher).type).toBe("enchant");
    expect(build(Enricher).activity.name).toBe("Activate Attunement");
  });

  it("rides the strike and save activities off the enchantment by stable id", () => {
    // the effect names these ids, so a rename in one place silently unlinks them
    const e = build(Enricher);
    expect(e.additionalActivities.map((a: any) => a.overrides.id)).toEqual(["ddbElementStriAt", "ddbElementStriSa"]);
    expect(e.effects[0].data.flags.ddbimporter.activityRiders).toEqual(["ddbElementStriAt", "ddbElementStriSa"]);
  });
});

describe("monk Combo", () => {
  const Enricher = ClassEnrichers.Monk.Combo;

  it("spends Focus only to begin the combo", () => {
    const e = build(Enricher);
    expect(e.activity).toMatchObject({ name: "Begin Combo", addItemConsume: true, itemConsumeTargetName: "Monk's Focus" });
    expect(e.additionalActivities.map((a: any) => [a.id, a.overrides.name, a.overrides.noConsumeTargets])).toEqual([
      ["ddbComboSecondHt", "Combo: Second Hit", true],
      ["ddbComboThirdHit", "Combo: Third Hit", true],
    ]);
  });

  it("stacks one Unarmed Strike attack rule per stage until the end of the turn", () => {
    const effects = build(Enricher).effects;
    expect(effects.map((hint: any) => hint.activityMatch)).toEqual(["Begin Combo", "Combo: Second Hit", "Combo: Third Hit"]);
    for (const hint of effects) {
      expect(hint.options.expiry).toBe("turnEnd");
      expect(hint.ac5eChanges).toBeUndefined();
      expect(hint.changes).toEqual([
        expect.objectContaining({
          key: "attack",
          type: "dnd5e.bonus",
          value: "2",
          conditions: JSON.stringify({ k: "roll.attack.classification", o: "in", v: ["unarmed", "natural"] }),
        }),
      ]);
    }
  });
});

describe("monk Warrior of the Street features", () => {
  it("K.O. spends its own use and restores it with 5 Focus", () => {
    const e = build(ClassEnrichers.Monk.KO);
    expect(e.activity).toMatchObject({ name: "K.O.", addItemConsume: true });
    expect(e.activity.itemConsumeTargetName).toBeUndefined();
    const [restore] = e.additionalActivities;
    expect(restore.id).toBe("ddbKORestoreUse1");
    expect(restore.overrides).toMatchObject({ itemConsumeTargetName: "Monk's Focus", itemConsumeValue: "5" });
    expect(restore.overrides.additionalConsumptionTargets).toEqual([expect.objectContaining({ type: "itemUses", target: "", value: "-1" })]);
    expect(e.effects).toEqual([expect.objectContaining({ activityMatch: "K.O.", statuses: ["Unconscious"] })]);
  });

  it("Air Dash takes no action and grants flight plus a native melee attack advantage", () => {
    const e = build(ClassEnrichers.Monk.AirDash);
    expect(e.activity.activationType).toBe("special");
    const [flight, advantage] = e.effects;
    expect(flight.changes[0]).toMatchObject({ key: "system.attributes.movement.speeds.fly", value: "@attributes.movement.speeds.walk" });
    expect(advantage.options.expiry).toBe("turnEnd");
    expect(advantage.changes[0]).toMatchObject({
      key: "attack",
      type: "dnd5e.advantage",
      conditions: JSON.stringify({ k: "roll.attack.type", o: "exact", v: "melee" }),
    });
  });

  it("Iron Fist builds no activity", () => {
    const e = build(ClassEnrichers.Monk.IronFist);
    expect(e.stopDefaultActivity).toBe(true);
    expect(e.useDefaultAdditionalActivities).toBe(false);
  });

  it("the Special Moves actions fix their activities and scope Prone to Uppercut", () => {
    expect(build(ClassEnrichers.Monk.SpecialMoveGuardBreaker).activity.data.damage.parts[0].custom.formula).toBe("@abilities.dex.mod");
    expect(build(ClassEnrichers.Monk.SpecialMoveEnergyBlast).activity).toMatchObject({ activationType: "special", data: { damage: { onSave: "half" } } });
    expect(build(ClassEnrichers.Monk.SpecialMoveUppercut).effects).toEqual([
      expect.objectContaining({ activityMatch: "Uppercut", statuses: ["Prone"] }),
    ]);
  });
});

describe("monster-hunter CloseQuarters", () => {
  it("rolls the subclass Close Quarters damage scale", () => {
    const e = build(ClassEnrichers.MonsterHunter.CloseQuarters);
    expect(e.activity.data.damage.parts[0].custom.formula)
      .toBe("@scale.carver-guild.close-quarters-damage");
    expect(e.activity.allowCritical).toBe(false);
    expect(e.effects[0].ac5eChanges[0].key).toBe("flags.automated-conditions-5e.attack.disadvantage");
  });
});

// same shape as pugilist DreadHand: the aura upgrade and the inspiration grant hang off the
// "Imbue Aura of Protection" choice option, so DDB omits them unless the toggle is on
describe("paladin PartyAnimal", () => {
  const Enricher = ClassEnrichers.Paladin.PartyAnimal;

  it("builds all three activities itself rather than from DDB actions", () => {
    const e = build(Enricher);
    expect(e.activity.name).toBe("Imbue Aura of Protection");
    expect(e.activity.activationType).toBe("bonus");
    expect(e.activity.addItemConsume).toBe(true);
    expect(e.activity.data.duration).toEqual({ value: "10", units: "minute" });
    expect(e.additionalActivities.map((a: any) => a.init?.name))
      .toEqual(["Aura of Fraternity: Party Animal", "Grant Heroic Inspiration"]);
    expect(e.additionalActivities.some((a: any) => a.action)).toBe(false);
  });

  it("upgrades the Aura of Fraternity die to 1d8", () => {
    expect(build(Enricher).additionalActivities[0].build.rollOverride)
      .toMatchObject({ formula: "1d8", name: "Roll" });
  });

  it("is inert on the action", () => {
    expect(build(Enricher, { isAction: true }).type).toBeNull();
    expect(build(Enricher, { isAction: true }).additionalActivities).toEqual([]);
  });
});

describe("paladin SacredWeapon", () => {
  const Enricher = ClassEnrichers.Paladin.SacredWeapon;

  it("uses the 2014 light radii and the larger 2024 ones", () => {
    const light = (e: any): Record<string, string> => Object.fromEntries(
      e.effects.flatMap((effect: any) => effect.changes ?? [])
        .filter((c: any) => c.key === "token.light.dim" || c.key === "token.light.bright")
        .map((c: any) => [c.key, c.value]),
    );
    expect(light(build(Enricher, { is2014: true }))).toMatchObject({ "token.light.dim": "5", "token.light.bright": "0" });
    expect(light(build(Enricher))).toMatchObject({ "token.light.dim": "40", "token.light.bright": "20" });
  });

  it("keeps the light toggle out of consumption in both rulesets", () => {
    for (const is2014 of [true, false]) {
      expect(build(Enricher, { is2014 }).override.ignoredConsumptionActivities).toEqual(["Sacred Weapon Light Toggle"]);
    }
  });
});

describe("pugilist BrawlersBestFriend", () => {
  it("summons a hound scaled off pugilist levels", () => {
    const e = build(ClassEnrichers.Pugilist.BrawlersBestFriend);
    expect(e.type).toBe("summon");
    expect(e.activity.data.bonuses).toMatchObject({
      ac: "@abilities.con.mod",
      hd: "@classes.pugilist.levels",
      hp: "@classes.pugilist.levels * 5",
    });
    expect(e.activity.data.match.ability).toBe("con");
    expect(e.activity.data.visibility).toEqual({ identifier: "pugilist" });
    // the long rest summon spends only its own daily use, never the revive's Moxie
    expect(e.activity).toMatchObject({ noConsumeTargets: true, addActivityConsume: true });
    // the restore spends Moxie and summons again, skipping the summon's own daily use
    const restore = e.additionalActivities.find((a: any) => a.init.name === "Restore Hound With Moxie");
    expect(restore.overrides.data.activity.id).toBe(e.activity.id);
  });

  it("enchants the hound's Bite with Coordinated Attack's Force option from level 6", () => {
    const e = build(ClassEnrichers.Pugilist.BrawlersBestFriend);
    const benefits = e.additionalActivities.find((a: any) => a.init.name === "Hound Benefits");
    expect(benefits.init.type).toBe("enchant");
    expect(benefits.overrides.data.visibility).toEqual({ identifier: "pugilist", level: { min: 6, max: null } });
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({ type: "enchant", activityMatch: "Hound Benefits" });
    expect(e.effects[0].changes).toEqual([expect.objectContaining({ key: "system.damage.base.types", value: "force" })]);
    expect(build(ClassEnrichers.Pugilist.CoordinatedAttack).override.descriptionSuffix).toContain("Hound Benefits");
  });

  it("Mutt with Moxie says to apply Brace Up's roll to the hound too", () => {
    const e = build((ClassEnrichers.Pugilist as any).MuttWithMoxie);
    expect(e.override.descriptionSuffix).toContain("Brace Up");
    expect(e.override.descriptionSuffix).toContain("hound's token");
  });

  it("Off the Chain gives the hound temporary HP and Speed; the restore spends 3 Moxie", () => {
    const OffTheChain = (ClassEnrichers.Pugilist as any).OffTheChain;
    const e = build(OffTheChain, { name: "Off the Chain" });
    expect(e.type).toBe("heal");
    expect(e.activity).toMatchObject({ activationType: "reaction", targetCount: 1 });
    expect(e.activity.data.healing).toMatchObject({ types: ["temphp"], custom: { formula: "5 * @classes.pugilist.levels" } });
    expect(e.effects[0]).toMatchObject({ activityMatch: "Off the Chain", options: { durationSeconds: 60 } });
    expect(e.effects[0].changes).toEqual([expect.objectContaining({ key: "system.attributes.movement.bonus", value: "15" })]);
    expect(e.additionalActivities).toHaveLength(1);
    const restore = e.additionalActivities[0];
    expect(restore.init).toEqual({ name: "Restore Off the Chain", type: "utility" });
    expect(restore.build.activationOverride.type).toBe("none");
    expect(restore.overrides.noConsumeTargets).toBeUndefined();
    expect(restore.overrides.data.consumption.targets.map((t: any) => [t.target, t.value])).toEqual([["", "-1"], ["moxie", "3"]]);
  });
});

// the audit harness runs module-free, so its worksheet shows neither the ATL nor the AC5e
// half of this effect; the value strings are pinned here instead
describe("pugilist GrotesqueGrowth", () => {
  const Enricher = ClassEnrichers.Pugilist.GrotesqueGrowth;

  it("grants the Enlarge benefits on the feature and nothing on the action", () => {
    const e = build(Enricher);
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0]).toMatchObject({ name: "Grotesque Growth", options: { durationSeconds: 60 } });
    expect(e.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.traits.size", "1"],
      ["system.abilities.str.check.roll.mode", "1"],
      ["system.abilities.str.save.roll.mode", "1"],
      ["system.rolls.damage.mwak.bonus", "1d4"],
      ["system.rolls.damage.rwak.bonus", "1d4"],
    ]);
    // the "Grotesque Growth" action resolves to this enricher too and is merged into the
    // feature, so emitting there as well would apply the growth twice
    expect(build(Enricher, { isAction: true }).effects).toEqual([]);
  });

  it("only the activation applies the growth, not the exhaustion restore", () => {
    // "Restore Grotesque Growth" buys the use back with a level of Exhaustion, it does not
    // end the effect, so it must not be an activity the effect links to
    expect(build(Enricher).effects[0].activitiesMatch).toEqual(["Grotesque Growth"]);
  });

  it("builds both activities itself rather than from DDB actions", () => {
    const e = build(Enricher);
    expect(e.activity.name).toBe("Grotesque Growth");
    expect(e.activity.addItemConsume).toBe(true);
    expect(e.additionalActivities.map((a: any) => a.init?.name)).toEqual(["Restore Grotesque Growth"]);
    // DDB renamed this action and hangs it off the sheet copy of the feature, so a name
    // lookup silently produced a feature with the activation alone
    expect(e.additionalActivities.some((a: any) => a.action)).toBe(false);
    expect(e.additionalActivities[0].build.consumptionOverride.targets[0])
      .toMatchObject({ type: "itemUses", value: -1 });
    expect(build(Enricher, { isAction: true }).additionalActivities).toEqual([]);
    expect(build(Enricher, { isAction: true }).type).toBeNull();
  });

  it("grows one size category and sets a 10 foot reach for AC5e", () => {
    const e = build(Enricher);
    // one size step on the actor; dnd5e derives the token dimensions from size
    expect(e.effects[0].changes[0]).toMatchObject({ key: "system.traits.size", type: "add", value: "1" });
    expect(e.effects[0].tokenChanges).toBeUndefined();
    expect(e.effects[0].ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.range",
      value: "reach=10",
    });
  });
});

// Revenging Strike, Unslakeable Bloodlust and Whirlwind of Violence hang off the Dread Hand
// "Activate" choice option, so DDB omits them entirely unless the toggle is on. The mule
// captures were all taken with it on, which is why the audit never saw this.
describe("pugilist DreadHand", () => {
  const Enricher = ClassEnrichers.Pugilist.DreadHand;

  it("builds all four activities itself rather than from DDB actions", () => {
    const e = build(Enricher);
    expect(e.activity.name).toBe("Activate Dread Hand");
    expect(e.activity.addItemConsume).toBe(true);
    expect(e.activity.data.duration).toEqual({ value: "1", units: "minute" });
    expect(e.additionalActivities.map((a: any) => a.init?.name))
      .toEqual(["Revenging Strike", "Unslakeable Bloodlust", "Whirlwind of Violence"]);
    expect(e.additionalActivities.some((a: any) => a.action)).toBe(false);
  });

  it("makes Revenging Strike a reaction unarmed strike", () => {
    const strike = build(Enricher).additionalActivities[0];
    expect(strike.init.type).toBe("attack");
    expect(strike.build.activationOverride.type).toBe("reaction");
    expect(strike.build.rangeOverride).toMatchObject({ value: 5, units: "ft" });
    expect(strike.build.damageParts[0].custom.formula)
      .toBe("@scale.pugilist.fisticuffs + @abilities.str.mod");
  });

  it("does not spend the Dread Hand use on Whirlwind of Violence", () => {
    // the DDB action carried a limitedUse that consumed the feature's own use, which is wrong:
    // Whirlwind of Violence is free and once per turn
    const whirlwind = build(Enricher).additionalActivities[2];
    expect(whirlwind.build.generateConsumption).toBe(false);
  });

  it("is inert on the action", () => {
    expect(build(Enricher, { isAction: true }).type).toBeNull();
    expect(build(Enricher, { isAction: true }).activity).toEqual({});
    expect(build(Enricher, { isAction: true }).additionalActivities).toEqual([]);
  });
});

/**
 * The whole set of features whose activities DDB hangs off an "Activate X" choice option.
 * That option's actions are absent from the payload of any character who has not switched
 * the toggle on, so the enricher has to build the activities itself; naming a DDB action, or
 * leaving default action matching to find one, silently costs the feature the activity.
 *
 * The class audit replays each fixture with the toggles cleared and fails on a loss, but it
 * skips in CI (its fixtures are a private submodule), which makes this the guard that runs on
 * a PR. Activity names are pinned so a rename cannot quietly drop one.
 */
describe("toggle-gated features build their own activities", () => {
  const CASES: [string, any, string | null, string[]][] = [
    ["druid PetalDance", ClassEnrichers.Druid.PetalDance, "Conjure Petals",
      ["Petal Dance: Lunge", "Petal Dance: Protection"]],
    ["druid SymbioticBiosphere", ClassEnrichers.Druid.SymbioticBiosphere, "Symbiotic Biosphere: Release Pheromones",
      ["Symbiotic Biosphere: Retaliate"]],
    ["kindred FightingFury", ClassEnrichers.Kindred.FightingFury, "Fighting Fury",
      ["Fighting Fury: Swiftness"]],
    ["kindred LiveFastBeAGoodLookingCorpse", ClassEnrichers.Kindred.LiveFastBeAGoodLookingCorpse,
      "Live Fast, Be a Good Looking Corpse: Rapidity", ["Live Fast, Be a Good Looking Corpse: Rapidity (Turns)"]],
    ["kindred ProteanRewards", ClassEnrichers.Kindred.ProteanRewards, "Protean Rewards: Flesh of Marble",
      ["Gifts of Survival: Feral Fortitude (Flesh of Marble)"]],
    ["paladin AvatarOfNourishment", ClassEnrichers.Paladin.AvatarOfNourishment, "Avatar of Nourishment",
      ["Avatar of Nourishment: Restoration", "Avatar of Nourishment: Temp HP", "Avatar of Nourishment: Protection"]],
    ["paladin FormOfTheRiver", ClassEnrichers.Paladin.FormOfTheRiver, "Enter Form of the River",
      ["Aura of the River: Push Damage"]],
    ["paladin MythicSwashbuckler", ClassEnrichers.Paladin.MythicSwashbuckler, "Mythic Swashbuckler",
      ["Dash", "Disengage", "Swashbuckler Advantage"]],
    ["paladin PartyAnimal", ClassEnrichers.Paladin.PartyAnimal, "Imbue Aura of Protection",
      ["Aura of Fraternity: Party Animal", "Grant Heroic Inspiration"]],
    ["pugilist AuraOfResilience", ClassEnrichers.Pugilist.AuraOfResilience, "Aura of Resilience", []],
    ["pugilist DreadHand", ClassEnrichers.Pugilist.DreadHand, "Activate Dread Hand",
      ["Revenging Strike", "Unslakeable Bloodlust", "Whirlwind of Violence"]],
    ["pugilist GrotesqueGrowth", ClassEnrichers.Pugilist.GrotesqueGrowth, "Grotesque Growth",
      ["Restore Grotesque Growth"]],
    ["ranger FifthManifestation", ClassEnrichers.Ranger.FifthManifestation, "5th Manifestation",
      ["5th Manifestation: Corruption Strike"]],
    // a passive form with no activation of its own, so no base activity
    ["ranger Lycanthrope", ClassEnrichers.Ranger.Lycanthrope, null, ["Claws (Str.)", "Claws (Dex.)"]],
    ["sorcerer SandForm", ClassEnrichers.Sorcerer.SandForm, "Sand Form (Enter)",
      ["Sand Form (Damage Resistance)"]],
  ];

  it.each(CASES)("%s builds its activities without naming a DDB action", (_label, Enricher, base, additional) => {
    const e = build(Enricher);
    // AuraOfResilience has a base activity only, so it leaves the getter at its null default
    const hints = e.additionalActivities ?? [];
    expect(e.activity?.name ?? null).toBe(base);
    expect(hints.map((a: any) => a.init?.name)).toEqual(additional);
    expect(hints.some((a: any) => a.action)).toBe(false);
  });

  it.each(CASES)("%s stays inert on the action document", (_label, Enricher) => {
    const e = build(Enricher, { isAction: true });
    expect(e.type).toBeNull();
    expect(e.additionalActivities ?? []).toEqual([]);
  });

  it.each([
    ["druid PetalDance", ClassEnrichers.Druid.PetalDance, "Petal Dance: Protection",
      "@classes.druid.levels + @abilities.wis.mod", ["healing"]],
    ["paladin AvatarOfNourishment", ClassEnrichers.Paladin.AvatarOfNourishment, "Avatar of Nourishment: Restoration",
      "max(@abilities.cha.mod, 1)", ["healing"]],
    ["paladin AvatarOfNourishment", ClassEnrichers.Paladin.AvatarOfNourishment, "Avatar of Nourishment: Temp HP",
      "max(@abilities.cha.mod, 1)", ["temphp"]],
  ] as [string, any, string, string, string[]][])("%s rolls %s as a heal", (_label, Enricher, name, formula, types) => {
    const hint = build(Enricher).additionalActivities.find((a: any) => a.init?.name === name);
    expect(hint.init.type).toBe("heal");
    expect(hint.build.generateHealing).toBe(true);
    expect(hint.build.healingPart.custom.formula).toBe(formula);
    expect(hint.build.healingPart.types).toEqual(types);
  });
});

describe("toggle-gated helpers retain their DDB action snippets", () => {
  const CASES: [string, any, [string, string][]][] = [
    ["barbarian VitalityOfTheTree", ClassEnrichers.Barbarian.VitalityOfTheTree,
      [["Life-Giving Force", "Life-Giving Force"]]],
    ["blood hunter HybridTransformation", ClassEnrichers.BloodHunter.HybridTransformation,
      [["Bloodlust", "Bloodlust"]]],
    ["druid PetalDance", ClassEnrichers.Druid.PetalDance, [
      ["Petal Dance: Lunge", "Petal Dance: Lunge"],
      ["Petal Dance: Protection", "Petal Dance: Protection"],
    ]],
    ["druid SymbioticBiosphere", ClassEnrichers.Druid.SymbioticBiosphere,
      [["Symbiotic Biosphere: Retaliate", "Symbiotic Biosphere: Retaliate"]]],
    ["kindred FightingFury", ClassEnrichers.Kindred.FightingFury,
      [["Fighting Fury: Swiftness", "Fighting Fury: Swiftness"]]],
    ["kindred ProteanRewards", ClassEnrichers.Kindred.ProteanRewards, [[
      "Gifts of Survival: Feral Fortitude (Flesh of Marble)",
      "Gifts of Survival: Feral Fortitude (Flesh of Marble)",
    ]]],
    ["paladin AvatarOfNourishment", ClassEnrichers.Paladin.AvatarOfNourishment, [
      ["Avatar of Nourishment: Restoration", "Avatar of Nourishment: Restoration"],
      ["Avatar of Nourishment: Temp HP", "Avatar of Nourishment: Restoration"],
      ["Avatar of Nourishment: Protection", "Avatar of Nourishment: Protection"],
    ]],
    ["paladin BurningSpirit", ClassEnrichers.Paladin.BurningSpirit, [
      ["Vengeful Flame", "Vengeful Flame"],
      ["Restore Burning Spirit", "Restore Burning Spirit"],
    ]],
    ["paladin MythicSwashbuckler", ClassEnrichers.Paladin.MythicSwashbuckler, [
      ["Dash", "Dash"],
      ["Disengage", "Disengage"],
      ["Swashbuckler Advantage", "Swashbuckler Advantage"],
    ]],
    ["paladin PartyAnimal", ClassEnrichers.Paladin.PartyAnimal, [
      ["Aura of Fraternity: Party Animal", "Aura of Fraternity: Party Animal"],
      ["Grant Heroic Inspiration", "Grant Heroic Inspiration"],
    ]],
    ["pugilist DreadHand", ClassEnrichers.Pugilist.DreadHand,
      [["Whirlwind of Violence", "Whirlwind of Violence"]]],
    ["ranger FifthManifestation", ClassEnrichers.Ranger.FifthManifestation,
      [["5th Manifestation: Corruption Strike", "5th Manifestation: Corruption Strike"]]],
    ["ranger Lycanthrope", ClassEnrichers.Ranger.Lycanthrope, [
      ["Claws (Str.)", "Claws (Str.)"],
      ["Claws (Dex.)", "Claws (Dex.)"],
    ]],
    ["ranger TakeGhastlyForm", ClassEnrichers.Ranger.TakeGhastlyForm,
      [["Unnerving Aura", "Unnerving Aura"]]],
    ["ranger WrathOfTheWild", ClassEnrichers.Ranger.WrathOfTheWild,
      [["Unnerving Aura", "Unnerving Aura"]]],
    ["sorcerer SandForm", ClassEnrichers.Sorcerer.SandForm,
      [["Sand Form (Damage Resistance)", "Sand Form (Damage Resistance)"]]],
  ];

  it.each(CASES)("%s selects the source action for every synthesized helper", (_label, Enricher, expected) => {
    const hints = build(Enricher).additionalActivities;
    // `true` derives the lookup from the activity name (and the parser type),
    // so the effective lookup name is the init/overrides name in that case.
    const lookups = hints
      .filter((hint: any) => hint.overrides?.useActivitySnippet)
      .map((hint: any) => [
        hint.init.name,
        hint.overrides.useActivitySnippet === true
          ? hint.overrides.name ?? hint.init.name
          : hint.overrides.useActivitySnippet.name,
      ]);

    expect(lookups).toEqual(expected);
  });
});

describe("formatted-section fallback helpers", () => {
  it.each([
    ["druid WoodWose", ClassEnrichers.Druid.WoodWose, "Elderwood Sap"],
    ["paladin NobleScion", ClassEnrichers.Paladin.NobleScion, "Minor Wish"],
    ["pugilist DreadHand", ClassEnrichers.Pugilist.DreadHand, "Revenging Strike"],
    ["pugilist DreadHand", ClassEnrichers.Pugilist.DreadHand, "Unslakeable Bloodlust"],
  ] as [string, any, string][])("%s lets %s use the parent section fallback", (_label, Enricher, name) => {
    const hint = build(Enricher).additionalActivities.find((entry: any) => entry.init?.name === name);

    expect(hint).toBeDefined();
    expect(hint.overrides?.useActivitySnippet).toBeUndefined();
  });
});

describe("primary activities with narrower DDB action snippets", () => {
  const CASES: [string, any, string][] = [
    ["barbarian ManeuverShapeOfTheBehemoth", ClassEnrichers.Barbarian.ManeuverShapeOfTheBehemoth,
      "Embody Behemoth"],
    ["barbarian Permafrost", ClassEnrichers.Barbarian.Permafrost, "Extend Rage"],
    ["bard DazzlingFootwork", ClassEnrichers.Bard.DazzlingFootwork, "Bardic Damage"],
    ["bard UnbreakableMajesty", ClassEnrichers.Bard.UnbreakableMajesty, "Assume Unbreakable Majesty"],
    ["blood hunter AetherWalk", ClassEnrichers.BloodHunter.AetherWalk, "Aether Walk"],
    ["blood hunter BloodCurseOfBinding", ClassEnrichers.BloodHunter.BloodCurseOfBinding,
      "Blood Curse of Binding"],
    ["blood hunter BloodCurseOfBloatedAgony", ClassEnrichers.BloodHunter.BloodCurseOfBloatedAgony,
      "Blood Curse of Bloated Agony"],
    ["blood hunter BloodCurseOfCorrosion", ClassEnrichers.BloodHunter.BloodCurseOfCorrosion,
      "Blood Curse of Corrosion"],
    ["blood hunter BloodCurseOfExposure", ClassEnrichers.BloodHunter.BloodCurseOfExposure,
      "Blood Curse of Exposure"],
    ["blood hunter BloodCurseOfTheAnxious", ClassEnrichers.BloodHunter.BloodCurseOfTheAnxious,
      "Blood Curse of the Anxious"],
    ["blood hunter BloodCurseOfTheExorcist", ClassEnrichers.BloodHunter.BloodCurseOfTheExorcist,
      "Blood Curse of the Exorcist"],
    ["blood hunter BloodCurseOfTheFallenPuppet", ClassEnrichers.BloodHunter.BloodCurseOfTheFallenPuppet,
      "Blood Curse of the Fallen Puppet"],
    ["blood hunter BloodCurseOfTheMarked", ClassEnrichers.BloodHunter.BloodCurseOfTheMarked,
      "Blood Curse of the Marked"],
    ["blood hunter BloodCurseOfTheSouleater", ClassEnrichers.BloodHunter.BloodCurseOfTheSouleater,
      "Blood Curse of the Souleater"],
    ["blood hunter RiteFocusTheArchfey", ClassEnrichers.BloodHunter.RiteFocusTheArchfey,
      "Rite Focus - The Archfey"],
    ["blood hunter RiteFocusTheCelestial", ClassEnrichers.BloodHunter.RiteFocusTheCelestial,
      "Rite Focus - The Celestial"],
    ["blood hunter RiteFocusTheFathomless", ClassEnrichers.BloodHunter.RiteFocusTheFathomless,
      "Rite Focus - The Fathomless"],
    ["blood hunter RiteFocusTheGenie", ClassEnrichers.BloodHunter.RiteFocusTheGenie,
      "Rite Focus - The Genie"],
    ["blood hunter RiteFocusTheGreatOldOne", ClassEnrichers.BloodHunter.RiteFocusTheGreatOldOne,
      "Rite Focus - The Great Old One"],
    ["blood hunter RiteFocusTheHexblade", ClassEnrichers.BloodHunter.RiteFocusTheHexblade,
      "Rite Focus - The Hexblade"],
    ["blood hunter RiteFocusTheUndead", ClassEnrichers.BloodHunter.RiteFocusTheUndead,
      "Rite Focus - The Undead"],
    ["blood hunter RiteFocusTheUndying", ClassEnrichers.BloodHunter.RiteFocusTheUndying,
      "Rite Focus - The Undying"],
    ["druid AncientProtector", ClassEnrichers.Druid.AncientProtector, "Vengeance of the Elders"],
    ["druid PetalDance", ClassEnrichers.Druid.PetalDance, "Conjure Petals"],
    ["druid StarryForm", ClassEnrichers.Druid.StarryForm, "Assume Starry Form"],
    ["druid SymbioticBiosphere", ClassEnrichers.Druid.SymbioticBiosphere,
      "Symbiotic Biosphere: Release Pheromones"],
    ["druid WoodWose", ClassEnrichers.Druid.WoodWose, "Wood Wose"],
    ["kindred LiveFastBeAGoodLookingCorpse", ClassEnrichers.Kindred.LiveFastBeAGoodLookingCorpse,
      "Live Fast, Be a Good Looking Corpse: Rapidity"],
    ["kindred ProteanRewards", ClassEnrichers.Kindred.ProteanRewards,
      "Protean Rewards: Flesh of Marble"],
    ["paladin AvatarOfNourishment", ClassEnrichers.Paladin.AvatarOfNourishment, "Avatar of Nourishment"],
    ["paladin BurningSpirit", ClassEnrichers.Paladin.BurningSpirit, "Activate Burning Spirit"],
    ["paladin MythicSwashbuckler", ClassEnrichers.Paladin.MythicSwashbuckler, "Mythic Swashbuckler"],
    ["paladin NobleScion", ClassEnrichers.Paladin.NobleScion, "Activate Noble Scion"],
    ["paladin PartyAnimal", ClassEnrichers.Paladin.PartyAnimal, "Imbue Aura of Protection"],
    ["pugilist GrotesqueGrowth", ClassEnrichers.Pugilist.GrotesqueGrowth, "Grotesque Growth"],
    ["ranger FifthManifestation", ClassEnrichers.Ranger.FifthManifestation, "5th Manifestation"],
    ["ranger SetTrapMiasma", ClassEnrichers.Ranger.SetTrapMiasma, "Create Magical Trap"],
    ["ranger WrathOfTheWild", ClassEnrichers.Ranger.WrathOfTheWild, "Take Ghastly Form"],
    ["sorcerer InnateSorcery", ClassEnrichers.Sorcerer.InnateSorcery, "Innate Sorcery"],
  ];

  it.each(CASES)("%s selects %s", (_label, Enricher, name) => {
    const activity = build(Enricher).activity;
    const hint = activity.useActivitySnippet;
    // `true` derives the lookup name from the activity's own name; the object
    // form is retained where the activity name is not the action name.
    const lookupName = hint === true ? activity.name : hint?.name;

    expect(hint).toBeTruthy();
    expect(lookupName).toBe(name);
  });

  it.each([
    ["barbarian BolsteringMagic", ClassEnrichers.Barbarian.BolsteringMagic],
    ["fighter ActionSurge", ClassEnrichers.Fighter.ActionSurge],
    ["monk HandOfHealing", ClassEnrichers.Monk.HandOfHealing],
    ["monk HandOfUltimateMercy", ClassEnrichers.Monk.HandOfUltimateMercy],
    ["paladin DreadLord", ClassEnrichers.Paladin.DreadLord],
    ["paladin FormOfTheRiver", ClassEnrichers.Paladin.FormOfTheRiver],
    ["sorcerer SandForm", ClassEnrichers.Sorcerer.SandForm],
  ] as [string, any][])("%s keeps the complete parent feature snippet", (_label, Enricher) => {
    expect(build(Enricher).activity.useActivitySnippet).toBeUndefined();
  });
});

describe("ranger FoeSlayer", () => {
  const Enricher = ClassEnrichers.Ranger.FoeSlayer;

  it("is a midi optional bonus in 2014 and an enchantment in 2024", () => {
    const legacy = build(Enricher, { is2014: true });
    expect(legacy.type).toBeNull();
    expect(legacy.activity).toEqual({});
    expect(legacy.effects[0].midiOptionalChanges[0].data["damage.mwak"]).toBe("@abilities.wis.mod");

    const modern = build(Enricher);
    expect(modern.type).toBe("enchant");
    expect(modern.activity.data.restrictions).toEqual({ type: "spell", allowMagical: true, categories: [], properties: [] });
    expect(modern.effects[0]).toMatchObject({ name: "Foe Slayer", type: "enchant" });
    expect(modern.effects[0].changes.map((c: any) => c.key)).toEqual(["name", "system.damage.parts"]);
  });
});

// makeEnricherData always supplies an empty document, so these exercise the
// weapon branch; the feat branch keys off document.type and is out of reach here.
describe("rogue Cunning Strike and Devious Strikes durations", () => {
  const duration = (a: any) => a.build.durationOverride;

  it("lasts a minute only where the rules say so", () => {
    const cunning = build(ClassEnrichers.Rogue.CunningStrike);
    expect(cunning.activity.data.duration).toEqual({ value: "1", units: "minute" });
    for (const a of cunning.additionalActivities) expect(duration(a)).toEqual({ value: "", units: "inst" });
    expect(cunning.effects.find((e: any) => e.name === "Prone").options.durationSeconds).toBeNull();

    const devious = build(ClassEnrichers.Rogue.DeviousStrikes);
    const byName = Object.fromEntries(devious.additionalActivities.map((a: any) => [a.init.name, a]));
    expect(duration(byName["Obscure"])).toEqual({ value: "", units: "inst" });
    expect(byName["Modified Sneak Attack Damage"]).toBeUndefined();
    expect(cunning.additionalActivities.map((a: any) => a.init.name)).not.toContain("Modified Sneak Attack Damage");
  });

  it("ends Dazed and Blinded at the end of the target's next turn", () => {
    const effects = build(ClassEnrichers.Rogue.DeviousStrikes).effects;
    for (const [name, activity] of [["Dazed", "Daze"], ["Blinded", "Obscure"]]) {
      const effect = effects.find((e: any) => e.name === name);
      expect(effect.activityMatch).toBe(activity);
      expect(effect.options.expiry).toBe("targetEnd");
    }
  });
});

describe("rogue Cunning Sneak Attack", () => {
  it("lives on 2024 Sneak Attack from Rogue 5 and spends its use", () => {
    const [cunning] = build(ClassEnrichers.Rogue.SneakAttack).additionalActivities;
    expect(cunning.init).toMatchObject({ name: "Cunning Sneak Attack", type: "damage" });
    expect(cunning.build.durationOverride).toEqual({ value: "", units: "inst" });
    expect(cunning.build.damageParts[0].custom.formula).toBe("(@scale.rogue.sneak-attack.number - @scaling)d6");
    expect(cunning.overrides).toMatchObject({
      addItemConsume: true,
      addConsumptionScalingMax: "@scale.rogue.sneak-attack.number",
      data: { visibility: { identifier: "rogue", level: { min: 5, max: null } } },
    });
  });

  it("is absent for 2014 and for other classes' Sneak Attack", () => {
    expect(build(ClassEnrichers.Rogue.SneakAttack, { is2014: true }).additionalActivities).toEqual([]);
    expect(build(ClassEnrichers.Messenger.SneakAttack).additionalActivities).toEqual([]);
  });
});

describe("rogue UseMagicDeviceScroll", () => {
  it("sets the check DC to 10 plus the scaled spell level", () => {
    const enricher = build(ClassEnrichers.Rogue.UseMagicDeviceScroll);
    expect(enricher.activity.data.check.dc).toEqual({ calculation: "", formula: "10 + @scaling" });
    expect(enricher.activity.addConsumptionScalingMax).toBe("9");
  });
});

describe("rogue PsychicBlade", () => {
  const Enricher = ClassEnrichers.Rogue.PsychicBlade;
  const buildWeapon = () => build(Enricher, {
    klass: "Rogue",
    data: { system: { properties: ["mgc"] } },
  });

  it("builds the blade as its own weapon", () => {
    expect(buildWeapon().override.data.name).toBe("Psychic Blade");
  });

  it("only applies to a rogue", () => {
    expect(build(Enricher, { klass: "Fighter" }).override).toBeNull();
  });

  it("retypes the blade to a simple melee weapon", () => {
    const system = buildWeapon().override.data.system;
    expect(system.type).toEqual({ value: "simpleM" });
    expect(system["type.value"]).toBeUndefined();
  });

  it("keeps the finesse and thrown properties alongside the parsed ones", () => {
    expect(buildWeapon().override.data.system.properties).toEqual(["fin", "thr", "mgc"]);
  });
});

describe("rogue Psychic Teleportation", () => {
  it("rolls the Psionic Energy Die before offering a maximum-range native teleport", () => {
    const e = build(ClassEnrichers.Rogue.SoulBladesPsychicTeleportation);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({
      name: "Roll Psychic Teleportation Distance",
      data: {
        roll: {
          formula: "@scale.soulknife.die.die * 10",
          name: "Roll Distance Die (multiply by 10 feet)",
        },
      },
    });

    const [teleport] = e.additionalActivities;
    expect(teleport.init).toEqual({ name: "Psychic Teleportation", type: "teleport" });
    expect(teleport.build).toMatchObject({
      generateConsumption: false,
      rangeOverride: {
        value: "10 * @scale.soulknife.die.faces",
        units: "ft",
      },
      activationOverride: { type: "special" },
      targetOverride: { prompt: false, affects: { count: "1", type: "self" } },
    });
    expect(teleport.overrides).toMatchObject({ noConsumeTargets: true });
    expect(e.override.ignoredConsumptionActivities).toEqual(["Psychic Teleportation"]);
  });

  it("keeps the planner free when the action activities are folded into Soul Blades", () => {
    const e = build(ClassEnrichers.Rogue.SoulBlades);
    expect(e.override.ignoredConsumptionActivities).toEqual(["Psychic Teleportation"]);
  });

  it.each([
    [false, "Psychic Blades: Homing Strikes"],
    [true, "Soul Blades: Homing Strikes"],
  ])("loads the %s Homing Strikes action's unique snippet onto the copied activity", (is2014, name) => {
    const [homingStrikes] = build(ClassEnrichers.Rogue.SoulBlades, { is2014 }).additionalActivities;

    expect(homingStrikes).toMatchObject({
      action: { name, type: "class" },
      overrides: {
        useActivitySnippet: { name, type: "class" },
      },
    });
  });
});

describe("rogue TokensOfTheDeparted", () => {
  const Enricher = ClassEnrichers.Rogue.TokensOfTheDeparted;

  it("builds Wails from the one DDB action name the character has", () => {
    // name matching ignores case, so "Wails From the Grave" and "Wails from the Grave" were the same
    // action built twice; the first name present is used, else the canonical one
    const wails = (enricher: any) => enricher.additionalActivities
      .filter((a: any) => a.action?.rename?.[0] === "Wails From the Grave")
      .map((a: any) => a.action.name);
    const only2024 = build(Enricher, { actions: { class: [{ name: "Wails from the Grave" }] } });
    expect(wails(only2024)).toEqual(["Wails from the Grave"]);
    // a 2014 character has both; the Sneak Attack action carries the 30 ft range
    const both = build(Enricher, { actions: { class: [{ name: "Wails from the Grave" }, { name: "Tokens of the Departed: Sneak Attack" }] } });
    expect(wails(both)).toEqual(["Tokens of the Departed: Sneak Attack"]);
  });

  it.each([
    ["Spirit Query", "Spirit Query"],
    ["Tokens of the Departed: Question Spirit", "Question Spirit"],
  ])("builds one question activity from the %s action", (name, rename) => {
    const e = build(Enricher, { actions: { class: [{ name }] } });
    const questions = e.additionalActivities.filter((a: any) => ["Spirit Query", "Question Spirit"].includes(a.action?.rename?.[0]));
    expect(questions.map((a: any) => [a.action.name, a.action.rename[0]])).toEqual([[name, rename]]);
  });

  it("inverts uses so the counter shows trinkets held, not spent", () => {
    const actions = { class: [{ name: "Soul Trinkets", limitedUse: { maxUses: 2, numberUsed: 2 } }] };
    // level 13 grants 3 trinkets; 2 "used" on DDB means 1 remaining here
    const e = build(Enricher, { actions, ddbParser: { _class: { level: 13 } } });
    expect(e.override.uses.max).toBe("@scale.phantom.tokens-of-the-departed");
    expect(e.override.uses.spent).toBe(1);
    expect(e.override.retainUseSpent).toBe(true);
  });

  it.each([
    [12, 2],
    [13, 3],
    [17, 4],
  ])("caps trinkets at level %i to %i", (level, max) => {
    const e = build(Enricher, { ddbParser: { _class: { level } } });
    expect(e._2024SoulTrinketMax).toBe(max);
  });

  it("uses the proficiency-based pool and a formula recovery in 2014", () => {
    const e = build(Enricher, { is2014: true, ddbParser: { ddbCharacter: { profBonus: 4 } } });
    expect(e.override.uses.max).toBe("@prof");
    expect(e.override.uses.recovery[0].type).toBe("formula");
  });
});

describe("rogue Misfortune Bringer", () => {
  const Rogue = ClassEnrichers.Rogue;
  const jinxAction = { class: [{ name: "Jinx Points", limitedUse: { maxUses: 6, numberUsed: 2 } }] };

  it("pools Jinx Points on the kept action document from the hand-built scale with DDB spent", () => {
    const e = build(Rogue.JinxPoints, { actions: jinxAction, isAction: true });
    expect(e.type).toBe("none");
    expect(e.override.uses).toEqual({
      spent: 2,
      max: "@scale.misfortune-bringer.jinx-points",
      recovery: [{ period: "sr", type: "recoverAll", formula: undefined }],
    });
    // no DDB action (compendium build): the pool still has its max
    expect(build(Rogue.JinxPoints).override.uses.spent).toBeUndefined();
    // Misfortunist itself no longer carries the pool
    expect(build(Rogue.Misfortunist).override.uses).toBeUndefined();
  });

  it("builds nothing on the Misfortunes container", () => {
    expect(build(Rogue.Misfortunes).type).toBe("none");
  });

  it("takes a curse's cost from the (N Points) name the choice parser stripped", () => {
    const e = named(Rogue.MisfortunesCurseOfTheUnlucky, "Misfortunes: Curse of the Unlucky", {
      ddbParser: { resourceCharges: 4 },
    });
    expect(e.activity).toMatchObject({
      name: "Curse of the Unlucky",
      targetType: "creature",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Jinx Points",
      itemConsumeValue: "4",
    });
    // the curse document must not carry a pool of its own
    expect(e.override.data.system.uses).toEqual({ spent: null, max: "", recovery: [] });
  });

  it("falls back to the rules-text cost when the name carried no points", () => {
    const unlucky = named(Rogue.MisfortunesCurseOfTheUnlucky, "Misfortunes: Curse of the Unlucky", {
      ddbParser: { resourceCharges: null },
    });
    expect(unlucky.activity.itemConsumeValue).toBe("3");
    expect(named(Rogue.MisfortunesCurseOfTheDoomed, "Misfortunes: Curse of the Doomed").activity.itemConsumeValue).toBe("1");
  });

  it("gives save curses the Misfortunist DC and stops Somnolent growing a template", () => {
    const somnolent = named(Rogue.MisfortunesCurseOfTheSomnolent, "Misfortunes: Curse of the Somnolent");
    expect(somnolent.type).toBe("save");
    expect(somnolent.activity.noTemplate).toBe(true);
    expect(somnolent.activity.data.save).toEqual({
      ability: ["wis"],
      dc: { calculation: "", formula: "8 + max(@abilities.cha.mod, @abilities.int.mod) + @prof" },
    });
    const befuddled = named(Rogue.MisfortunesCurseOfTheBefuddled, "Misfortunes: Curse of the Befuddled");
    expect(befuddled.activity.data.range).toEqual({ units: "ft", value: "60" });
    expect(befuddled.activity.data.save.dc.formula).toBe(somnolent.activity.data.save.dc.formula);
  });

  it("keeps Debilitated as a consuming damage reaction", () => {
    const e = named(Rogue.MisfortunesCurseOfTheDebilitated, "Misfortunes: Curse of the Debilitated");
    expect(e.type).toBe("damage");
    expect(e.activity.activationType).toBe("reaction");
    expect(e.activity.itemConsumeValue).toBe("1");
    expect(e.activity.damageParts[0]).toMatchObject({ number: 1, denomination: 12, types: ["necrotic"] });
  });

  const stealLuckOptions = (level: number) => ({
    actions: { class: [{ name: "Steal Luck", limitedUse: { maxUses: 1, numberUsed: 1 } }] },
    character: {
      classes: [makeDdbClass({
        level,
        definition: { name: "Rogue" },
        classFeatures: [{ definition: { name: "Improved Steal Luck", requiredLevel: 17 } }],
      })],
    },
  });

  it("recovers Steal Luck on a Long Rest only once Improved Steal Luck is reached", () => {
    const improved = build(Rogue.StealLuck, stealLuckOptions(17));
    expect(improved.override.uses).toMatchObject({
      spent: 1,
      max: "@scale.misfortune-bringer.steal-luck",
      recovery: [{ period: "lr", type: "recoverAll" }],
    });
    // the feature is on the class list but not yet reached
    const early = build(Rogue.StealLuck, stealLuckOptions(9));
    expect(early.override.uses.recovery[0].period).toBe("sr");
    // the reaction still refunds a Jinx Point
    expect(early.activity.additionalConsumptionTargets[0]).toMatchObject({ target: "Jinx Points", value: "-1" });
  });

  it("casts Bestow Curse from the Misfortunist pool without a slot", () => {
    const e = build(Rogue.CurseCaster);
    expect(e.type).toBe("cast");
    expect(e.activity).toMatchObject({
      name: "Cast Bestow Curse",
      addSpellUuid: "Bestow Curse",
      noSpellslot: true,
      addItemConsume: true,
      itemConsumeTargetName: "Jinx Points",
      itemConsumeValue: "3",
    });
    expect(e.additionalActivities).toBeNull();
    expect(e.override.replaceActivityUses).toBe(true);
  });
});

describe("shared PsionicPower", () => {
  const Enricher = ClassEnrichers.Shared.PsionicPower;

  it("gives Soulknife the knack and Psi Warrior the reaction field", () => {
    const soulknife = build(Enricher, { subKlass: "Soulknife" });
    expect(soulknife.activity.name).toBe("Psi-Bolstered Knack");
    expect(soulknife.activity.activationType).toBe("special");

    const psiWarrior = build(Enricher, { subKlass: "Psi Warrior" });
    expect(psiWarrior.activity.name).toBe("Protective Field");
    expect(psiWarrior.activity.activationType).toBe("reaction");
    expect(psiWarrior.activity.data.range).toEqual({ units: "ft", value: "30" });
  });

  it("slugs the energy die scale off the subclass", () => {
    // Protective Field reduces the damage by the die plus the Intelligence modifier
    expect(build(Enricher, { subKlass: "Psi Warrior" }).activity.data.roll.formula)
      .toBe("1@scale.psi-warrior.die.die + @abilities.int.mod");
    expect(build(Enricher, { subKlass: "Soulknife" }).activity.data.roll.formula)
      .toBe("1@scale.soulknife.die.die");
  });

  it("pulls the subclass's own extra actions", () => {
    expect(build(Enricher, { subKlass: "Soulknife" }).additionalActivities.map((a: any) => a.action.name))
      .toEqual(["Psionic Power: Psychic Whispers"]);
    expect(build(Enricher, { subKlass: "Psi Warrior" }).additionalActivities.map((a: any) => a.action.name))
      .toEqual(["Psionic Power: Psionic Strike", "Psionic Power: Telekinetic Movement"]);
  });

  it("adds the 2014-only Recovery action and its flat proficiency pool", () => {
    const legacy = build(Enricher, { subKlass: "Soulknife", is2014: true });
    expect(legacy.additionalActivities.map((a: any) => a.action.name)).toContain("Psionic Power: Recovery");
    expect(legacy.override.uses.max).toBe("@prof * 2");
    // 2014 has no short rest die back
    expect(legacy.override.uses.recovery).toEqual([{ period: "lr", type: "recoverAll", formula: undefined }]);

    const modern = build(Enricher, { subKlass: "Soulknife" });
    expect(modern.additionalActivities.map((a: any) => a.action.name)).not.toContain("Psionic Power: Recovery");
    expect(modern.override.uses.max).toBe("@scale.soulknife.die.number");
    expect(modern.override.uses.recovery).toContainEqual({ period: "sr", type: "formula", formula: "1" });
  });
});

describe("sorcerer ElementalAffinity", () => {
  const Enricher = ClassEnrichers.Sorcerer.ElementalAffinity;

  it("enables only the chosen damage type's resistance", () => {
    const e = build(Enricher, { ddbParser: { _chosen: [{ label: "Fire Damage" }] } });
    const enabled = e.effects
      .filter((effect: any) => effect.options.transfer && !effect.options.disabled)
      .map((effect: any) => effect.name);
    expect(enabled).toEqual(["Elemental Affinity, Resistance: Fire"]);
    // the other four resistances still ship, disabled, so a DM can flip them; the five damage
    // bonus effects ship disabled by default (Jack 2026-09-10) and only the chosen one transfers
    expect(e.effects).toHaveLength(10);
    expect(e.effects.filter((effect: any) => effect.options.disabled)).toHaveLength(9);
    const bonuses = e.effects.filter((effect: any) => effect.name.includes("Damage Bonus"));
    expect(bonuses.filter((effect: any) => effect.options.transfer).map((effect: any) => effect.name))
      .toEqual(["Elemental Affinity, Damage Bonus: Fire"]);
  });

  it("falls back to the damage type in the feature name", () => {
    const e = build(Enricher, { name: "Elemental Affinity (Cold)" });
    expect(e.chosenDamageType).toBe("cold");
    expect(e.override.data.name).toBe("Elemental Affinity (Cold)");
  });

  it("leaves every resistance off for a muncher import with no character", () => {
    const e = build(Enricher, { name: "Elemental Affinity", ddbParser: { isMuncher: true } });
    expect(e.chosenDamageType).toBe("");
    expect(e.effects.every((effect: any) => effect.options.disabled)).toBe(true);
    expect(e.override.data.name).toBe("Elemental Affinity");
  });

  it("replaces the auto-generated resistance effects", () => {
    // DDB's own grantedModifiers would otherwise duplicate all five
    expect(build(Enricher).clearAutoEffects).toBe(true);
  });

  it("offers the resistance as a 2024 Trait choice, recording an import's pick", () => {
    const pool = ["dr:acid", "dr:cold", "dr:fire", "dr:lightning", "dr:poison"];
    const [munched] = build(Enricher, { name: "Elemental Affinity", ddbParser: { isMuncher: true } }).additionalAdvancements;
    expect(munched).toMatchObject({ type: "Trait", level: 6, configuration: { grants: [], choices: [{ count: 1, pool }] } });
    expect(munched.value?.chosen).toBeUndefined();
    const [imported] = build(Enricher, { ddbParser: { _chosen: [{ label: "Fire Damage" }] } }).additionalAdvancements;
    expect(imported.value).toEqual({ chosen: ["dr:fire"] });
    expect(build(Enricher, { is2014: true }).additionalAdvancements).toEqual([]);
  });
});

describe("warlock GeniesVessel", () => {
  const Enricher = ClassEnrichers.Warlock.GeniesVessel;

  it.each([
    ["Genie's Wrath (Dao)", "bludgeoning"],
    ["Genie's Wrath (Djinni)", "thunder"],
    ["Genie's Wrath (Efreeti)", "fire"],
    ["Genie's Wrath (Marid)", "cold"],
  ])("gives %s %s damage", (originalName, damageType) => {
    const e = named(Enricher, originalName);
    expect(e.type).toBe("damage");
    expect(e.activity.data.damage.parts[0].types).toEqual([damageType]);
    expect(e.activity.data.damage.parts[0].custom.formula).toBe("@prof");
  });

  it("leaves the parent vessel feature inert", () => {
    const e = named(Enricher, "Genie's Vessel");
    expect(e.type).toBe("none");
    expect(e.activity).toBeNull();
  });

  it("produces no activity for an unrecognised genie kind", () => {
    expect(named(Enricher, "Genie's Wrath (Unknown)").activity).toBeNull();
  });
});

describe("warlock Malediction", () => {
  const Enricher = ClassEnrichers.Warlock.Malediction;

  /** every Horned King capture is level 20, so the pre-6 branch is fixture-invisible */
  function atWarlockLevel(level: number): any {
    return build(Enricher, {
      actions: {
        class: [{
          name: "Malediction",
          limitedUse: { statModifierUsesId: 6, resetType: 2, numberUsed: 0, maxUses: 0 },
        }],
      },
      character: {
        classes: [{
          level,
          definition: { name: "Warlock" },
          subclassDefinition: { name: "The Horned King (2014)" },
          classFeatures: [
            { definition: { name: "Malediction", requiredLevel: 1 } },
            { definition: { name: "Spiteful Curse", requiredLevel: 6 } },
          ],
        }],
      },
    });
  }

  it("gives each curse an action and a reaction activity", () => {
    const names = atWarlockLevel(5).additionalActivities.map((a: any) => a.init.name);
    // Agony and Hate are split by the roll they hamper, so the player picks up front
    // rather than being handed an effect with changes they have to delete
    expect(names).toEqual([
      "Agony (Concentration) (Action)",
      "Hate (Int) (Action)",
      "Hate (Wis) (Action)",
      "Hate (Cha) (Action)",
      "Rot (Action)",
      "Agony (Attack) (Reaction)",
      "Agony (Concentration) (Reaction)",
      "Hate (Int) (Reaction)",
      "Hate (Wis) (Reaction)",
      "Hate (Cha) (Reaction)",
      "Rot (Reaction)",
      "Rot Damage",
    ]);
    // the first curse action is the primary activity rather than an additional one
    expect(atWarlockLevel(5).activity.name).toBe("Agony (Attack) (Action)");
  });

  it("withholds Bestow Curse until Spiteful Curse is reached at 6th level", () => {
    const before = atWarlockLevel(5).additionalActivities.map((a: any) => a.init.name);
    expect(before).not.toContain("Cast Bestow Curse");

    const after = atWarlockLevel(6).additionalActivities;
    const cast = after.find((a: any) => a.init.name === "Cast Bestow Curse");
    expect(cast).toBeDefined();
    expect(cast.overrides.addSpellUuid).toBe("Bestow Curse");
    // spends the Spiteful Curse feature's own use, not a Malediction use
    expect(cast.overrides.itemConsumeTargetName).toBe("Spiteful Curse");
    // suppressed in FEATURE_SPELLS_IGNORE, so it must not re-add itself to the spellbook
    expect(cast.overrides.data.spell.spellbook).toBe(false);
    expect(cast.overrides.data.visibility).toEqual({
      identifier: "warlock",
      level: { min: 6, max: null },
    });
  });

  it("keeps the minimum of one use that DDB's maxUses 0 loses", () => {
    expect(atWarlockLevel(6).override.uses).toMatchObject({
      max: "max(1, @abilities.cha.mod)",
      recovery: [{ period: "lr", type: "recoverAll" }],
    });
  });

  it("links one effect to both forms of its curse", () => {
    const effects = atWarlockLevel(6).effects;
    expect(effects.map((e: any) => e.name)).toEqual([
      "Malediction: Agony (Attack)",
      "Malediction: Agony (Concentration)",
      "Malediction: Hate (Int)",
      "Malediction: Hate (Wis)",
      "Malediction: Hate (Cha)",
      "Malediction: Rot",
    ]);
    expect(effects[0].activitiesMatch).toEqual([
      "Agony (Attack) (Action)",
      "Agony (Attack) (Reaction)",
    ]);
    // the curse lasts until the end of the target's next turn, not the warlock's
    expect(effects[0].options.expiry).toBe("targetEnd");
    // each save-hampering curse carries exactly the one save it names
    expect(effects.slice(1, 5).map((e: any) => e.changes.map((c: any) => c.key))).toEqual([
      ["system.abilities.con.save.roll.mode"],
      ["system.abilities.int.save.roll.mode"],
      ["system.abilities.wis.save.roll.mode"],
      ["system.abilities.cha.save.roll.mode"],
    ]);
    expect(effects[4].activitiesMatch).toEqual(["Hate (Cha) (Action)", "Hate (Cha) (Reaction)"]);
    // the attack half is a native attack rule bounded by the expiry; DAE's 1Attack and AC5e's
    // once each end the effect after the one attack
    expect(effects[0].changes).toEqual([{ key: "attack", value: "-1", type: "dnd5e.advantage", priority: 20 }]);
    expect(effects[0].midiChanges).toEqual([]);
    expect(effects[0].ac5eChanges).toEqual([
      expect.objectContaining({ key: "flags.automated-conditions-5e.attack.disadvantage", value: "once; 1" }),
    ]);
    expect(effects[0].daeSpecialDurations).toEqual(["1Attack"]);
  });
});

describe("warlock SpitefulCurse", () => {
  it("holds only the pool the Malediction cast activity spends", () => {
    const e = build(ClassEnrichers.Warlock.SpitefulCurse);
    expect(e.type).toBe("none");
    expect(e.override.uses).toMatchObject({
      max: "1",
      recovery: [{ period: "lr", type: "recoverAll" }],
    });
    expect(e.override.descriptionSuffix).toContain("Malediction");
  });
});

describe("wizard ArcaneWard", () => {
  it("charges the ward with a negative consume value", () => {
    // consuming a negative amount is how the ward gains hit points
    const e = build(ClassEnrichers.Wizard.ArcaneWard);
    expect(e.activity.name).toBe("Create Ward");
    expect(e.activity.itemConsumeValue).toBe("-((2 *@classes.wizard.levels) + @abilities.int.mod)");
    expect(e.activity.data.uses).toMatchObject({ max: "1", recovery: [{ period: "lr", type: "recoverAll" }] });
  });
});

describe("blood-hunter CrimsonRite", () => {
  const Enricher = ClassEnrichers.BloodHunter.CrimsonRite;

  it("falls back to one generic Apply Rite when DDB captured no choices", () => {
    const e = build(Enricher);
    expect(e.knownRites).toEqual([]);
    expect(e.additionalActivities).toHaveLength(1);
    expect(e.effects).toHaveLength(1);
  });

  it("builds one Apply Rite and one enchantment per known rite", () => {
    const e = build(Enricher, {
      ddbParser: { ddbFeature: { definition: { id: 1, entityTypeId: 2 } } },
      character: {
        choices: {
          class: [
            { componentId: 1, componentTypeId: 2, type: 2, optionValue: 10, optionIds: [], parentChoiceId: null },
            { componentId: 1, componentTypeId: 2, type: 2, optionValue: 11, optionIds: [], parentChoiceId: null },
          ],
          choiceDefinitions: [{
            id: "2-2",
            options: [
              { id: 10, label: "Rite of the Flame", description: "" },
              { id: 11, label: "Rite of the Frozen", description: "" },
            ],
          }],
        },
      },
    });
    expect(e.knownRites).toEqual(["Rite of the Flame", "Rite of the Frozen"]);
    expect(e.additionalActivities).toHaveLength(2);
    expect(e.effects).toHaveLength(2);
  });
});

describe("blood-hunter HybridTransformation level bands", () => {
  const Enricher = ClassEnrichers.BloodHunter.HybridTransformation;

  // Feral Might damage (3rd/11th/18th) and the Improved Predatory Strikes attack bonus
  // (7th/11th/18th) from Stalker's Prowess, which is hybrid form only and so lives here
  const EXPECTED = [
    { level: { min: null, max: 6 }, denomination: 6, attackBonus: 0, effectId: "ddbLycanForm0001", action: "ddbLycanStrike01" },
    { level: { min: 7, max: 10 }, denomination: 6, attackBonus: 1, effectId: "ddbLycanForm0001", action: "ddbLycanStrike21" },
    { level: { min: 11, max: 17 }, denomination: 8, attackBonus: 2, effectId: "ddbLycanForm0002", action: "ddbLycanStrike11" },
    { level: { min: 18, max: null }, denomination: 8, attackBonus: 3, effectId: "ddbLycanForm0003", action: "ddbLycanStrike31" },
  ];

  it("builds one strike pair per band, carrying that band's attack bonus", () => {
    const e = build(Enricher);
    const strikes = e.additionalActivities.filter((a: any) => a.init.name.startsWith("Predatory Strike"));
    expect(strikes).toHaveLength(EXPECTED.length * 2);
    expect(e.additionalActivities.at(-1).init.name).toBe("Bloodlust");

    for (const [index, band] of EXPECTED.entries()) {
      const pair = strikes.slice(index * 2, index * 2 + 2);
      expect(pair.map((a: any) => a.init.name)).toEqual(["Predatory Strike", "Predatory Strike (Bonus Action)"]);
      expect(pair[0].overrides.id).toBe(band.action);
      const expectedBonus = band.attackBonus > 0
        ? `${Enricher.ATTACK_BONUS} + ${band.attackBonus}`
        : Enricher.ATTACK_BONUS;
      for (const activity of pair) {
        expect(activity.overrides.data.attack.bonus).toBe(expectedBonus);
        // dnd5e adds proficiency to a non-flat feat attack itself, so the bonus must not repeat it
        expect(activity.overrides.data.attack.bonus).not.toContain("@prof");
        expect(activity.overrides.data.attack.ability).toBe("none");
        expect(activity.overrides.data.attack.flat).toBeUndefined();
        expect(activity.overrides.data.attack.type.classification).toBe("unarmed");
        expect(activity.build.damageParts[0].custom.formula).toContain(`1d${band.denomination}`);
      }
    }
  });

  it("binds each band's enchantment to its own strikes, sharing the +1 rider effect", () => {
    const e = build(Enricher);
    const profiles = e.effects.filter((effect: any) => effect.type === "enchant");
    const riders = e.effects.filter((effect: any) => effect.type !== "enchant");

    // the two d6 bands differ only in attack bonus, so they share the Feral Might +1 effect
    expect(riders.map((r: any) => r.data._id)).toEqual(["ddbLycanForm0001", "ddbLycanForm0002", "ddbLycanForm0003"]);
    expect(profiles).toHaveLength(EXPECTED.length);

    for (const [index, band] of EXPECTED.entries()) {
      const flags = profiles[index].data.flags.ddbimporter;
      expect(flags.effectIdLevel).toEqual(band.level);
      expect(flags.effectRiders).toEqual([band.effectId]);
      expect(flags.activityRiders[0]).toBe(band.action);
    }
  });
});

describe("illrigger InfernalConduit", () => {
  it("scales the transfer with the conduit dice pool", () => {
    const e = build(ClassEnrichers.Illrigger.InfernalConduit);
    expect(e.type).toBe("heal");
    expect(e.activity.addItemConsume).toBe(true);
    expect(e.activity.addScalingMode).toBe("amount");
    expect(e.activity.addConsumptionScalingMax).toBe("@scale.illrigger.infernal-conduit");
    expect(e.activity.data.healing).toMatchObject({ number: 1, denomination: 10 });
  });
});

describe("Storm Herald aura emanations", () => {
  it.each([
    ["StormAuraDesert", "Shielding Storm: Desert", "fire"],
    ["StormAuraSea", "Shielding Storm: Sea", "lightning"],
    ["StormAuraTundra", "Shielding Storm: Tundra", "cold"],
  ])("%s adds an Activate Aura emanation applying %s at barbarian 10+ when Aura Effects is absent", (name, effectName, damageType) => {
    const e = build((ClassEnrichers.Barbarian as any)[name]);
    const [aura] = e.additionalActivities;
    expect(aura.init.name).toBe("Activate Aura");
    expect(aura.build.targetOverride.template).toMatchObject({ type: "radius", size: "10" });
    expect(aura.overrides.data.visibility.identifier).toBe("barbarian");
    const [behavior] = aura.overrides.data.behaviors;
    expect(behavior).toMatchObject({
      type: "applyActiveEffect",
      level: { min: 10, max: null },
      ddbimporter: { auraeffectsNever: true },
      config: { effects: [effectName], sizes: [], types: [] },
    });
    const standalone = e.effects.find((effect: any) => effect.name === effectName);
    expect(standalone).toMatchObject({ standalone: true, auraeffectsNever: true });
    expect(standalone.changes[0]).toMatchObject({ key: "system.traits.dr.value", value: damageType });
  });

  it("Shielding Storm's embedded aura effects are auraeffects-only", () => {
    const e = build(ClassEnrichers.Barbarian.StormAuraDesert);
    const embedded = e.effects.filter((effect: IDDBEffectHint) => !effect.standalone);
    expect(embedded).toHaveLength(1);
    expect(embedded[0]).toMatchObject({ auraeffectsOnly: true, activityMatch: "Activate Aura" });
  });

  it.each([
    ["desert", ClassEnrichers.Barbarian.StormAuraDesert],
    ["sea", ClassEnrichers.Barbarian.StormAuraSea],
    ["tundra", ClassEnrichers.Barbarian.StormAuraTundra],
  ] as const)("Storm Aura (%s) reads the storm-herald subclass scale", (element, Enricher) => {
    const activity = JSON.stringify(build(Enricher).activity);
    expect(activity).toContain(`@scale.storm-herald.storm-aura-${element}`);
  });
});

describe("Aura of War", () => {
  // "Choose one of the following damage types: Acid, Cold, Fire, Lightning, or
  // Thunder ... deal an extra 1d4 damage of the chosen type"
  const TYPES = ["Acid", "Cold", "Fire", "Lightning", "Thunder"];

  it("gives each damage type its own activation activity, with the type in the effect's bonus", () => {
    const e = build((ClassEnrichers.Artificer as any).AuraOfWar);

    // the first type takes the parsed activity, the rest are duplicates of it
    expect(e.activity.name).toBe("Activate Aura of War: Acid");
    expect(e.activity.targetType).toBe("ally");
    expect(e.activity.data.behaviors[0]).toMatchObject({
      type: "applyActiveEffect",
      ddbimporter: { auraeffectsNever: true },
      config: { effects: ["Aura of War: Acid"] },
    });

    const duplicates = e.additionalActivities.filter((a: any) => a.duplicate);
    expect(duplicates.map((a: any) => a.overrides.name)).toEqual(
      TYPES.slice(1).map((t) => `Activate Aura of War: ${t}`),
    );
    for (const activity of duplicates) {
      expect(activity.overrides.targetType).toBe("ally");
      expect(activity.overrides.data.behaviors[0].config.effects)
        .toEqual([activity.overrides.name.replace("Activate ", "")]);
    }
    // the default duplicate id is derived from the cloned activity, so four
    // clones would otherwise collide on one key
    const ids = duplicates.map((a: any) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id: string) => id.length === 16)).toBe(true);
  });

  it("bakes the damage type into each standalone effect's bonus formula", () => {
    const e = build((ClassEnrichers.Artificer as any).AuraOfWar);
    for (const label of TYPES) {
      const standalone = e.effects.find((effect: any) => effect.standalone && effect.name === `Aura of War: ${label}`);
      expect(standalone).toMatchObject({ auraeffectsNever: true });
      expect(standalone.changes.map((c: any) => [c.key, c.value])).toEqual([
        ["system.rolls.damage.mwak.bonus", `1d4[${label.toLowerCase()}]`],
        ["system.rolls.damage.rwak.bonus", `1d4[${label.toLowerCase()}]`],
      ]);
    }
  });

  it("links each Aura Effects arm to its own activity rather than transferring it", () => {
    const e = build((ClassEnrichers.Artificer as any).AuraOfWar);
    const arms = e.effects.filter((effect: any) => effect.auraeffects);
    expect(arms).toHaveLength(TYPES.length);
    for (const arm of arms) {
      expect(arm.auraeffectsOnly).toBe(true);
      expect(arm.activityMatch).toBe(`Activate ${arm.name}`);
      // five always-on transfer effects would radiate every damage type at once
      expect(arm.options?.transfer).toBeUndefined();
    }
  });
});

describe("activated aura dual-arm conversions", () => {
  it.each([
    ["Paladin", "ExaltedChampion", "Exalted Champion: Aura"],
    ["Druid", "WrathOfTheSea", "Ocean Spray"],
  ])("%s %s applies %s natively when Aura Effects is absent", (klass, name, effectName) => {
    const e = build((ClassEnrichers as any)[klass][name]);
    const behavior = e.activity.data.behaviors.find((b: any) => b.type === "applyActiveEffect");
    expect(behavior.config.effects).toEqual([effectName]);
    expect(behavior.ddbimporter.auraeffectsNever).toBe(true);
    const standalone = e.effects.find((effect: any) => effect.standalone && effect.name === effectName);
    expect(standalone.auraeffectsNever).toBe(true);
    const auraeffectsArm = e.effects.find((effect: any) => effect.auraeffects && effect.name === effectName);
    expect(auraeffectsArm.auraeffectsOnly).toBe(true);
  });

  it("Wrath of the Sea targets enemies so the region derives hostile dispositions", () => {
    const e = build(ClassEnrichers.Druid.WrathOfTheSea);
    expect(e.activity.targetType).toBe("enemy");
  });

  it.each([
    ["Sorcerer", "LunarEmpowerment", "Full Moon", "Full Moon Aura"],
    ["Barbarian", "WildSurge", "6: Multicolored Light (AC Bonus)", "Multicolored Light AC Bonus"],
  ])("%s %s adds the emanation to its %s activity", (klass, name, activityName, effectName) => {
    const e = build((ClassEnrichers as any)[klass][name]);
    const additional = e.additionalActivities.find((a: any) => a.init.name === activityName);
    const target = additional.overrides.data.target;
    expect(target.template).toMatchObject({ type: "radius", size: "10" });
    expect(target.affects?.type ?? additional.overrides.targetType).toBe("ally");
    const [behavior] = additional.overrides.data.behaviors;
    expect(behavior.config.effects).toEqual([effectName]);
    const standalone = e.effects.find((effect: any) => effect.standalone && effect.name === effectName);
    expect(standalone.auraeffectsNever).toBe(true);
  });
});

describe("passive aura native fallback", () => {
  function makePaladinAura(originalName: string) {
    return named(GenericEnrichers.AuraOf as any, originalName, {
      klass: "Paladin",
      data: { name: originalName, flags: {}, system: { description: { value: "" } } },
    });
  }

  it("AuraOf places an ally emanation whose behavior applies the moved auto effect", () => {
    const e = makePaladinAura("Aura of Courage");
    expect(e.type).toBe("utility");
    expect(e.activity.name).toBe("Place Aura");
    expect(e.activity.targetType).toBe("ally");
    expect(e.activity.data.target.template.size).toBe("@scale.paladin.aura-of-protection");
    const [behavior] = e.activity.data.behaviors;
    expect(behavior.config.effects).toEqual(["Aura of Courage"]);
    expect(behavior.ddbimporter).toMatchObject({ auraeffectsNever: true });
    const [move, decorate] = e.effects;
    expect(move).toMatchObject({ noCreate: true, standalone: true, originReplacement: true, auraeffectsNever: true });
    expect(decorate.auraeffectsOnly).toBe(true);
  });

  it("Aura of Protection defers to AC5e's native aura when it is installed", () => {
    const e = makePaladinAura("Aura of Protection");
    const [behavior] = e.activity.data.behaviors;
    expect(behavior.ddbimporter).toMatchObject({ auraeffectsNever: true, ac5eNever: true });
    const ac5eHint = e.effects.find((h: any) => h.ac5eOnly);
    expect(ac5eHint.ac5eChanges).toHaveLength(1);
    const move = e.effects.find((h: any) => h.standalone);
    expect(move.ac5eNever).toBe(true);
  });

  it.each([
    [GenericEnrichers.AuraOf, "Aura of Courage"],
    [ClassEnrichers.Paladin.AuraOfDevotion, "Aura of Devotion"],
  ])("%s preserves the feature description on both %s effect arms", (Enricher, name) => {
    const description = "<p>Allies in this aura gain the feature's protection.</p>";
    const e = named(Enricher, name, {
      klass: "Paladin", data: { name, flags: {}, system: { description: { value: description } } },
    });
    expect(e.effects).toHaveLength(2);
    expect(e.effects.every((hint: IDDBEffectHint) => hint.options?.description === description)).toBe(true);
  });

  it("Aura of Hate filters the region to fiends and undead natively", () => {
    const e = build(ClassEnrichers.Paladin.AuraOfHate);
    const [behavior] = e.activity.data.behaviors;
    expect(behavior.config.types).toEqual(["fiend", "undead"]);
    const standalone = e.effects.find((h: any) => h.standalone);
    expect(standalone).toMatchObject({ originReplacement: true, auraeffectsNever: true });
  });

  it("Aura of Alacrity resolves its own enricher, not the generic paladin aura", async () => {
    const { default: DDBClassFeatureEnricher } = await import("../../../src/parser/enrichers/DDBClassFeatureEnricher");
    const factory = new DDBClassFeatureEnricher({ activityGenerator: null as any });
    expect(factory.ENRICHERS["Aura of Alacrity"]).toBe(ClassEnrichers.Paladin.AuraOfAlacrity);
  });

  it("Aura of Alacrity reaches allies in the Aura of Protection in 2024, and 5 then 10 feet in 2014", () => {
    const alacrity = (is2014: boolean) => named(ClassEnrichers.Paladin.AuraOfAlacrity as any, "Aura of Alacrity", {
      is2014, klass: "Paladin", data: { name: "Aura of Alacrity", flags: {}, system: { description: { value: "" } } },
    });
    const modern = alacrity(false);
    expect(modern.activity.data.target.template.size).toBe("@scale.paladin.aura-of-protection");
    const legacy = alacrity(true);
    expect(legacy.activity.data.target.template.size).toBe("min(10, 5 + (5 * floor(@classes.paladin.levels / 18)))");
    // the paladin's own +10 comes from DDB's speed modifier, so the aura skips them
    const decorate = legacy.effects.find((hint: any) => hint.auraeffectsOnly);
    expect(decorate.auraeffects).toMatchObject({ applyToSelf: false, distanceFormula: legacy.activity.data.target.template.size });
  });

  it("Aura of Protection's AC5e radius grows with paladin levels, not the character's", () => {
    const [hint] = makePaladinAura("Aura of Protection").effects.filter((h: any) => h.ac5eOnly);
    expect(hint.ac5eChanges[0].value).toContain("radius=(auraActor.classes.paladin.levels < 18 ? 10 : 30)");
  });

  it.each([
    ["AuraOfTheSentinel", "@scale.watchers.aura-of-the-sentinel"],
  ])("%s places its emanation with the class scale radius", (name, scale) => {
    const e = build((ClassEnrichers.Paladin as any)[name]);
    expect(e.activity.data.target.template.size).toBe(scale);
    expect(e.effects[0]).toMatchObject({ noCreate: true, standalone: true, auraeffectsNever: true });
  });
});

describe("C/D region candidates: class features", () => {
  it("Spreading Spores triggers the pulled Halo of Spores save on entry and turn start", () => {
    const e = build(ClassEnrichers.Druid.SpreadingSpores);
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenEnter", "tokenTurnStart"]);
    expect(macro.config.args.activityName).toBe("Save vs Spore Damage");
  });

  it("Twilight Sanctuary regains its 30 ft emanation and grants temp HP on turn end", () => {
    const e = build(ClassEnrichers.Cleric.ChannelDivinityTwilightSanctuary);
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "30" });
    expect(e.activity.targetType).toBe("ally");
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenTurnEnd"]);
    expect(macro.config.args.activityName).toBe("Temp HP");
  });

  it.each([
    ["Wizard", "EventHorizon"],
    ["Sorcerer", "SpellBlind"],
  ])("%s %s activates as a utility and saves hostile creatures starting their turn inside", (klass, name) => {
    const e = build((ClassEnrichers as any)[klass][name]);
    expect(e.type).toBe("utility");
    const macro = e.activity.data.behaviors.find((b: any) => b.type === "ddbMacro");
    expect(macro.config.events).toEqual(["tokenTurnStart"]);
    expect(macro.config.args.activityName).toBe("Ongoing Save");
    const ongoing = e.additionalActivities.find((a: any) => a.init?.name === "Ongoing Save");
    expect(ongoing.build.generateConsumption).toBe(false);
    expect(ongoing.build.activationOverride.type).toBe("special");
  });
});

describe("paladin capstone aura regions", () => {
  it("Holy Nimbus restricts its free damage activity to enemies, which supplies the region filter", () => {
    const e = makeEnricherData(ClassEnrichers.Paladin.HolyNimbus);
    const damage = e.additionalActivities.find((activity) => activity.init?.name === "Aura Damage");
    expect(damage?.build).toMatchObject({
      generateConsumption: false,
      generateTarget: true,
      targetOverride: { affects: { type: "enemy" } },
    });
    expect(damage?.build?.targetOverride?.template?.type).toBeUndefined();
  });

  it.each([
    ["HolyNimbus", "Aura Damage", ["tokenTurnStart"], "@scale.paladin.aura-of-protection"],
    // 2024 "Whenever an enemy starts its turn in your Aura of Protection"
    ["AvengingAngel", "Frightful Aura", ["tokenTurnStart"], "30"],
    ["Plaguebringer", "Entropic Radiance Damage", ["tokenTurnStart"], "@scale.paladin.aura-of-protection"],
    ["ApocalypticRevelation", "Blinding Glory", ["tokenTurnStart"], "5"],
    ["SpiritOfTheValkyrie", "Thunderstruck", ["tokenTurnStart"], "@scale.paladin.aura-of-protection"],
  ])("%s places an enemy emanation firing %s", (name, activityName, events, radius) => {
    const e = build((ClassEnrichers.Paladin as any)[name]);
    const aura = e.additionalActivities.find((a: any) => a.init?.name === "Place Aura");
    expect(aura.build.targetOverride.template.size).toBe(radius);
    expect(aura.build.targetOverride.affects.type).toBe("enemy");
    const [behavior] = aura.overrides.data.behaviors;
    expect(behavior.config.events).toEqual(events);
    expect(behavior.config.args.activityName).toBe(activityName);
  });
});

it("2014 Avenging Angel also frightens an enemy moving into the aura, but not one it is carried onto", () => {
  const e = build(ClassEnrichers.Paladin.AvengingAngel, { is2014: true });
  const aura = e.additionalActivities.find((a: any) => a.init?.name === "Place Aura");
  const [behavior] = aura.overrides.data.behaviors;
  expect(behavior.config.events).toEqual(["tokenEnter", "tokenTurnStart"]);
  expect(behavior.config.enterOn).toBe("movement");
  // DDB's 2014 action is a plain utility, so the aura's save is built here and the region fires it
  expect(behavior.config.args.activityName).toBe("Aura of Menace");
  const save = e.additionalActivities.find((a: any) => a.init?.name === "Aura of Menace");
  expect(save.init.type).toBe("save");
  expect(save.build.saveOverride).toEqual({ ability: ["wis"], dc: { calculation: "spellcasting", formula: "" } });
  expect(e.additionalActivities.some((a: any) => a.init?.name === "Spend Spell Slot to Restore Use")).toBe(false);
});

describe("paladin aura marker regions", () => {
  it("Aura of Conquest marks enemies and fires its damage at their turn start", () => {
    const e = build(ClassEnrichers.Paladin.AuraOfConquest);
    expect(e.activity.targetType).toBe("enemy");
    expect(e.activity.data.damage.parts[0].custom.formula).toBe("floor(@classes.paladin.levels / 2)");
    // the same-named scale is the aura radius, which the character import would swap into the damage
    expect(e.override.data.flags.ddbimporter.skipScale).toBe(true);
    const aura = e.additionalActivities.find((a: any) => a.init?.name === "Place Aura");
    expect(aura.build.targetOverride.template.size).toBe("@scale.conquest.aura-of-conquest");
    const [apply, macro] = aura.overrides.data.behaviors;
    expect(apply.config.effects).toEqual(["Aura of Conquest"]);
    expect(macro.config.events).toEqual(["tokenTurnStart"]);
    expect(macro.config.args.activityName).toBe("Damage");
    expect(e.effects.find((h: any) => h.standalone).auraeffectsNever).toBe(true);
    expect(e.effects.find((h: any) => h.auraeffects).auraeffectsOnly).toBe(true);
  });

  it("Aura of the Guardian marks creatures in range with the reaction reminder", () => {
    const e = build(ClassEnrichers.Paladin.AuraOfTheGuardian);
    expect(e.activity.name).toBe("Place Aura");
    expect(e.activity.data.target.template.size).toBe("@scale.redemption.aura-of-the-guardian");
    const [apply] = e.activity.data.behaviors;
    expect(apply.config.effects).toEqual(["Aura of the Guardian"]);
    expect(e.effects.find((h: any) => h.standalone).auraeffectsNever).toBe(true);
    expect(e.effects.find((h: any) => h.auraeffects).auraeffectsOnly).toBe(true);
  });
});

describe("native teleport class activities", () => {
  it("converts both Travel along the Tree modes, which track no uses, as in the PHB", () => {
    const e = build(ClassEnrichers.Barbarian.TravelAlongTheTree);
    expect(e.type).toBe("teleport");
    expect(e.activity.activationType).toBe("bonus");
    expect(e.activity.noConsumeTargets).toBe(true);
    expect(e.override).toEqual({ uses: { spent: null, max: "" } });
    expect(e.activity.data).toMatchObject({
      name: "Teleport 60 ft",
      range: { override: true, value: "60", units: "ft" },
      target: { override: true, prompt: false, affects: { count: "1", type: "self" } },
    });
    const [group] = e.additionalActivities;
    expect(group.init).toEqual({ name: "Group Teleport", type: "teleport" });
    expect(group.build).toMatchObject({
      generateConsumption: false,
      rangeOverride: { value: "150", units: "ft" },
      targetOverride: { prompt: false, affects: { count: "7", type: "willing" } },
      activationOverride: { type: "bonus" },
    });
  });

  it("keeps Hunt the Prey's mark on the consuming primary and makes teleport free", () => {
    const e = build(ClassEnrichers.Paladin.HuntThePrey);
    expect(e.activity).toMatchObject({
      name: "Hunt the Prey",
      type: "utility",
      addItemConsume: true,
      itemConsumeTargetName: "Channel Divinity",
    });
    expect(e.effects[0].activityMatch).toBe("Hunt the Prey");
    const [teleport] = e.additionalActivities;
    expect(teleport.init).toEqual({ name: "Teleport to Prey", type: "teleport" });
    expect(teleport.build).toMatchObject({
      generateConsumption: false,
      rangeOverride: { value: "60", units: "ft" },
      activationOverride: { type: "bonus" },
      targetOverride: { prompt: false, affects: { count: "1", type: "self" } },
    });
    expect(teleport.overrides).toMatchObject({ noConsumeTargets: true });
  });
});

describe("barbarian DangerSense", () => {
  /**
   * Was AC5e only. The dnd5e 6.0 rule change carries the same predicate in a condition the
   * system evaluates against the save being rolled, so it works with no modules installed.
   */
  it("gates the 2024 wording on the Incapacitated condition alone", () => {
    const effects = build(ClassEnrichers.Barbarian.DangerSense, { is2014: false }).effects;
    expect(effects[0].ac5eChanges).toBeUndefined();
    expect(effects[0].changes).toEqual([
      expect.objectContaining({ key: "save", value: "1", type: "dnd5e.advantage" }),
    ]);
    expect(JSON.parse(effects[0].changes[0].conditions)).toEqual([
      { k: "roll.ability", v: "dex" },
      { o: "NOT", v: { k: "statuses.incapacitated", o: "gte", v: 1 } },
    ]);
  });

  it("adds Blinded and Deafened for the 2014 wording", () => {
    const effects = build(ClassEnrichers.Barbarian.DangerSense, { is2014: true }).effects;
    const conditions = JSON.parse(effects[0].changes[0].conditions);
    expect(conditions.map((c: any) => c.v?.k ?? c.k)).toEqual([
      "roll.ability", "statuses.blinded", "statuses.deafened", "statuses.incapacitated",
    ]);
    // "against effects that you can see" has no expression in the roll data
    expect(effects[0].options.description).toContain("not checked");
  });
});

describe("region-behavior class features (2026-09-02 wave)", () => {
  function macros(activity: any): any[] {
    return (activity?.data?.behaviors ?? []).filter((b: any) => b.type === "ddbMacro");
  }

  it("sorcerer DraconicPresence: an awe and a fear cast, each firing its own save on hostile turn start", () => {
    const e = build(ClassEnrichers.Sorcerer.DraconicPresence);
    expect(e.type).toBe("utility");
    expect(e.clearAutoEffects).toBe(true);
    expect(e.activity).toMatchObject({
      name: "Draconic Presence: Awe",
      targetType: "enemy",
      itemConsumeTargetName: "Sorcery Points",
      itemConsumeValue: "5",
    });
    expect(e.activity.data.target.template).toMatchObject({ type: "radius", size: "60" });
    expect(macros(e.activity)[0].config).toMatchObject({ events: ["tokenTurnStart"], excludeSelf: true, args: { activityName: "Awe Save" } });

    const [fear, aweSave, fearSave] = e.additionalActivities;
    expect(fear).toMatchObject({ duplicate: true, id: "ddbDracPresFear1" });
    expect(fear.overrides.name).toBe("Draconic Presence: Fear");
    expect(macros(fear.overrides)[0].config.args.activityName).toBe("Fear Save");
    expect(aweSave.init).toEqual({ name: "Awe Save", type: "save" });
    expect(fearSave.init).toEqual({ name: "Fear Save", type: "save" });
    expect(aweSave.build.saveOverride.ability).toEqual(["wis"]);
    expect(e.effects.map((f: any) => [f.activityMatch, f.statuses])).toEqual([
      ["Awe Save", ["Charmed"]],
      ["Fear Save", ["Frightened"]],
    ]);
  });

  it("druid HaloOfSpores: Place Halo offers the parsed reaction on moving in and turn start", () => {
    const e = build(ClassEnrichers.Druid.HaloOfSpores);
    expect(e.activity.name).toBe("Halo of Spores");
    const [halo] = e.additionalActivities;
    expect(halo.init).toEqual({ name: "Place Halo", type: "utility" });
    expect(halo.build.targetOverride.template).toMatchObject({ type: "radius", size: "10" });
    expect(macros(halo.overrides)[0].config).toMatchObject({
      events: ["tokenEnter", "tokenTurnStart"],
      enterOn: "movement",
      excludeSelf: true,
      args: { activityName: "Halo of Spores" },
    });
  });

  it("fighter StoneRune: the feature gains a 30-foot Rune Aura offering Invoke Rune at turn end", () => {
    const e = build(ClassEnrichers.Fighter.StoneRune, { isAction: false });
    const aura = e.additionalActivities.find((a: any) => a.init?.name === "Rune Aura");
    expect(aura.build.targetOverride.template).toMatchObject({ type: "radius", size: "30" });
    expect(macros(aura.overrides)[0].config).toMatchObject({ events: ["tokenTurnEnd"], excludeSelf: true, args: { activityName: "Invoke Rune" } });
    // the action document is the roll itself and gets no aura
    expect(build(ClassEnrichers.Fighter.StoneRune, { isAction: true }).additionalActivities).toEqual([]);
  });

  it("barbarian BranchesOfTheTree: a named save plus a 30-foot aura firing it on turn start", () => {
    const e = build(ClassEnrichers.Barbarian.BranchesOfTheTree);
    expect(e.activity.name).toBe("Branches of the Tree");
    const [aura] = e.additionalActivities;
    expect(aura.init.name).toBe("Branches Aura");
    expect(macros(aura.overrides)[0].config).toMatchObject({ events: ["tokenTurnStart"], excludeSelf: true, args: { activityName: "Branches of the Tree" } });
  });

  it("sorcerer SpiritAura: one cast carrying an enemy save arm and an ally buff arm", () => {
    const e = build(ClassEnrichers.Sorcerer.SpiritAura);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Spirit Aura", activationType: "bonus", addItemConsume: true });
    expect(macros(e.activity).map((b: any) => b.config.args.activityName)).toEqual(["Maddening Whispers", "Bolstering Whispers"]);
    const [maddening, bolstering, restore] = e.additionalActivities;
    expect(maddening.init).toEqual({ name: "Maddening Whispers", type: "save" });
    expect(maddening.build.targetOverride.affects.type).toBe("enemy");
    expect(bolstering.init).toEqual({ name: "Bolstering Whispers", type: "utility" });
    expect(bolstering.build.targetOverride.affects.type).toBe("ally");
    expect(restore.init.name).toBe("Spend Sorcery Points to Restore Use");
    // native rule changes replace the midi flags; both riders end on the target's next turn end
    const [madEffect, bolEffect] = e.effects;
    expect(madEffect.options.expiry).toBe("targetEnd");
    expect(madEffect.changes.map((c: any) => [c.key, c.type, c.value])).toEqual([["attack", "dnd5e.advantage", "-1"], ["check", "dnd5e.advantage", "-1"]]);
    expect(bolEffect.changes.map((c: any) => [c.key, c.type, c.value])).toEqual([["attack", "dnd5e.advantage", "1"], ["check", "dnd5e.advantage", "1"]]);
    expect(madEffect.midiChanges).toBeUndefined();
  });

  it("ranger Trapper traps: the Miasma create/trigger split for Snapfrost and Gravity Well, a one-shot square for Bear Trap", () => {
    const trigger = (e: any) => e.additionalActivities.find((a: any) => a.init?.name === "Trigger Magical Trap");
    const pulled = (e: any) => e.additionalActivities.filter((a: any) => a.action).map((a: any) => a.action.name);

    const snap = build(ClassEnrichers.Ranger.SetTrapSnapfrost);
    expect(snap.type).toBe("utility");
    expect(snap.activity).toMatchObject({ name: "Create Magical Trap", addItemConsume: true });
    // the trigger fires the trap's class action by name, so that action is pulled onto the document
    expect(pulled(snap)).toEqual(["Activate Snapfrost"]);
    const snapTrigger = trigger(snap);
    // "a 20-foot-radius sphere centred on the trap" stays where the trap is
    expect(snapTrigger.build.targetOverride.template).toMatchObject({ type: "sphere", size: "20" });
    expect(macros(snapTrigger.overrides)[0].config).toMatchObject({ events: ["tokenEnter", "tokenTurnStart"], args: { activityName: "Activate Snapfrost" } });

    const well = build(ClassEnrichers.Ranger.SetTrapGravityWell);
    expect(pulled(well)).toEqual(["Activate Gravity Well", "Gravity Well: Damage", "Gravity Well: Critical Mass"]);
    const wellTrigger = trigger(well);
    expect(wellTrigger.build.targetOverride.template).toMatchObject({ type: "circle", size: "30" });
    expect(wellTrigger.overrides.data.duration).toMatchObject({ value: "1", units: "round" });
    expect(wellTrigger.overrides.data.behaviors.map((b: any) => b.type)).toEqual(["difficultTerrain", "ddbMacro"]);
    expect(macros(wellTrigger.overrides)[0].config).toMatchObject({ events: ["tokenTurnStart"], args: { activityName: "Gravity Well: Damage" } });

    const bear = build(ClassEnrichers.Ranger.SetTrapBearTrap);
    expect(bear.activity.name).toBe("Deploy Bear Trap");
    expect(pulled(bear)).toEqual(["Bear Trap: Damage"]);
    expect(bear.activity.data.target.template).toMatchObject({ type: "square", size: "5" });
    expect(macros(bear.activity)[0].config).toMatchObject({
      events: ["tokenEnter"],
      enterOn: "movement",
      sizes: ["tiny", "sm", "med", "lg"],
      args: { activityName: "Bear Trap: Damage" },
    });
  });

  it("sorcerer CreateIce: five contiguous squares of ice difficult terrain for a round", () => {
    const e = build(ClassEnrichers.Sorcerer.CreateIce);
    expect(e.type).toBe("utility");
    expect(e.activity.data.target.template).toMatchObject({ type: "square", size: "5", count: "5", contiguous: true });
    expect(e.activity.data.duration).toMatchObject({ value: "1", units: "round" });
    expect(e.activity.data.behaviors).toEqual([expect.objectContaining({ type: "difficultTerrain", config: { types: ["ice"] } })]);
    expect(e.additionalActivities.map((a: any) => a.action?.name)).toEqual(["Create Ice: Freeze"]);
  });

  describe("native expiry owns the duration (no raw data.duration shadow)", () => {
    // a raw `data.duration` merges AFTER applyNativeExpiry, so a hint that carries one silently
    // replaces its declared anchor with the legacy turnStart/turnEnd; these hints must not carry one
    it("barbarian IntimidatingPresence: 2014 ends at the barbarian's next turn end, 2024 runs its minute", () => {
      const legacy = build(ClassEnrichers.Barbarian.IntimidatingPresence, { is2014: true }).effects[0];
      expect(legacy.options).toEqual({ expiry: "sourceEnd" });
      expect(legacy.data).toBeUndefined();
      const modern = build(ClassEnrichers.Barbarian.IntimidatingPresence, { is2014: false }).effects[0];
      expect(modern.options).toEqual({ expiry: "turnStart", durationSeconds: 60 });
      expect(modern.data).toBeUndefined();
    });

    it("artificer ArmorModel: Thunder Struck and Infiltrator Flight keep only their declared anchors", () => {
      const effects = build(ClassEnrichers.Artificer.ArmorModel, { is2014: true }).effects;
      const thunder = effects.find((e: any) => e.name === "Thunder Struck");
      expect(thunder.options.expiry).toBe("sourceStart");
      expect(thunder.data).toEqual({ img: "icons/skills/melee/unarmed-punch-fist-white.webp" });
      const flight = effects.find((e: any) => e.name === "Infiltrator: Flight");
      // "until the end of your turn" is the turn the flight is activated on: core turnEnd,
      // not dnd5e's sourceEnd, which skips the creation turn
      expect(flight.options.expiry).toBe("turnEnd");
      expect(flight.data).toBeUndefined();
    });

    it("generic RecklessAttack expires at the attacker's next turn start", () => {
      const [reckless] = build(GenericEnrichers.RecklessAttack).effects;
      expect(reckless.options).toEqual({ expiry: "sourceStart" });
      expect(reckless.data).toBeUndefined();
    });
  });
});

/**
 * Spell-scoped damage rules. dnd5e exposes the rolled spell under `item` (6.0.2, #7450), so a transfer
 * effect on the feature can gate on the spell's level, class and school; each keeps its damage
 * activity as the manual fallback. The rule effects ship DISABLED by default (Jack 2026-09-10) so
 * a table opts in per character rather than discovering a doubled bonus.
 */
describe("wizard EmpoweredEvocation", () => {
  it("adds Intelligence to wizard evocation spell damage through a rule", () => {
    const e = build(ClassEnrichers.Wizard.EmpoweredEvocation);
    expect(e.type).toBe("damage");
    expect(e.effects).toHaveLength(1);
    expect(e.effects[0].name).toBe("Empowered Evocation: Damage Bonus");
    expect(e.effects[0].options).toMatchObject({ transfer: true, disabled: true });
    const [change] = e.effects[0].changes;
    expect(change).toMatchObject({ key: "damage", value: "@abilities.int.mod", type: "dnd5e.bonus" });
    expect(JSON.parse(change.conditions)).toEqual([
      { k: "item.level", o: "gte", v: 0 },
      { k: "item.classIdentifier", o: "exact", v: "wizard" },
      { k: "item.school", o: "exact", v: "evo" },
    ]);
  });
});

describe("artificer ArcaneFirearm", () => {
  it("adds a d8 to artificer spell damage through a rule", () => {
    const e = build(ClassEnrichers.Artificer.ArcaneFirearm);
    expect(e.type).toBe("damage");
    expect(e.effects[0].name).toBe("Arcane Firearm: Damage Bonus");
    expect(e.effects[0].options).toMatchObject({ transfer: true, disabled: true });
    const [change] = e.effects[0].changes;
    expect(change).toMatchObject({ key: "damage", value: "1d8", type: "dnd5e.bonus" });
    expect(JSON.parse(change.conditions)).toEqual([
      { k: "item.level", o: "gte", v: 0 },
      { k: "item.classIdentifier", o: "exact", v: "artificer" },
    ]);
  });
});

describe("sorcerer ElementalAffinity damage bonus", () => {
  const rule = (effect: any) => effect.changes.find((c: any) => c.key === "damage");

  it("adds Charisma to spell damage of the chosen type on a separate, disabled effect", () => {
    const e = build(ClassEnrichers.Sorcerer.ElementalAffinity, { ddbParser: { _chosen: [{ label: "Fire Damage" }] } });
    const fire = e.effects.find((effect: any) => effect.name === "Elemental Affinity, Damage Bonus: Fire");
    expect(fire.options).toMatchObject({ transfer: true, disabled: true });
    expect(rule(fire)).toMatchObject({ value: "@abilities.cha.mod", type: "dnd5e.bonus" });
    expect(JSON.parse(rule(fire).conditions)).toEqual([
      { k: "item.level", o: "gte", v: 0 },
      { k: "roll.damage.type", o: "exact", v: "fire" },
    ]);
    // the siblings carry their own type so flipping one on is enough
    const cold = e.effects.find((effect: any) => effect.name === "Elemental Affinity, Damage Bonus: Cold");
    expect(cold.options.transfer).toBe(false);
    expect(JSON.parse(rule(cold).conditions)[1]).toEqual({ k: "roll.damage.type", o: "exact", v: "cold" });
  });
});

describe("sorcerer InnateSorcery effect", () => {
  it("carries the DC bonus and a sorcerer-scoped spell attack advantage rule", () => {
    const [effect] = build(ClassEnrichers.Sorcerer.InnateSorcery).effects;
    expect(effect.activityMatch).toBe("Innate Sorcery");
    expect(effect.changes.map((c: any) => c.key)).toEqual(["system.bonuses.spell.dc", "attack"]);
    expect(effect.changes[1]).toMatchObject({ type: "dnd5e.advantage", value: "1" });
    expect(JSON.parse(effect.changes[1].conditions)).toEqual([
      { k: "roll.attack.classification", o: "exact", v: "spell" },
      { k: "item.classIdentifier", o: "exact", v: "sorcerer" },
    ]);
  });
});


/**
 * Roll data carries the rolling actor's statuses, so "while you are Bloodied" bonuses can be
 * always-on rules instead of toggles. "Against a Bloodied creature" is about the target and only
 * AC5e can see it.
 */
describe("bloodied status rules", () => {
  it("Assertive Attacker adds Wis to monk weapon damage only while the monk is Bloodied", () => {
    const [effect] = build(ClassEnrichers.Monk.AssertiveAttacker).effects;
    expect(effect.options).toMatchObject({ transfer: true });
    expect(effect.options.disabled).toBeUndefined();
    const [change] = effect.changes;
    expect(change).toMatchObject({ key: "damage", type: "dnd5e.bonus", value: "@abilities.wis.mod" });
    const [status, weapon] = JSON.parse(change.conditions);
    expect(status).toEqual({ k: "statuses.bloodied", o: "gte", v: 1 });
    expect(weapon.o).toBe("OR");
  });

  it("Redoubled Efforts adds one melee critical die while Bloodied, which a critical does not double", () => {
    const e = build(ClassEnrichers.Monk.RedoubledEfforts);
    expect(e.useDefaultAdditionalActivities).toBe(true);
    const [change] = e.effects[0].changes;
    expect(change).toMatchObject({ key: "flags.dnd5e.meleeCriticalDamageDice", type: "add", value: "1" });
    expect(JSON.parse(change.conditions)).toEqual({ k: "statuses.bloodied", o: "gte", v: 1 });
  });

  it("Ruin Incarnate gains its advantage against Bloodied targets through AC5e", () => {
    const [effect] = build(ClassEnrichers.Druid.RuinIncarnate).effects;
    expect(effect.activityMatch).toBe("Activate");
    expect(effect.ac5eChanges).toEqual([
      expect.objectContaining({ key: "flags.automated-conditions-5e.attack.advantage", value: "opponentActor.statuses.bloodied", type: "ac5e" }),
    ]);
  });
});

/**
 * Class enrichers whose action hints used to name DDB actions the build does not carry
 * (2024-only actions on 2014 builds, a renamed 2014 action, or every oath's Channel Divinity
 * option on every paladin). The character audit reports those as advisory warnings only.
 */
describe("class action hints match what DDB ships", () => {
  it("sorcerer SorceryPoints absorbs Convert Sorcery Points on 2014", () => {
    expect(build(ClassEnrichers.Sorcerer.SorceryPoints, { is2014: true }).additionalActivities)
      .toEqual([{ action: { name: "Convert Sorcery Points", type: "class" } }]);
    expect(build(ClassEnrichers.Sorcerer.SorceryPoints).additionalActivities)
      .toEqual([{ action: { name: "Font of Magic: Sorcery Points", type: "class" } }]);
  });

  it("sorcerer BastionOfLaw names no action", () => {
    const e = build(ClassEnrichers.Sorcerer.BastionOfLaw);
    expect(e.additionalActivities).toBeNull();
    expect(e.activity.itemConsumeTargetName).toBe("Sorcery Points");
  });

  it("druid Archdruid is passive on 2014 and active on 2024", () => {
    const old = build(ClassEnrichers.Druid.Archdruid, { is2014: true });
    expect(old.activity).toEqual({ type: "none" });
    expect(old.additionalActivities).toEqual([]);
    const current = build(ClassEnrichers.Druid.Archdruid);
    expect(current.activity.name).toBe("Regain A Wild Shape Use");
    expect(current.additionalActivities).toEqual([{ action: { name: "Nature Magician", type: "class" } }]);
  });

  describe("paladin LayOnHands", () => {
    it("hardcodes the 2014 cure spending five uses", () => {
      const hints = build(ClassEnrichers.Paladin.LayOnHands, { is2014: true }).additionalActivities;
      expect(hints.map((a: any) => a.init?.name)).toEqual(["Lay On Hands Macro", "Cure Disease / Neutralize Poison"]);
      expect(hints.some((a: any) => a.action)).toBe(false);
      const cure = hints[1];
      expect(cure.init.type).toBe("utility");
      expect(cure.build.consumptionOverride.targets).toEqual([
        { type: "itemUses", target: "", value: "5", scaling: { mode: "", formula: "" } },
      ]);
      expect(cure.build.rangeOverride.units).toBe("touch");
    });

    it("pulls the 2024 Purify Poison action", () => {
      const hints = build(ClassEnrichers.Paladin.LayOnHands).additionalActivities;
      expect(hints.map((a: any) => a.init?.name ?? a.action?.name))
        .toEqual(["Lay On Hands Macro", "Lay On Hands: Purify Poison"]);
    });

    it("uses the Pugilist's own cure action and 3 x level pool for Street Saint", () => {
      const e = build(ClassEnrichers.Paladin.LayOnHands, {
        klass: "Pugilist",
        actions: { class: [{ name: "Lay On Hands: Heal", limitedUse: { numberUsed: 4, maxUses: 60 } }] },
      });
      expect(e.additionalActivities.map((a: any) => a.init?.name ?? a.action?.name))
        .toEqual(["Lay On Hands Macro", "Lay On Hands: Cure Poisoned"]);
      expect(e.override.data.system.uses).toMatchObject({ max: "3 * @classes.pugilist.levels", spent: 4 });
    });

    it("keeps the paladin pool for a paladin", () => {
      expect(build(ClassEnrichers.Paladin.LayOnHands, { klass: "Paladin" }).override.data.system.uses.max)
        .toBe("5 * @classes.paladin.levels");
    });
  });

  describe("paladin LivingLegend", () => {
    it("builds no extra action activity and reads uses from DDB's Living Legend action", () => {
      const e = build(ClassEnrichers.Paladin.LivingLegend, {
        actions: { class: [{ name: "Living Legend", limitedUse: { numberUsed: 1, maxUses: 1 } }] },
      });
      expect(e.additionalActivities ?? []).toEqual([]);
      expect(e.override.uses).toMatchObject({ max: "1", spent: 1 });
    });
  });

  describe("cleric CircleOfMortality", () => {
    it("asks for Pull of Death only on the 2024 feature", () => {
      const names = (e: any) => (e.additionalActivities ?? []).map((a: any) => a.action?.name);
      expect(names(build(ClassEnrichers.Cleric.CircleOfMortality))).toEqual(["Pull of Death"]);
      expect(names(build(ClassEnrichers.Cleric.CircleOfMortality, { is2014: true }))).toEqual([]);
    });
  });

  describe("monk ArmsOfTheAstralSelf", () => {
    const names = (actionNames: string[]) => build(ClassEnrichers.Monk.ArmsOfTheAstralSelf, {
      actions: { class: actionNames.map((name) => ({ name })) },
    }).additionalActivities.map((a: any) => [a.action.name, a.action.rename[0]]);

    it("asks only for the attack names this character's DDB data carries", () => {
      expect(names(["Arms of the Astral Self: Summon", "Arms of the Astral Self (Wis.)", "Arms of the Astral Self"])).toEqual([
        ["Arms of the Astral Self: Summon", "Summon"],
        ["Arms of the Astral Self", "DEX/STR Attack"],
        ["Arms of the Astral Self (Wis.)", "WIS Attack"],
      ]);
    });

    it("falls back to the canonical names when DDB ships none", () => {
      expect(names([]).map(([n]: string[]) => n)).toEqual([
        "Arms of the Astral Self: Summon",
        "Arms of the Astral Self (DEX/STR)",
        "Arms of the Astral Self (WIS)",
      ]);
    });
  });

  describe("paladin ChannelDivinity 2014 options", () => {
    const Enricher = ClassEnrichers.Paladin.ChannelDivinity;
    const names = (e: any) => e.additionalActivities.map((a: any) => a.action.name);
    const paladin = (oath: string) => ({
      classes: [{ definition: { id: 1, name: "Paladin" }, subclassDefinition: { id: 2, name: oath }, classFeatures: [] }],
    });

    it("lists only the character's oath, ignoring a source suffix on the name", () => {
      const e = build(Enricher, { is2014: true, character: paladin("Oath of the Crown (SCAG)") });
      expect(names(e)).toEqual(["Channel Divinity: Champion Challenge", "Channel Divinity: Turn the Tide"]);
    });

    it("keeps an option the character carries even without a mapped oath", () => {
      const e = build(Enricher, {
        is2014: true,
        character: paladin("Oath of Somewhere Else"),
        actions: { class: [{ name: "Channel Divinity: Watcher’s Will" }, { name: "Channel Divinity: Mark of the Heretic" }] },
      });
      expect(names(e)).toEqual(["Channel Divinity: Watcher's Will", "Channel Divinity: Mark of the Heretic"]);
    });

    it("lists every option for the muncher", () => {
      const e = build(Enricher, { is2014: true, ddbParser: { isMuncher: true } });
      expect(names(e)).toHaveLength(26);
      expect(names(e)).toContain("Channel Divinity: Sacred Weapon");
    });

    it("adds Divine Sense on 2024", () => {
      expect(names(build(Enricher))).toEqual(["Channel Divinity: Divine Sense"]);
    });
  });
});

describe("seconds-canonical effect durations (dnd5e #7434)", () => {
  it("Planar Warrior's mark ends with the ranger's current turn wherever the target sits in initiative", () => {
    const [mark] = build(ClassEnrichers.Ranger.PlanarWarrior).effects;
    expect(mark.activityMatch).toBe("Mark Target");
    expect(mark.options).toEqual({ expiry: "turnEnd" });
  });

  it("Steady Aim uses one native turn-end expiry for every module combination", () => {
    const effects = build(ClassEnrichers.Rogue.SteadyAim, { isAction: true }).effects;
    expect(effects.map((e: any) => e.name)).toEqual(["Steady Aim Bonus", "Steady Aim Speed Reduction"]);
    for (const effect of effects) {
      expect(effect.options.expiry).toBe("turnEnd");
      expect(effect.daeOnly).toBeUndefined();
      expect(effect.daeNever).toBeUndefined();
    }
    expect(effects[0].daeSpecialDurations).toEqual(["1Attack"]);
  });

  it("Lunar Phenomenon anchors each rider on the creature the wording names", () => {
    const effects = build(ClassEnrichers.Sorcerer.LunarPhenomenon).effects;
    const byName = Object.fromEntries(effects.map((e: any) => [e.name, e.options?.expiry]));
    // "blinded until the end of its next turn" / "speed reduced to 0 until the end of its next turn"
    expect(byName["Blinded"]).toBe("targetEnd");
    expect(byName["New Moon: Speed Reduced"]).toBe("targetEnd");
    // "you become invisible until the end of your next turn"
    expect(byName["Invisible"]).toBe("sourceEnd");
  });

  it("Arcane Exemplar lasts the current turn and charges a second rune to extend through the next", () => {
    const e = build(ClassEnrichers.Sorcerer.ArcaneExemplar);
    expect(e.activity.name).toBe("Arcane Exemplar Form");
    expect(e.additionalActivities).toHaveLength(2);
    expect(e.additionalActivities[0].overrides).toMatchObject({
      addItemConsume: true,
      itemConsumeTargetName: "Essence Runes",
      data: { name: "Extend Exemplar Form" },
    });
    const [form, extended] = e.effects;
    expect(form).toMatchObject({ activityMatch: "Arcane Exemplar Form", options: { expiry: "turnEnd" } });
    expect(extended).toMatchObject({ activityMatch: "Extend Exemplar Form", options: { expiry: "sourceEnd" } });
    expect(extended.changes).toEqual(form.changes);
  });

  it("Malediction pairs no counted duration with its target-turn-end expiry", () => {
    const effects = build(ClassEnrichers.Warlock.Malediction, {
      actions: { class: [{ name: "Malediction", limitedUse: { statModifierUsesId: 6, resetType: 2, numberUsed: 0, maxUses: 0 } }] },
      character: {
        classes: [{
          level: 6,
          definition: { name: "Warlock" },
          subclassDefinition: { name: "The Horned King (2014)" },
          classFeatures: [
            { definition: { name: "Malediction", requiredLevel: 1 } },
            { definition: { name: "Spiteful Curse", requiredLevel: 6 } },
          ],
        }],
      },
    }).effects;
    expect(effects.length).toBeGreaterThan(0);
    for (const effect of effects) {
      expect(effect.options.expiry).toBe("targetEnd");
      expect(effect.options.durationSeconds).toBeUndefined();
    }
  });
});

/**
 * dnd5e 6.0 stamps an enchant activity's duration onto the applied enchantment (#7267), so an
 * open-ended enchantment must state an open-ended activity duration rather than letting the
 * description parser's incidental "1 minute" through.
 */
describe("open-ended enchant activity durations", () => {
  it("Pact of the Blade bonds until the bond ends", () => {
    const e = build(ClassEnrichers.Warlock.InvocationPactOfTheBlade);
    expect(e.activity.data.duration).toEqual({ value: "", units: "spec", special: "Until the bond ends" });
    expect(e.effects[0].options).toMatchObject({ durationSeconds: null, expiry: null });
  });

  it("Pact of the Blade leaves the weapon's attack ability alone; Charisma is the rider's option", () => {
    const [pactWeapon] = build(ClassEnrichers.Warlock.InvocationPactOfTheBlade).effects;
    expect(pactWeapon.changes.some((change: any) => change.key.includes("ability"))).toBe(false);
    expect(pactWeapon.data.flags.ddbimporter.activityRiders).toEqual([ClassEnrichers.Warlock.InvocationPactOfTheBlade.ATTACK_ID]);
  });

  it("Armor Model keeps each model until it is changed", () => {
    const e = build(ClassEnrichers.Artificer.ArmorModel);
    const models = e.additionalActivities.filter((a: any) => a.init.type === "enchant");
    expect(models.map((a: any) => a.init.name)).toEqual(["Guardian", "Infiltrator", "Dreadnaught"]);
    for (const model of models) {
      expect(model.build.durationOverride, model.init.name).toEqual({ value: "", units: "spec", special: "Until the model is changed" });
    }
  });
});

/** Durations checked against the DDB feature text (2026-09-18 duration review). */
describe("feature effect durations match the feature text", () => {
  it("Dragon Wings lasts an hour in 2024 and has no limit in 2014", () => {
    expect(build(ClassEnrichers.Sorcerer.DragonWings).effects[0].options.durationSeconds).toBe(3600);
    expect(build(ClassEnrichers.Sorcerer.DragonWings, { is2014: true }).effects[0].options.durationSeconds).toBeNull();
  });

  it("Visage of the Astral Self lasts 10 minutes on both the activity and the effect", () => {
    const e = build(ClassEnrichers.Monk.VisageOfTheAstralSelf);
    expect(e.activity.data.duration).toEqual({ units: "minute", value: "10" });
    expect(e.effects[0].options.durationSeconds).toBe(600);
  });

  it("Aspect of the Wyrm resistances last the aura's minute", () => {
    const resistances = build(ClassEnrichers.Monk.AspectOfTheWyrm).effects.filter((effect: any) => effect.name.includes("Resistance"));
    expect(resistances).toHaveLength(5);
    for (const effect of resistances) expect(effect.options.durationSeconds).toBe(60);
  });

  it("Spreading Spores swirls for 1 minute", () => {
    expect(build(ClassEnrichers.Druid.SpreadingSpores).activity.data.duration).toEqual({ value: "1", units: "minute" });
  });

  it("Draconic Presence saves carry the aura's minute, not the 24 hour immunity", () => {
    const saves = build(ClassEnrichers.Sorcerer.DraconicPresence).additionalActivities.filter((a: any) => a.init?.type === "save");
    expect(saves.length).toBeGreaterThan(0);
    for (const save of saves) expect(save.build.durationOverride).toEqual({ value: "1", units: "minute" });
  });
});

describe("warlock FormOfTheBeast", () => {
  const Enricher = ClassEnrichers.Warlock.FormOfTheBeast;
  it("drives the activity duration from a feature scale value", () => {
    const e = build(Enricher);
    expect(e.activity.data.duration).toEqual({ value: "@scale.form-of-the-beast.duration", units: "minute" });
    expect(e.additionalAdvancements).toHaveLength(1);
    expect(e.additionalAdvancements[0]).toMatchObject({
      type: "ScaleValue",
      configuration: { identifier: "duration", type: "number", scale: { 1: { value: 10 }, 6: { value: 60 } } },
    });
    expect(e.override.data.system.identifier).toBe("form-of-the-beast");
    // no warlock on a muncher import, so no root
    expect(e.override.data.flags).toEqual({});
  });

  it("makes Bite and Claw melee Unarmed Strikes that add the better of Strength and Charisma once", () => {
    const attacks = build(Enricher).additionalActivities.filter((a: any) => ["Bite", "Claw"].includes(a.init?.name));
    expect(attacks).toHaveLength(2);
    for (const attack of attacks) {
      expect(attack.overrides.data.attack).toMatchObject({
        ability: "none",
        bonus: "max(@abilities.str.mod, @abilities.cha.mod)",
        type: { value: "melee", classification: "unarmed" },
      });
    }
  });

  it("roots the scale on the warlock class so a multiclass reads warlock level", () => {
    const e = build(Enricher, { ddbParser: { ddbCharacter: { raw: { classes: [{ name: "Fighter", _id: "fighter00000000a" }, { name: "Warlock", _id: "warlock00000000a" }] } } } });
    expect(e.override.data.flags).toEqual({ dnd5e: { advancementRoot: "warlock00000000a" } });
  });

  it("leaves one effect to inherit the scaled activity duration", () => {
    const effects = build(Enricher).effects;
    expect(effects).toHaveLength(1);
    expect(effects[0]).toMatchObject({ name: "Form of the Beast", activityMatch: "Transform", options: { durationSeconds: null, expiry: null } });
    expect(effects[0].daeOnly).toBeUndefined();
    expect(effects[0].daeNever).toBeUndefined();
  });
});

describe("familiar summons from class features", () => {
  it("Wild Companion summons for a Wild Shape use or a spell slot", () => {
    const e = build(ClassEnrichers.Druid.WildCompanion);
    expect(e.type).toBe("summon");
    expect(e.activity).toMatchObject({ name: "Summon with Wild Shape", addItemConsume: true, itemConsumeTargetName: "Wild Shape" });
    expect(e.activity.data.creatureTypes).toEqual(["fey"]);
    const [slot] = e.additionalActivities;
    expect(slot.init).toEqual({ name: "Summon with Spell Slot", type: "summon" });
    expect(slot.build.consumptionOverride.targets[0]).toMatchObject({ type: "spellSlots", value: "1" });
    expect(typeof slot.overrides.func).toBe("function");
  });

  it("Wild Companion spends only Wild Shape under 2014 rules", () => {
    const e = build(ClassEnrichers.Druid.WildCompanion, { is2014: true });
    expect(e.type).toBe("summon");
    expect(e.activity.itemConsumeTargetName).toBe("Wild Shape");
    expect(e.activity.data.creatureTypes).toEqual(["fey"]);
    expect(e.additionalActivities).toEqual([]);
  });

  it("Investment of the Chain Master offers flying and swimming familiars with their speed", () => {
    const e = build(ClassEnrichers.Warlock.EldritchInvocationsInvestmentOfTheChainMaster);
    expect(e.useDefaultAdditionalActivities).toBe(true);
    expect(e.addToDefaultAdditionalActivities).toBe(true);
    expect(e.additionalActivities.map((a: any) => a.init.name)).toEqual(["Find Familiar with Flight", "Find Familiar with Swimming", "Familiar Benefits"]);
    expect(e.additionalActivities[0].overrides.data).toMatchObject({
      summon: { mode: "cr" }, match: { saves: true }, profiles: [{ cr: "0", types: ["beast"] }],
    });
    expect(e.effects.map((effect: any) => [effect.name, effect.activityMatch, effect.changes[0].key])).toEqual([
      ["Investment of Flight", "Find Familiar with Flight", "system.attributes.movement.speeds.fly"],
      ["Investment of Swimming", "Find Familiar with Swimming", "system.attributes.movement.speeds.swim"],
      ["Investment of the Chain Master: Familiar Benefits", "Familiar Benefits", "system.damage.base.types"],
    ]);
  });

  it("Investment of the Chain Master enchants a familiar attack with Necrotic and Radiant", () => {
    const e = build(ClassEnrichers.Warlock.EldritchInvocationsInvestmentOfTheChainMaster);
    const benefits = e.additionalActivities[2];
    expect(benefits.init.type).toBe("enchant");
    expect(benefits.overrides.data.restrictions).toEqual({ type: "weapon", allowMagical: true, categories: [], properties: [] });
    const profile = e.effects[2];
    expect(profile.type).toBe("enchant");
    expect(profile.changes.map((c: any) => c.value)).toEqual(["necrotic", "radiant"]);
    expect(e.override.descriptionSuffix).toContain("Familiar Benefits");
  });

  it("Investment of the Chain Master 2014 makes the familiar's attack magical instead", () => {
    const e = build(ClassEnrichers.Warlock.EldritchInvocationsInvestmentOfTheChainMaster, { is2014: true });
    expect(e.effects[2].changes).toEqual([expect.objectContaining({ key: "system.properties", value: "mgc" })]);
    expect(e.override.descriptionSuffix).toContain("magical");
  });

  it("Investment of the Chain Master does not repeat its summons on the DDB actions", () => {
    const e = build(ClassEnrichers.Warlock.EldritchInvocationsInvestmentOfTheChainMaster, { isAction: true });
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
});

/** Turn-edge expiries and formulas checked against the DDB feature text. */
describe("feature riders expire on the creature the text names", () => {
  it("Eventide's Splendor: the inspired creature's invisibility and the healed creature's speed follow their own turns", () => {
    const e = build(ClassEnrichers.Bard.EventidesSplendor);
    const invisible = e.effects.find((effect: any) => effect.name === "Shadow of the New Moon: Invisible");
    const speed = e.effects.find((effect: any) => effect.name === "Lunar Vitality");
    expect(invisible.options.expiry).toBe("targetStart");
    expect(invisible.data).toBeUndefined();
    expect(speed.options.expiry).toBe("targetEnd");
    expect(speed.data).toBeUndefined();

    // only the creature who received the die turns invisible; the bard's own is Inspired Eclipse
    const shadow = e.additionalActivities.find((a: any) => a.init.name === "Shadow of the New Moon");
    expect(shadow.build.targetOverride.affects.count).toBe("1");
  });

  it("Twilight Shroud's cover lapses at the start of the cleric's turn", () => {
    const [shrouded] = build(ClassEnrichers.Cleric.TwilightShroud, { is2014: true }).effects;
    expect(shrouded.options.expiry).toBe("sourceStart");
    expect(shrouded.data).toBeUndefined();
  });

  it("Oceanic Gift's Stormborn flight uses the dnd5e 6 speed paths", () => {
    const [stormborn] = build(ClassEnrichers.Druid.OceanicGift).effects;
    const fly = stormborn.changes.find((c: any) => c.key.includes("movement"));
    expect(fly).toMatchObject({
      key: "system.attributes.movement.speeds.fly",
      value: "@attributes.movement.speeds.walk",
    });
  });

  it("Telepathic Speech reaches at least 1 mile", () => {
    const e = build(ClassEnrichers.Sorcerer.TelepathicSpeech);
    expect(e.activity.data.range.value).toBe("max(1, @abilities.cha.mod)");
  });
});

describe("feature-held scales rooted on their class", () => {
  const RANGER = { ddbCharacter: { raw: { classes: [{ name: "Rogue", _id: "rogue000000000aa" }, { name: "Ranger", _id: "ranger00000000aa" }] } } };

  it("Favored Foe reads its die scale against the ranger's level", () => {
    expect(build(ClassEnrichers.Ranger.FavoredFoe, { ddbParser: RANGER }).override.data.flags)
      .toEqual({ dnd5e: { advancementRoot: "ranger00000000aa" } });
    // the muncher has no character, so no root
    expect(build(ClassEnrichers.Ranger.FavoredFoe).override.data.flags).toEqual({});
  });
});

describe("single save definitions", () => {
  it.each([
    ["TakeGhastlyForm"],
    ["WrathOfTheWild"],
  ])("%s builds its Unnerving Aura as one Wisdom save against the spell save DC", (name) => {
    const aura = build((ClassEnrichers.Ranger as any)[name]).additionalActivities.find((a: any) => a.init?.name === "Unnerving Aura");
    expect(aura.build.saveOverride).toEqual({ ability: ["wis"], dc: { calculation: "spellcasting", formula: "" } });
    expect(aura.overrides.data.save).toBeUndefined();
  });
});

describe("recovery periods", () => {
  it("Symbiotic Biosphere's Retaliate recharges at the start of the druid's own turn", () => {
    // "can't do so again until the start of your next turn": `turn` would refill on every
    // combatant's turn, which is once per turn rather than once per round
    const { uses } = build(ClassEnrichers.Druid.SymbioticBiosphere).retaliateActivity.overrides.data;
    expect(uses).toMatchObject({ max: "1", recovery: [{ period: "turnStart", type: "recoverAll" }] });
  });
});

describe("damage formulas CharacterFeatureFactory._setLevelScales used to mask", () => {
  it("Moxie's Unarmed Strike activities roll the Fisticuffs die and opt out of the Moxie point scale", () => {
    const e = build(ClassEnrichers.Pugilist.Moxie);
    for (const name of ["One-Two Punch", "Stick and Move"]) {
      const hint = e.additionalActivities.find((a: any) => a.action?.name === name);
      expect(hint.overrides.data.damage.parts).toEqual([
        expect.objectContaining({ types: ["bludgeoning"], custom: { enabled: true, formula: "@scale.pugilist.fisticuffs + @abilities.str.mod" } }),
      ]);
    }
    expect(e.override.data.flags.ddbimporter.skipScale).toBe(true);
  });

  it("Tentacle of the Deeps deals flat scaled cold damage with no ability modifier", () => {
    const parts = build(ClassEnrichers.Warlock.TentacleOfTheDeepsAttack).activity.data.damage.parts;
    expect(parts).toEqual([
      expect.objectContaining({ types: ["cold"], custom: { enabled: true, formula: "@scale.the-fathomless.tentacle-of-the-deeps" } }),
    ]);
  });

  it("Elemental Epitome's damage is one Martial Arts die", () => {
    const hint = build(ClassEnrichers.Monk.ElementalEpitome).additionalActivities.find((a: any) => a.init?.name === "Elemental Epitome Damage");
    expect(hint.build.damageParts[0].custom.formula).toBe("@scale.monk.die");
  });
});

// Paladin Blessed Warrior and Ranger Druidic Warrior: Fighting Style feats granting two cantrips
describe("Fighting Style cantrip options", () => {
  it("are Fighting Style feats under their own name, as in the PHB", () => {
    const e = named(ClassEnrichers.Paladin.BlessedWarrior, "Fighting Style: Blessed Warrior");
    expect(e.override.data).toMatchObject({
      name: "Blessed Warrior",
      system: { type: { value: "class", subtype: "fightingStyle" }, requirements: "Paladin" },
    });
  });

  it("carry a two-cantrip choice from the class list, on imports too", () => {
    const munched = named(ClassEnrichers.Ranger.DruidicWarrior, "Fighting Style: Druidic Warrior", { ddbParser: { originalName: "Fighting Style: Druidic Warrior", isMuncher: true } });
    const [advancement] = munched.additionalAdvancements;
    expect(advancement.type).toBe("ItemChoice");
    expect(advancement.configuration).toMatchObject({
      choices: { 0: { count: 2, replacement: false } },
      restriction: { level: "0", list: ["class:druid"] },
      type: "spell",
      spell: { ability: ["wis"], method: "spell", prepared: 2 },
    });
    // a character import carries it too; linkSpells records DDB's picks in it
    expect(named(ClassEnrichers.Ranger.DruidicWarrior, "Fighting Style: Druidic Warrior").additionalAdvancements).toHaveLength(1);
    // the 2014 (Tasha's) printing already gets a cantrip choice from DDB's own spell choice
    expect(named(ClassEnrichers.Ranger.DruidicWarrior, "Fighting Style: Druidic Warrior", { is2014: true, ddbParser: { originalName: "Fighting Style: Druidic Warrior", isMuncher: true } }).additionalAdvancements).toEqual([]);
  });
});

describe("fighter Blade Breaker maneuver save DC", () => {
  const maneuver = "Blade Breaker Maneuvers: Disarming Swipe";
  const dcFor = (options: Record<string, any> = {}) =>
    named(ClassEnrichers.Fighter._BladeBreakerManeuver, maneuver, options).activity.data.save.dc.formula;
  const choosing = (ability: string) => ({ character: { options: { class: [{ definition: { name: `Martial Maneuvers: ${ability}` } }], race: [], feat: [] } } });

  it("follows the ability the fighter chose for Martial Maneuvers", () => {
    expect(dcFor(choosing("Strength"))).toBe("8 + @prof + @abilities.str.mod");
    expect(dcFor(choosing("Dexterity"))).toBe("8 + @prof + @abilities.dex.mod");
  });

  it("takes the higher of the two without a choice, and leaves the shared table alone", () => {
    expect(dcFor()).toBe("8 + @prof + max(@abilities.str.mod, @abilities.dex.mod)");
    dcFor(choosing("Dexterity"));
    expect(dcFor()).toBe("8 + @prof + max(@abilities.str.mod, @abilities.dex.mod)");
  });
});

describe("official export review third pass: small shape corrections", () => {
  it("barbarian IntimidatingPresence is a save whose Frightened is a native status effect", () => {
    const e = build(ClassEnrichers.Barbarian.IntimidatingPresence);
    expect(e.type).toBe("save");
    expect(e.activity.data.save).toMatchObject({ ability: ["wis"], dc: { calculation: "str" } });
    const [frightened] = e.effects;
    expect(frightened).toMatchObject({ activityMatch: "Save", statuses: ["Frightened"] });
    expect(frightened.noCreate).toBeUndefined();
    expect(frightened.midiOnly).toBeUndefined();
    expect(e.override.ignoredConsumptionActivities).toEqual(["Save"]);
  });

  it.each([false, true])("rogue RendMind is a Wisdom save against 8 + Dex + proficiency (2014: %s)", (is2014) => {
    const e = build(ClassEnrichers.Rogue.RendMind, { is2014 });
    expect(e.type).toBe("save");
    expect(e.activity).toMatchObject({
      addItemConsume: true,
      targetType: "creature",
      data: { save: { ability: ["wis"], dc: { calculation: "dex", formula: "" } } },
    });
    // the die-spending restore utility must not offer the Stunned effect
    const [restore] = e.additionalActivities;
    expect(restore.init.name).toBe("Spend Psionic Energy Die to Restore Use");
    expect(restore.build.noeffect).toBe(true);
  });

  it("monk ElementalBurst is a Magic action Dexterity save at 120 feet with half damage on a success", () => {
    const e = build(ClassEnrichers.Monk.ElementalBurst);
    expect(e.type).toBe("save");
    expect(e.activity).toMatchObject({
      activationType: "action",
      targetType: "creature",
      data: {
        range: { value: "120", units: "ft" },
        save: { ability: ["dex"], dc: { calculation: "wis" } },
        damage: { onSave: "half" },
      },
    });
    expect(e.activity.data.damage.parts[0].custom.formula).toBe("@scale.elements.elemental-burst");
  });

  it("monk DeflectAttackRedirectAttack's save DC is the monk's Wisdom", () => {
    const e = build(ClassEnrichers.Monk.DeflectAttackRedirectAttack);
    expect(e.activity.data.save).toEqual({ ability: ["dex"], dc: { calculation: "wis", formula: "" } });
  });

  it("monk HandOfUltimateMercy heals 4d10 plus Wisdom rather than Wisdom alone", () => {
    const healing = build(ClassEnrichers.Monk.HandOfUltimateMercy).activity.data.healing;
    expect(healing).toMatchObject({ number: 4, denomination: 10, bonus: "@abilities.wis.mod", types: ["healing"] });
    expect(healing.custom.enabled).toBe(false);
  });

  it("artificer AdvancedArtifice restores a Flash of Genius use in 2024 and builds nothing in 2014", () => {
    const modern = build(ClassEnrichers.Artificer.AdvancedArtifice);
    expect(modern.type).toBe("utility");
    expect(modern.activity).toMatchObject({ addItemConsume: true, itemConsumeTargetName: "Flash of Genius", itemConsumeValue: "-1" });
    expect(modern.activity.activityConsumeValue).toBeUndefined();
    expect(build(ClassEnrichers.Artificer.AdvancedArtifice, { is2014: true }).activity).toBeNull();
  });

  it("druid Wildfire Spirit and Wild Companion keep the Wild Shape link off their free activities", () => {
    expect(build(ClassEnrichers.Druid.SummonWildfireSpirit).override.ignoredConsumptionActivities)
      .toEqual(["Wildfire Summoning Damage", "Command Spirit"]);
    expect(build(ClassEnrichers.Druid.WildCompanion).override.ignoredConsumptionActivities)
      .toEqual(["Summon with Spell Slot"]);
    expect(build(ClassEnrichers.Druid.WildCompanion, { is2014: true }).override).toBeNull();
  });
});

describe("heals equal to damage dealt", () => {
  it("Blood Runic Power heals an entered amount, not a fresh roll", () => {
    const e = named(ClassEnrichers.Paladin.RunicPower, "Runic Power: Blood");
    const [blood] = e.additionalActivities;
    expect(blood.init.name).toBe("Runic Power: Blood");
    expect(blood.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" } });
    expect(blood.build.healingPart.number ?? null).toBeNull();
    expect(blood.build.activationOverride.condition).toMatch(/situational bonus/);
  });

  it("Devouring Plague heals an entered amount, not a separate 1d10", () => {
    const heal = build(ClassEnrichers.Cleric.DevouringPlague).additionalActivities[0];
    expect(heal.build.healingPart).toMatchObject({ custom: { enabled: true, formula: "0" } });
    expect(heal.build.activationOverride.condition).toMatch(/situational bonus/);
  });
});

describe("subclass spell list identity", () => {
  afterEach(() => {
    setDnd5e61Features(false);
  });

  const identity = async (Enricher: TEnricher, options: Parameters<typeof makeEnricherData>[1]) => {
    const e = build(Enricher, { ...options, ddbParser: { ddbDefinition: { description: "" }, ...options?.ddbParser } });
    e.spellListExtractor.generateSpellList = vi.fn(async () => undefined);
    await e.customFunction({});
    return e.spellListExtractor.identity;
  };

  it("names a subclass's list by the subclass identifier, with its earlier forms", async () => {
    setDnd5e61Features(true);
    expect(await identity(ClassEnrichers.Druid.CircleOfTheSpells, { klass: "Druid", subKlass: "Circle of the Moon" }))
      .toEqual({ identifier: "circle-moon", earlierIdentifiers: ["circle-moon", "moon"], otherIdentifiers: [] });
    expect(await identity(ClassEnrichers.Warlock.ExtraSpells, { klass: "Warlock", subKlass: "Fiend Patron" }))
      .toEqual({ identifier: "fiend-patron", earlierIdentifiers: ["fiend-patron", "fiend"], otherIdentifiers: [] });
  });

  // the feature-name form (`undead`) is added by SpellListExtractor
  it("does not take the other ruleset's printing of the subclass as an earlier page", async () => {
    setDnd5e61Features(true);
    const warlock2014 = { _class: { definition: { id: 1, sources: [{ sourceId: 1, sourceType: 1 }] } } };
    expect(await identity(ClassEnrichers.Warlock.ExtraSpells, { klass: "Warlock", subKlass: "The Undead", ddbParser: warlock2014 }))
      .toEqual({ identifier: "the-undead", earlierIdentifiers: ["the-undead"], otherIdentifiers: ["undead-patron"] });
    expect(await identity(ClassEnrichers.Warlock.ExtraSpells, { klass: "Warlock", subKlass: "The Undead" }))
      .toEqual({ identifier: "undead-patron", earlierIdentifiers: ["undead-patron"], otherIdentifiers: ["the-undead"] });
  });

  it("keeps the short form before dnd5e 6.1", async () => {
    expect(await identity(ClassEnrichers.Cleric.DomainSpells, { klass: "Cleric", subKlass: "Life Domain" }))
      .toEqual({ identifier: "life", earlierIdentifiers: ["life", "life-domain"], otherIdentifiers: [] });
  });
});

describe("druid Vermin Companions", () => {
  const VerminCompanions = ClassEnrichers.Druid.VerminCompanions as any;

  it("names its summons as FindFamiliar expects, so they get the swarm forms", () => {
    expect([VerminCompanions.WILD_SHAPE_ACTIVITY, VerminCompanions.SPELL_SLOT_ACTIVITY]).toEqual(SWARM_FORMS_ACTIVITIES);
  });

  it("builds DDB's swarm actions as riders instead of druid activities", () => {
    const e = build(VerminCompanions);
    expect(e.useDefaultAdditionalActivities).toBe(false);
    const byName = Object.fromEntries(e.additionalActivities.map((a: any) => [a.init.name, a]));
    expect(Object.keys(byName)).toEqual([
      "Swarm Familiar (Wild Shape)",
      "Swarm Familiar (Spell Slot)",
      "Swarm Benefits",
      "Biting Menace",
      "Biting Menace (Vile Bites)",
      "Biting Menace (Biting Assault)",
      "Underfoot",
    ]);
    expect(byName["Swarm Benefits"].init.type).toBe("enchant");
    // the summons and the enchantment gate their effects on druid levels
    for (const name of ["Swarm Familiar (Wild Shape)", "Swarm Familiar (Spell Slot)", "Swarm Benefits"]) {
      expect(byName[name].overrides.data.visibility).toEqual({ identifier: "druid" });
    }
    // a Friendly swarm, so Underfoot's enemy filter spares the druid's allies
    for (const name of ["Swarm Familiar (Wild Shape)", "Swarm Familiar (Spell Slot)"]) {
      expect(byName[name].overrides.data.match).toEqual({
        ability: "", attacks: false, disposition: true, proficiency: false, saves: false,
      });
    }
    expect(byName["Biting Menace"].build.damageParts[0]).toMatchObject({ number: 1, denomination: 10, types: ["piercing"] });
    expect(byName["Biting Menace (Vile Bites)"].build.damageParts[0].types).toEqual(["piercing", "necrotic"]);
    const assault = byName["Biting Menace (Biting Assault)"];
    expect(assault.init.type).toBe("save");
    expect(assault.build).toMatchObject({ onSave: "full", saveOverride: { ability: ["str"] } });
    expect(byName.Underfoot.overrides.data.behaviors).toEqual([expect.objectContaining({ type: "difficultTerrain" })]);
  });

  it("enchants the swarm with one Swarm Benefits profile per druid level tier", () => {
    const e = build(VerminCompanions);
    const profiles = e.effects.filter((effect: any) => effect.type === "enchant");
    expect(profiles.map((p: any) => [p.data.flags.ddbimporter.effectIdLevel, p.data.flags.ddbimporter.activityRiders])).toEqual([
      [{ min: null, max: 5 }, ["verminBiteMen003", "verminUnderfoot0"]],
      [{ min: 6, max: 13 }, ["verminBiteMen006", "verminUnderfoot0"]],
      [{ min: 14, max: null }, ["verminBiteMen014", "verminUnderfoot0"]],
    ]);
    for (const profile of profiles) expect(profile.activityMatch).toBe("Swarm Benefits");
    // the rider ids are the activities' own
    const ids = e.additionalActivities.map((a: any) => a.overrides.id).filter(Boolean);
    expect(ids).toEqual(["verminBiteMen003", "verminBiteMen006", "verminBiteMen014", "verminUnderfoot0"]);
    // Biting Assault is rolled on the swarm against the druid's DC, fixed on application
    const assault = profiles[2];
    expect(assault.originReplacement).toBe(true);
    expect(assault.changes).toEqual([
      expect.objectContaining({ key: "activities[save].save.dc.calculation", value: "" }),
      expect.objectContaining({ key: "activities[save].save.dc.formula", value: "@abilities.wis.dc" }),
    ]);
    const prone = e.effects.find((effect: any) => effect.name === "Prone");
    expect(prone).toMatchObject({ activityMatch: "Biting Menace (Biting Assault)", statuses: ["prone"] });
  });

  it("applies Scamper to the summoned swarm from druid level 6", () => {
    const e = build(VerminCompanions);
    const scamper = e.effects.find((effect: any) => effect.name === "Strengthened Swarm: Scamper");
    expect(scamper.activitiesMatch).toEqual(SWARM_FORMS_ACTIVITIES);
    expect(scamper.options?.transfer).not.toBe(true);
    expect(scamper.data.flags.ddbimporter.effectIdLevel).toEqual({ min: 6, max: null });
    expect(scamper.changes).toEqual([
      expect.objectContaining({
        key: "system.attributes.movement.speeds.climb",
        value: "@attributes.movement.speeds.walk",
        replacement: "target",
      }),
    ]);
  });

  it("leaves Strengthened Swarm and Vermin Dominion as their descriptions", () => {
    const strengthened = build(ClassEnrichers.Druid.StrengthenedSwarm);
    expect(strengthened.clearAutoEffects).toBe(true);
    expect(strengthened.type).toBe("none");
    expect(strengthened.effects).toEqual([]);
    const dominion = build(ClassEnrichers.Druid.VerminDominion);
    expect(dominion.type).toBe("none");
    expect(dominion.effects).toEqual([]);
    // both point the reader at the feature that now carries their benefits
    expect(strengthened.override.descriptionSuffix).toContain("Vermin Companions");
    expect(dominion.override.descriptionSuffix).toContain("Swarm Benefits");
    expect(build(VerminCompanions).override.descriptionSuffix).toContain("Implementation Details");
  });

  it("reads Vermin Protectors' spent use from the Manifest action, but not on a munch", () => {
    const actions = { class: [{ name: "Manifest Vermin Protectors", limitedUse: { numberUsed: 1, maxUses: 1 } }] };
    const imported = build(ClassEnrichers.Druid.VerminProtectors, { actions });
    expect(imported.override.uses).toEqual({ spent: 1, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] });
    const munched = build(ClassEnrichers.Druid.VerminProtectors, { actions, ddbParser: { isMuncher: true } });
    expect(munched.override.uses.spent).toBe(0);
  });
});

describe("ranger companion benefits on the summon", () => {
  const Ranger = ClassEnrichers.Ranger as any;

  it("gives Ghastly Hound to the grim from level 11, never to the ranger", () => {
    const e = build(Ranger.Grim);
    const hound = e.effects.find((effect: any) => effect.name === "Ghastly Hound");
    expect(hound.options.transfer).toBe(false);
    expect(hound.data.flags.ddbimporter.effectIdLevel).toEqual({ min: 11, max: null });
    const link = e.activity.data.effects.find((effect: any) => effect._id === hound.data._id);
    expect(link.level).toEqual({ min: 11, max: null });
    expect(e.activity.data.visibility).toEqual({ identifier: "ranger" });
  });

  it("builds Grave Bond's Inescapable Fate and points at Grim for Ghastly Hound", () => {
    const e = build(Ranger.GraveBond);
    expect(e.activity).toMatchObject({ name: "Inescapable Fate", activationType: "reaction" });
    expect(e.override.descriptionSuffix).toContain("Grim");
  });

  it("enchants the 2024 beast's Beast's Strike with one Beast Benefits profile per tier", () => {
    const e = build(Ranger.PrimalCompanion);
    const added = e.additionalActivities.filter((a: any) => a.init);
    const benefits = added.find((a: any) => a.init.name === "Beast Benefits");
    expect(benefits.init.type).toBe("enchant");
    expect(benefits.overrides.data.visibility).toEqual({ identifier: "ranger", level: { min: 7, max: null } });
    const riders = added.filter((a: any) => a.init.name === "Bestial Fury");
    expect(riders.map((a: any) => [a.overrides.id, a.build.damageParts[0].denomination, a.build.damageParts[0].types]))
      .toEqual([["beastBestialFu06", 6, ["force"]], ["beastBestialFu10", 10, ["force"]]]);
    for (const rider of riders) expect(rider.overrides.allowCritical).toBe(true);
    expect(e.effects.map((p: any) => [p.data.flags.ddbimporter.effectIdLevel, p.data.flags.ddbimporter.activityRiders])).toEqual([
      [{ min: 7, max: 10 }, []],
      [{ min: 11, max: 19 }, ["beastBestialFu06"]],
      [{ min: 20, max: null }, ["beastBestialFu10"]],
    ]);
    for (const profile of e.effects) {
      expect(profile.changes).toEqual(expect.arrayContaining([
        expect.objectContaining({ key: "system.damage.base.types", value: "force" }),
      ]));
    }
  });

  it("leaves the 2014 Primal Companion without Beast Benefits", () => {
    const e = build(Ranger.PrimalCompanion, { is2014: true });
    expect(e.additionalActivities.map((a: any) => a.init?.name)).not.toContain("Beast Benefits");
    expect(e.effects).toEqual([]);
  });

  it("makes Bestial Fury and the 2024 Exceptional Training description only", () => {
    const fury = build(Ranger.BestialFury);
    expect(fury.type).toBe("none");
    expect(fury.override.descriptionSuffix).toContain("Beast Benefits");
    const fury2014 = build(Ranger.BestialFury, { is2014: true });
    expect(fury2014.type).toBeNull();
    expect(fury2014.useDefaultAdditionalActivities).toBe(true);
    const training = build(Ranger.ExceptionalTraining);
    expect(training.type).toBe("none");
    expect(training.activity).toBeNull();
    expect(training.effects).toEqual([]);
    const training2014 = build(Ranger.ExceptionalTraining, { is2014: true });
    expect(training2014.type).toBe("enchant");
    expect(training2014.effects[0].magicalBonus).toEqual({ makeMagical: true });
  });

  it("grows the summoned drake at 7 and 15 and types its Bite bonus by the summoned essence", () => {
    const e = build(Ranger.DrakeCompanion);
    expect(e.activity.data.visibility).toEqual({ identifier: "ranger" });
    expect(e.activity.data.creatureSizes).toEqual(["sm"]);
    expect(e.activity.data.bonuses.attackDamage).toMatch(/drake-companion\[@summon\.flags\.ddbimporter\.summons\.subType]$/);
    expect(e.effects.map((effect: any) => [
      effect.data._id,
      effect.activityMatch,
      effect.data.flags.ddbimporter.effectIdLevel,
      effect.changes.find((c: any) => c.key === "system.traits.size").value,
    ])).toEqual([
      ["drakeBondOfFang0", "Summon After Long Rest", { min: 7, max: 14 }, "med"],
      ["drakePerfectBond", "Summon After Long Rest", { min: 15, max: null }, "lg"],
    ]);
    for (const effect of e.effects) {
      expect(effect.changes).toEqual(expect.arrayContaining([
        expect.objectContaining({ key: "system.attributes.movement.speeds.fly", replacement: "target" }),
      ]));
    }
  });

  it("leaves Bond of Fang and Scale and Perfected Bond pointing at Drake Companion", () => {
    const bond = build(Ranger.BondOfFangAndScale);
    expect(bond.type).toBe("none");
    expect(bond.activity).toBeNull();
    expect(bond.override.descriptionSuffix).toContain("Drake Companion");
    for (const effect of bond.effects) expect(effect.options.transfer).toBe(true);
    expect(build(Ranger.PerfectedBond).override.descriptionSuffix).toContain("Drake Companion");
  });
});

describe("artificer Steel Defender benefits on the summon", () => {
  const Artificer = ClassEnrichers.Artificer as any;

  it("matches Intelligence and gates on artificer levels", () => {
    for (const is2014 of [true, false]) {
      const e = build(Artificer.SteelDefender, { is2014 });
      expect(e.activity.data.match).toEqual({ ability: "int" });
      expect(e.activity.data.visibility).toEqual({ identifier: "artificer" });
    }
  });

  it("gives the 2014 defender +2 AC from level 15 through the summon", () => {
    const e = build(Artificer.SteelDefender, { is2014: true });
    const ac = e.effects.find((effect: any) => effect.data._id === "steelDefImpAC015");
    expect(ac.options.transfer).toBe(false);
    // linked only to the summon, never offered as a Defender Benefits profile
    expect(ac.activityTypesMatch).toEqual(["summon"]);
    expect(ac.changes).toEqual([expect.objectContaining({ key: "system.attributes.ac.bonus", value: "2" })]);
    expect(ac.data.flags.ddbimporter.effectIdLevel).toEqual({ min: 15, max: null });
    expect(e.activity.data.effects).toEqual([{ _id: "steelDefImpAC015", level: { min: 15, max: null } }]);
    expect(build(Artificer.SteelDefender).effects.map((effect: any) => effect.data._id)).toEqual(["steelDefBenefit0"]);
  });

  it("enchants the defender's Deflect Attack with Improved Deflection from level 15", () => {
    for (const is2014 of [true, false]) {
      const e = build(Artificer.SteelDefender, { is2014 });
      const names = e.additionalActivities.map((a: any) => a.init.name);
      expect(names).toEqual(["Revive Defender", "Defender Benefits", "Improved Deflection"]);
      const benefits = e.additionalActivities[1];
      expect(benefits.init.type).toBe("enchant");
      expect(benefits.overrides.data.visibility).toEqual({ identifier: "artificer", level: { min: 15, max: null } });
      const rider = e.additionalActivities[2];
      expect(rider.overrides.id).toBe("steelDefImpDefl0");
      expect(rider.build.damageParts[0]).toMatchObject({
        number: 1, denomination: 4, bonus: "@flags.dnd5e.summon.mod", types: ["force"],
      });
      const profile = e.effects.find((effect: any) => effect.type === "enchant");
      expect(profile.activityMatch).toBe("Defender Benefits");
      expect(profile.data.flags.ddbimporter.activityRiders).toEqual(["steelDefImpDefl0"]);
      expect(profile.data.system.magical).toBe(false);
      expect(e.override.descriptionSuffix).toContain("Defender Benefits");
    }
  });

  it("makes Improved Defender description only", () => {
    for (const is2014 of [true, false]) {
      const e = build(Artificer.ImprovedDefender, { is2014 });
      expect(e.type).toBe("none");
      expect(e.override.descriptionSuffix).toContain("Steel Defender");
    }
    expect(build(Artificer.ImprovedDefender, { is2014: true }).override.descriptionSuffix).toContain("Armor Class");
    expect(build(Artificer.ImprovedDefender).override.descriptionSuffix).not.toContain("Armor Class");
  });
});

describe("wizard Durable Summons", () => {
  const Wizard = ClassEnrichers.Wizard as any;

  it("gives 2024 summons twice the wizard level in temporary HP and resistances", () => {
    const e = build(Wizard.DurableSummons);
    expect(e.activity.data.healing.custom.formula).toBe("2 * @classes.wizard.levels");
    expect(e.effects.map((effect: any) => effect.name)).toEqual(["Durable Summons: Resistances"]);
  });

  it("gives 2014 summons a flat 30 temporary HP and no resistances", () => {
    const e = build(Wizard.DurableSummons, { is2014: true });
    expect(e.activity.data.healing).toMatchObject({ types: ["temphp"], custom: { enabled: true, formula: "30" } });
    expect(e.effects).toEqual([]);
  });
});

describe("companion benefits applied to a familiar or companion", () => {
  it("Shared Rage applies B/P/S Resistance to the primal companion for a Rage", () => {
    const e = build((ClassEnrichers.Barbarian as any).SharedRage);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Shared Rage", activationType: "special", targetCount: 1 });
    expect(e.effects[0].options.durationSeconds).toBe(600);
    expect(e.effects[0].changes.map((c: any) => c.value)).toEqual(["bludgeoning", "piercing", "slashing"]);
  });

  it("Strength of Spirit gives the familiar four times the sorcerer level in Hit Points", () => {
    const e = build((ClassEnrichers.Sorcerer as any).StrengthOfSpirit);
    expect(e.addToDefaultAdditionalActivities).toBe(true);
    expect(e.additionalActivities.map((a: any) => [a.init.name, a.init.type])).toEqual([["Empower Phantom Companion", "heal"]]);
    // the heal fills the Hit Points the effect adds to the maximum
    expect(e.additionalActivities[0].build.healingPart.custom.formula).toBe("4 * @classes.sorcerer.levels");
    expect(e.effects[0]).toMatchObject({ activityMatch: "Empower Phantom Companion", originReplacement: true });
    expect(e.effects[0].changes).toEqual([
      expect.objectContaining({ key: "system.attributes.hp.max", value: "4 * @classes.sorcerer.levels" }),
    ]);
    const action = build((ClassEnrichers.Sorcerer as any).StrengthOfSpirit, { isAction: true });
    expect(action.additionalActivities).toEqual([]);
    expect(action.effects).toEqual([]);
  });

  it("Origami Familiar's Origami Form makes the familiar a Construct with its Immunities", () => {
    const Origami = (ClassEnrichers.Wizard as any).OrigamiFamiliar;
    const e = build(Origami);
    expect(e.additionalActivities[0].init.name).toBe("Origami Form");
    const form = e.effects.find((effect: any) => effect.name === "Origami Form");
    expect(form.activityMatch).toBe("Origami Form");
    expect(form.changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.details.type.value", "construct"],
      ["system.traits.di.value", "poison"],
      ["system.traits.di.value", "psychic"],
      ["system.traits.ci.value", "poisoned"],
    ]);
    const form2014 = build(Origami, { is2014: true }).effects.find((effect: any) => effect.name === "Origami Form");
    expect(form2014.changes.map((c: any) => c.key)).not.toContain("system.traits.ci.value");
    expect(e.override.descriptionSuffix).toContain("Origami Form");
  });

  it("Pet Specialization applies the beast's share of Cunning and Tenacity", () => {
    const Pet = (ClassEnrichers.Ranger as any).PetSpecialization;
    const cunning = build(Pet, { ddbParser: { _chosen: [{ label: "Cunning" }] } });
    expect(cunning.additionalActivities.map((a: any) => a.init.name)).toEqual(["Empower Beast"]);
    expect(cunning.effects.map((effect: any) => [effect.name, effect.activityMatch])).toEqual([
      ["Pet Specialization: Cunning", undefined],
      ["Pet Specialization: Cunning (Beast)", "Empower Beast"],
    ]);
    const tenacity = build(Pet, { ddbParser: { _chosen: [{ label: "Tenacity" }] } });
    expect(cunning.additionalActivities[0].init.type).toBe("utility");
    expect(tenacity.additionalActivities[0].init.type).toBe("heal");
    expect(tenacity.additionalActivities[0].build.healingPart.custom.formula).toBe("@classes.ranger.levels");
    const beast = tenacity.effects.find((effect: any) => effect.activityMatch === "Empower Beast");
    expect(beast.originReplacement).toBe(true);
    expect(beast.changes[0]).toMatchObject({ key: "system.attributes.hp.max", value: "@classes.ranger.levels" });
    const ferocity = build(Pet, { ddbParser: { _chosen: [{ label: "Ferocity" }] } });
    expect(ferocity.additionalActivities.map((a: any) => a.init.name)).toEqual(["Ferocity: Regain Hit Points"]);
    expect(build(Pet).additionalActivities.map((a: any) => a.init.name)).toEqual(["Ferocity: Regain Hit Points"]);
  });
});
