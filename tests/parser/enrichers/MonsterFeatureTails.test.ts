import { setMockSettings } from "../../_setup/foundryMocks";
import Maneuver from "../../../src/parser/enrichers/monster/Generic/Maneuver";
import DeflectMissile from "../../../src/parser/enrichers/monster/Generic/DeflectMissile";
import Counterattack from "../../../src/parser/enrichers/monster/Generic/Counterattack";
import Parry from "../../../src/parser/enrichers/monster/Generic/Parry";
import WarCry from "../../../src/parser/enrichers/monster/Generic/WarCry";
import GrappleConditions from "../../../src/parser/enrichers/monster/Generic/GrappleConditions";
import ConsumeLife from "../../../src/parser/enrichers/monster/Generic/ConsumeLife";
import DamageAura from "../../../src/parser/enrichers/monster/Generic/DamageAura";
import ObserverCheck from "../../../src/parser/enrichers/monster/Generic/ObserverCheck";
import OngoingDamage from "../../../src/parser/enrichers/monster/Generic/OngoingDamage";
import StagedSave from "../../../src/parser/enrichers/monster/Generic/StagedSave";
import InfernalWound from "../../../src/parser/enrichers/monster/Generic/InfernalWound";
import FeyMelody from "../../../src/parser/enrichers/monster/Generic/FeyMelody";
import StatusRider from "../../../src/parser/enrichers/monster/Generic/StatusRider";
import StirgeBloodDrain from "../../../src/parser/enrichers/monster/Stirge/BloodDrain";
import BloodLeechBloodDrain from "../../../src/parser/enrichers/monster/BloodLeech/BloodDrain";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";
import type _MonsterFeatureSupport from "../../../src/parser/enrichers/monster/Generic/_MonsterFeatureSupport";

beforeEach(() => setMockSettings({ "enable-ddb-macro-region-behaviors": true, "add-ddb-macro-region-behaviors": true }));

beforeAll(() => installActivityConfigStubs());

function feature<T extends _MonsterFeatureSupport>(
  Enricher: new (options: ConstructorParameters<typeof DamageAura>[0]) => T,
  name: string,
  text: string,
  parser: Record<string, unknown> = {},
): T {
  const e = makeEnricherData(Enricher, {
    name,
    actions: null,
    ddbParser: { strippedHtml: text, actionData: { damageParts: [] }, ...parser },
  });
  e.document = { system: { activities: {} }, effects: [] };
  return e;
}

describe("monster aura variants", () => {
  it.each([
    ["start", "turnStart", "5", 2],
    ["end", "turnEnd", "15", 4],
  ])("preserves %s timing, radius and dice", (edge, activation, radius, dice) => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      `At the ${edge} of each of the test creature's turns, each creature in a ${radius}-foot Emanation takes 12 (${dice}d6) Fire damage.`,
    );
    expect(e.activity).toMatchObject({
      activationType: activation,
      noConsumeTargets: true,
      damageParts: [{ number: dice, denomination: 6, types: ["fire"] }],
      noTemplate: true,
      data: { target: { template: {} } },
    });
    expect(e.activity?.data?.behaviors).toBeUndefined();
    expect(e.additionalActivities.find((a) => a.init?.name === "Place Aura")?.build?.targetOverride?.template?.size).toBe(radius);
    expect(e.effects).toEqual([]);
  });
  it("does not apply owner-turn behavior to a target-turn variant", () => {
    const e = feature(DamageAura, "Fire Aura", "A creature starting its turn nearby takes 7 (2d6) Fire damage.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
  });
  it("separates legacy aura damage from contact damage and its smaller reach", () => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      "At the start of each of the ember's turns, each creature within 20 feet of it takes 9 (2d8) fire damage. A creature touching it within 5 feet of it takes 4 (1d8) fire damage.",
    );
    expect(e.activity).toMatchObject({
      activationType: "turnStart",
      damageParts: [{ number: 2, denomination: 8 }],
      noTemplate: true,
    });
    expect(e.activity?.damageParts).toHaveLength(1);
    expect(e.additionalActivities[0]).toMatchObject({
      init: { id: "ddbAuraContact01", type: "damage" },
      build: {
        damageParts: [{ number: 1, denomination: 8 }],
        rangeOverride: { units: "ft", value: "5" },
        activationOverride: { type: "special" },
        targetOverride: { template: { type: "" } },
      },
      overrides: { noConsumeTargets: true, noeffect: true },
    });
    expect(e.effects).toEqual([]);
  });
  it("adds Burning only when the source explicitly ignites targets", () => {
    const e = feature(
      DamageAura,
      "Fire Aura",
      "At the end of each of the ember's turns, each creature in a 5-foot Emanation takes 3 (1d6) Fire damage. Creatures start burning.",
    );
    expect(e.effects[0]).toMatchObject({ statuses: ["Burning"], activityMatch: "Aura Damage" });
  });
});

describe("observer checks", () => {
  it.each([
    ["Mimicry", "Insight", "ins", 11],
    ["Transparent", "Perception", "prc", 17],
    ["Mimicry", "Survival", "sur", 15],
    ["Mimicry", "Animal Handling", "ani", 12],
  ])("uses the observer's %s check and source DC", (name, skill, associated, dc) => {
    const e = feature(ObserverCheck, name, `An observer makes a DC ${dc} Wisdom (${skill}) check.`);
    expect(e.activity?.data).toMatchObject({
      check: { ability: "wis", associated: [associated], dc: { formula: String(dc) } },
    });
  });
  it("leaves DC-less variants unchanged", () => {
    expect(feature(ObserverCheck, "Mimicry", "It repeats noises.").type).toBeNull();
  });
});

describe("ongoing damage separation", () => {
  const text =
    "Hit: 8 (2d6 + 1) Bludgeoning damage. Until the grapple ends, the target takes 8 (2d6 + 1) Bludgeoning damage at the start of each of its turns.";
  it("does not infer a regurgitation save when its clause is absent", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      `DC 12 Constitution saving throw. ${text} The monster can regurgitate the target.`,
    );
    expect(e.additionalActivities.map((a) => a.init?.name)).toEqual(["Ongoing Damage"]);
  });
  it("keeps identical initial and tick formulas as separate occurrences", async () => {
    const e = feature(OngoingDamage, "Constricting Vine", text);
    e.document.system.activities = {
      attack: { _id: "attack", type: "attack", damage: { includeBase: true, parts: [{ number: 9 }] } },
    };
    e.document.effects = [{ _id: "held", name: "Held Conditions" }];
    await e.cleanup();
    expect(e.activities[0].damage).toMatchObject({ includeBase: false, parts: [{ number: 2, bonus: "1" }] });
    expect(e.activities[0].damage?.parts).toHaveLength(1);
    expect(e.additionalActivities[0].build?.damageParts).toHaveLength(1);
    expect(e.additionalActivities[0].build?.activationOverride?.condition).toContain("its turns");
    expect(e.additionalActivities[0].overrides).toMatchObject({ noConsumeTargets: true, noeffect: true });
    const held = e.effects[0];
    expect(held).toMatchObject({ name: "Held Conditions", activityTypesMatch: ["attack", "save", "utility"] });
    expect(held.activityMatch).toBeUndefined();
  });
  it("preserves an existing @mod part when it matches the source ability", () => {
    const e = feature(OngoingDamage, "Smother", text, {
      actionData: {
        baseAbility: "str",
        damageParts: [
          {
            damageString: "2d6 + @mod",
            damageTypes: ["bludgeoning"],
            damageHasMod: true,
            part: { number: 2, denomination: 6, bonus: "@mod", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonster: { npc: { system: { abilities: { str: { value: 12 } } } } },
    });
    expect(e.split?.initial[0].bonus).toBe("@mod");
  });
  it("keeps @mod on the hit and the printed bonus on the same roll repeated on later turns", () => {
    const e = feature(OngoingDamage, "Smother", text, {
      actionData: {
        baseAbility: "str",
        damageParts: [
          {
            damageString: "2d6 + @mod",
            damageTypes: ["bludgeoning"],
            damageHasMod: true,
            part: { number: 2, denomination: 6, bonus: "@mod", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonsterDamage: {
        recurringParts: [
          {
            damageString: "2d6 + 1",
            damageTypes: ["bludgeoning"],
            damageHasMod: false,
            part: { number: 2, denomination: 6, bonus: "1", types: ["bludgeoning"] },
          },
        ],
      },
      ddbMonster: { npc: { system: { abilities: { str: { value: 12 } } } } },
    });
    expect(e.split?.initial[0].bonus).toBe("@mod");
    expect(e.split?.ongoing[0].bonus).toBe("1");
  });
  it("retains the source monster's regurgitation save without spending another use", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "Dexterity Saving Throw: DC 15. While swallowed, it takes 7 (2d6) Acid damage at the start of each of the test monster's turns. If the monster takes 20 damage, it makes a DC 12 Constitution saving throw at the end of that turn or regurgitates the target.",
    );
    const save = e.additionalActivities.find((a) => a.init?.name === "Regurgitate Save");
    expect(save?.build).toMatchObject({
      saveOverride: { ability: ["con"], dc: { formula: "12" } },
      targetOverride: { affects: { type: "self" } },
      generateConsumption: false,
    });
    expect(e.split?.initial).toEqual([]);
  });
  it("reads the regurgitation from its own sentence, not an earlier Constitution save", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "If the target is grappled, it must succeed on a DC 19 Constitution saving throw or be swallowed. A swallowed creature takes 7 (2d6) acid damage at the start of each of the test worm's turns. If the worm takes 20 damage on a single turn, it must succeed on a DC 14 Constitution saving throw at the end of that turn or regurgitate the creature.",
    );
    const save = e.additionalActivities.find((a) => a.init?.id === "ddbRegurgitate01");
    expect(save?.build).toMatchObject({ saveOverride: { ability: ["con"], dc: { formula: "14" } } });
  });
  it("builds a regurgitation printed as a Constitution check as a check that carries the Prone", () => {
    const e = feature(
      OngoingDamage,
      "Swallow",
      "A swallowed creature is blinded and restrained and takes 7 (2d6) acid damage at the start of each of the test worm's turns. If the worm takes 20 damage on a single turn, it must succeed on a DC 14 Constitution check at the end of that turn or regurgitate all swallowed creatures, which fall prone in a space within 10 feet of it.",
    );
    const check = e.additionalActivities.find((a) => a.init?.id === "ddbRegurgitate01");
    expect(check?.init).toMatchObject({ name: "Regurgitate Check", type: "check" });
    expect(check?.build).toMatchObject({ checkOverride: { ability: "con", dc: { formula: "14" } }, generateConsumption: false });
    expect(e.effects.find((effect) => effect.name === "Prone (regurgitated)")?.activityMatch).toBe("Regurgitate Check");
  });
  it("does not split an unrelated Vortex variant", () => {
    const e = feature(
      OngoingDamage,
      "Vortex",
      "Failure: 7 (2d6) Thunder damage. This vortex ends at the start of the monster's next turn.",
    );
    expect(e.split).toBeNull();
    expect(e.clearAutoEffects).toBe(false);
  });
  it("makes the optional grapple a separate non-damaging choice", () => {
    const e = feature(OngoingDamage, "Smother", text + " It can grapple instead of dealing damage.");
    const grapple = e.additionalActivities.find((a) => a.init?.id === "ddbGrappleAlt001");
    expect(grapple?.init?.name).toBe("Grapple Instead");
    // the held conditions link to the grapple alternative, never the damaging attack
    expect(e.effects[0].activityMatch).toBe("Grapple Instead");
    expect(e.effects[0].activityTypesMatch).toBeUndefined();
  });
});

describe("staged saves", () => {
  it.each([
    ["Sleep Breath", "Incapacitated", "Unconscious", 120],
    ["Petrifying Bite", "Restrained", "Petrified", 86400],
  ])("links %s stages independently", async (name, first, second, seconds) => {
    const duration = seconds === 120 ? "2 minutes" : "24 hours";
    const e = feature(
      StagedSave,
      name,
      `Constitution Saving Throw: DC 13. First Failure: ${first}. Second Failure: ${second} for ${duration}.`,
    );
    e.document.system.activities = {
      attack: { type: "attack" },
      first: { type: "save", consumption: { targets: [{ type: "itemUses", value: "1" }] } },
      second: { type: "save", _id: "ddbSecondSave001" },
    };
    await e.cleanup();
    expect(e.activities.map((a) => a.name)).toEqual([undefined, "First Save", undefined]);
    expect(e.effects[0]).toMatchObject({ activityTypesMatch: ["save"], activityIdsExclude: ["ddbSecondSave001"] });
    expect(e.effects[1].activityMatch).toBe(e.additionalActivities[0].init?.name);
    expect(e.effects[1].options?.durationSeconds).toBe(seconds);
    expect(e.additionalActivities[0].build?.generateConsumption).toBe(false);
    expect(e.activities[1].consumption?.targets).toHaveLength(1);
  });
  it("does not rewrite a single-stage legacy sleep", () => {
    const e = feature(
      StagedSave,
      "Sleep Breath",
      "DC 13 Constitution saving throw. On failure, fall Unconscious for 1 minute.",
    );
    expect(e.effects).toEqual([]);
    expect(e.additionalActivities).toEqual([]);
  });
});

describe("wounds, healing and shared-name buffs", () => {
  it("models infernal HP loss as untyped damage on the target's turn", () => {
    const e = feature(
      InfernalWound,
      "Infernal Tail",
      "An infernal wound loses 9 (2d8) Hit Points at the start of each of its turns. The wound closes after 1 minute. Stanch it with a DC 16 Wisdom (Medicine) check.",
    );
    const [loss, stanch] = e.additionalActivities;
    expect(loss.init?.type).toBe("damage");
    expect(loss.build?.damageParts?.[0]).toMatchObject({ number: 2, denomination: 8, types: [] });
    expect(loss.build?.activationOverride?.type).toBe("special");
    expect(loss.build?.activationOverride?.condition).not.toMatch(/further hit/);
    expect(stanch.build?.checkOverride?.dc?.formula).toBe("16");
    const [tracker] = e.effects;
    expect(tracker.name).toBe("Infernal Wound");
    expect(tracker.activityTypesMatch).toEqual(["save", "attack"]);
    expect(tracker.activityMatch).toBeUndefined();
    expect(tracker.options?.durationSeconds).toBe(60);
  });
  it("reads the legacy infernal wound wording without a timer", () => {
    const e = feature(
      InfernalWound,
      "Glaive",
      "Hit: 8 (1d10 + 3) slashing damage. If the target is a creature other than an undead or a construct, it must succeed on a DC 12 Constitution saving throw or lose 5 (1d10) hit points at the start of each of its turns due to an infernal wound. Each time the devil hits the wounded target with this attack, the damage dealt by the wound increases by 5 (1d10). Any creature can take an action to stanch the wound with a successful DC 12 Wisdom (Medicine) check.",
    );
    const [loss, stanch] = e.additionalActivities;
    expect(loss.init?.type).toBe("damage");
    expect(loss.build?.damageParts?.[0]).toMatchObject({ number: 1, denomination: 10, types: [] });
    expect(loss.build?.activationOverride?.condition).toMatch(/adds another 1d10/);
    expect(stanch.build?.checkOverride?.associated).toEqual(["med"]);
    expect(e.effects[0].options?.durationSeconds).toBeNull();
  });
  it("leaves an ordinary glaive alone", () => {
    const e = feature(InfernalWound, "Glaive", "Hit: 8 (1d10 + 3) slashing damage.");
    expect(e.additionalActivities).toEqual([]);
    expect(e.effects).toEqual([]);
  });
  it("keeps War Cry's temporary HP and source-turn advantage distinct", () => {
    const e = feature(
      WarCry,
      "War Cry",
      "One creature gains 9 (2d6 + 2) Temporary Hit Points and has Advantage on attack rolls until the start of the caller's next turn.",
    );
    expect(e.type).toBe("heal");
    expect(e.healing).toMatchObject({ number: 2, denomination: 6, bonus: "2", types: ["temphp"] });
    expect(e.effects[0].options?.expiry).toBe("sourceStart");
  });
  it("does not give AC to a Counterattack variant that only attacks", () => {
    const e = feature(Counterattack, "Counterattack", "Response: The captain makes a weapon attack.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
  it("declines a melee-only AC bonus rather than raising AC against every attack", () => {
    const e = feature(
      Counterattack,
      "Counterattack",
      "It adds 4 to its AC against melee attack rolls until the start of its next turn.",
    );
    expect(e.effects).toEqual([]);
  });
  it.each([
    ["The test creature adds 3 to its AC against one melee attack that would hit it. To do so, the test creature must see the attacker and be wielding a melee weapon.", "3"],
    ["Trigger: The test creature is hit by a melee attack roll while holding a weapon. Response: The test creature adds 2 to its AC against that attack, possibly causing it to miss.", "2"],
    ["Test Pair add 2 to their AC against one melee attack that would hit them.", "2"],
    ["Response: Test Hero adds 4 to his Armor Class against that attack, possibly causing it to miss.", "4"],
    ["The test lord increases his AC by 6 against one attack that would hit him.", "6"],
  ])("gives Parry its AC on itself until its next turn, ending once attacked: %s", (text, amount) => {
    const e = feature(Parry, "Parry", text);
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({ name: "Parry", targetSelf: true });
    expect(e.effects).toMatchObject([{
      name: "Parry: Benefit",
      activityMatch: "Parry",
      changes: [{ key: "system.attributes.ac.bonus", value: amount }],
      options: { expiry: "sourceStart" },
      daeSpecialDurations: ["isAttacked"],
    }]);
  });
  it("leaves a rolled Parry bonus to the description", () => {
    const e = feature(Parry, "Parry", "He can roll a d6 and add the number rolled to his AC against the triggering attack.");
    expect(e.type).toBeNull();
    expect(e.effects).toEqual([]);
  });
  it("uses a utility roll for damage reduction", () => {
    const e = feature(
      DeflectMissile,
      "Deflect Missile",
      "It reduces the damage it takes from the attack by 8 (1d10 + 3).",
    );
    expect(e.additionalActivities[0]).toMatchObject({
      init: { type: "utility" },
      build: { rollOverride: { formula: "1d10 + 3" } },
    });
  });
  it("conditions the damage reduction on the reaction's trigger, else its text", async () => {
    const text = "Trigger: The test giant is hit by a thrown rock. Response: It reduces the damage it takes from the attack by 8 (1d10 + 3).";
    const reduced = async (parser: Record<string, unknown>) => {
      const e = feature(DeflectMissile, "Deflect Missile", text, parser);
      e.document.system.activities = {
        save: { _id: "save", type: "save", activation: { type: "reaction", value: 1, condition: "" }, consumption: { targets: [], spellSlot: false } },
        ddbDeflectRoll01: { _id: "ddbDeflectRoll01", type: "utility", activation: { type: "special", value: null, condition: "" } },
      };
      await e.cleanup();
      return e.document.system.activities.ddbDeflectRoll01.activation;
    };
    expect(await reduced({ reactionTrigger: "The test giant is hit by a thrown rock." }))
      .toMatchObject({ type: "reaction", condition: "The test giant is hit by a thrown rock." });
    expect((await reduced({})).condition).toBe(text);
  });
  it("keeps charming melody free of damage", () => {
    const e = feature(
      FeyMelody,
      "Fey Melody",
      "Wisdom Saving Throw: DC 14. Charming. Charmed for 1 minute. Frightening. 9 (2d6 + 2) Psychic damage and Frightened for 1 minute.",
    );
    expect(e.activity?.removeDamageParts).toBe(true);
    expect(e.additionalActivities[0].overrides?.damageParts).toMatchObject([{ number: 2, types: ["psychic"] }]);
  });
});

describe("shared grapple name guards", () => {
  it("adds both conditions for a simple restraining hit", () => {
    const e = feature(
      GrappleConditions,
      "Claws",
      "If the target is a Large or smaller creature, it has the Grappled condition, and it has the Restrained condition until the grapple ends.",
    );
    expect(e.effects[0].statuses).toEqual(["Grappled", "Restrained"]);
    expect(e.effects[0].activityTypesMatch).toEqual(["attack"]);
  });
  it("does not attach a grapple to an unrelated claw rider", () => {
    const e = feature(
      GrappleConditions,
      "Claws",
      "If the target is a Large or smaller creature, it has the Prone condition.",
    );
    expect(e.clearAutoEffects).toBe(false);
    expect(e.effects).toEqual([]);
  });
});

it("keeps a lowercase daily limit on the maneuver utility", async () => {
  const e = feature(Maneuver, "Maneuver", "An ally may use a reaction to move without provoking an attack.", {
    fullName: "Maneuver (2/day)",
  });
  e.document.system.activities = { maneuver: { name: "Maneuver", type: "utility" } };
  await e.cleanup();
  expect(e.document.system.uses).toMatchObject({ max: "2", recovery: [{ period: "day" }] });
  expect(e.activities[0].consumption?.targets).toEqual([{ type: "itemUses", target: "", value: "1" }]);
  expect(e.activity?.noTemplate).toBe(true);
});

describe("Consume Life effect links", () => {
  it("links the death rider to the save by type, never the healing roll", () => {
    const e = feature(ConsumeLife, "Consume Life", "DC 12 Constitution saving throw. On a failure, the target dies.");
    expect(e.effects[0]).toMatchObject({ name: "Consumed Life", activityTypesMatch: ["save"] });
    expect(e.effects[0].activityMatch).toBeUndefined();
  });
});

describe("monster StatusRider", () => {
  it("applies a shared-name rider only when the feature carries its wording", () => {
    const gasSpore = feature(StatusRider, "Tendril", "Melee Attack Roll: +0, reach 5 ft. Hit: 3 (1d6) Poison damage, and the target has the Poisoned condition until the end of its next turn.");
    expect(gasSpore.effects).toHaveLength(1);
    expect(gasSpore.effects[0].statuses).toEqual(["Poisoned"]);
    expect(gasSpore.clearAutoEffects).toBe(true);

    // a Roper's Tendril grapples; it keeps whatever the parser built
    const roper = feature(StatusRider, "Tendril", "Melee Weapon Attack: +7 to hit, reach 50 ft., one creature. Hit: The target is grappled (escape DC 15).");
    expect(roper.effects).toEqual([]);
    expect(roper.clearAutoEffects).toBe(false);
  });

  it("matches Charming's charm and incapacitation across sentences, and not an unrelated Charming", () => {
    const satyr = feature(StatusRider, "Charming", "The target has the Charmed condition for 1 minute. While Charmed, the target has the Incapacitated condition.");
    expect(satyr.effects[0].statuses).toEqual(["Charmed", "Incapacitated"]);
    const redirect = feature(StatusRider, "Charming (3/Day)", "When a creature makes an attack against the wizard, the creature must succeed on a DC 14 Wisdom saving throw or target the next closest creature.");
    expect(redirect.effects).toEqual([]);
  });

  it("keeps the 2024 speed penalties off the 2014 stat blocks of the same name", () => {
    const text = "Hit: 14 (2d8 + 5) Piercing damage plus 10 (3d6) Cold damage. Until the end of the devil's next turn, the target can't take Reactions and its Speed decreases by 10 feet.";
    expect(feature(StatusRider, "Ice Spear", text).effects).toHaveLength(1);
    const legacy = makeEnricherData(StatusRider, { name: "Ice Spear", actions: null, is2014: true, ddbParser: { strippedHtml: text } });
    expect(legacy.effects).toEqual([]);
    expect(legacy.clearAutoEffects).toBe(false);
  });

  it("applies a rider only when the text names its statuses", () => {
    expect(feature(StatusRider, "Brutal Gore", "Hit: 9 (1d10 + 4) Piercing damage, and the target has the Prone condition.").effects[0].statuses).toEqual(["Prone"]);
    // the 2014 Repulsion Breath pushes without knocking prone
    expect(feature(StatusRider, "Repulsion Breath", "On a failed save, the creature is pushed 60 feet away from the dragon.").effects).toEqual([]);
  });

  it("names the effect without the feature's recharge suffix", () => {
    expect(feature(StatusRider, "Euphoria Breath (Recharge 5-6)", "Failure: The target has the Incapacitated condition until the end of its next turn.").effects[0].name)
      .toBe("Euphoria Breath: Incapacitated");
  });
});

describe("hit point loss as a plain roll", () => {
  it("rolls an attached bloodsucker's loss at the start of its turns, outside the weapon's damage", () => {
    const e = feature(StirgeBloodDrain, "Blood Drain", "Melee Weapon Attack: +3 to hit, reach 5 ft., one creature. Hit: 4 (1d4 + 2) piercing damage, and the test bat latches on. Once latched, at the start of each of the test bat's turns, the target loses 4 (1d4 + 2) hit points.");
    const [extra] = e.additionalActivities;
    expect(extra.init).toMatchObject({ name: "Blood Loss", type: "utility" });
    expect(extra.build).toMatchObject({
      generateRoll: true,
      generateDamage: false,
      rollOverride: { formula: "1d4 + 2" },
      activationOverride: { type: "turnStart" },
    });
  });

  it("adds nothing when the text names no loss", () => {
    expect(feature(StirgeBloodDrain, "Blood Drain", "Melee Weapon Attack: +3 to hit, reach 5 ft., one creature. Hit: 4 (1d4 + 2) piercing damage.").additionalActivities).toEqual([]);
  });

  it("turns an attached leech's drain into a plain roll", () => {
    const e = feature(BloodLeechBloodDrain, "Blood Drain", "While stuck to a host, the test leech sucks hard: the attached creature loses 7 (2d6) Hit Points.");
    expect(e.type).toBe("utility");
    expect(e.activity?.data).toMatchObject({ roll: { formula: "2d6" } });
  });
});

describe("ongoing damage with bare dice", () => {
  it("splits dice printed with no average off the save as the ongoing roll", async () => {
    const e = feature(OngoingDamage, "Caustic Spores", "A failed DC 11 Dexterity save means 1d4 acid damage at the start of each of the fungus's turns.");
    expect(e.split).toMatchObject({ initial: [], ongoing: [{ number: 1, denomination: 4, types: ["acid"] }] });
    e.document.system.activities = { save: { _id: "save", type: "save", damage: { includeBase: true, parts: [{ number: 1 }] } } };
    await e.cleanup();
    expect(e.activities[0].damage).toMatchObject({ includeBase: false, parts: [] });
    expect(e.additionalActivities[0].build?.activationOverride?.type).toBe("turnStart");
  });

  it("prefers averaged tokens when the text prints them", () => {
    const e = feature(OngoingDamage, "Spores", "Hit: 5 (1d6 + 2) piercing damage, and the target takes 3 (1d6) poison damage at the start of each of its turns. 1d6 fire damage.");
    expect(e.tokens.map((token) => token.type)).toEqual(["piercing", "poison"]);
  });
});
