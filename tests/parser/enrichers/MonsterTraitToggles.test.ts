import { setMockSettings } from "../../_setup/foundryMocks";
import Flammable from "../../../src/parser/enrichers/monster/Generic/Flammable";
import ShellDefense from "../../../src/parser/enrichers/monster/Generic/ShellDefense";
import MartialRole from "../../../src/parser/enrichers/monster/Generic/MartialRole";
import Leadership from "../../../src/parser/enrichers/monster/Generic/Leadership";
import Shield from "../../../src/parser/enrichers/monster/Generic/Shield";
import FearOfFire from "../../../src/parser/enrichers/monster/Generic/FearOfFire";
import ConditionSaveAdvantage from "../../../src/parser/enrichers/monster/Generic/ConditionSaveAdvantage";
import StatusRider from "../../../src/parser/enrichers/monster/Generic/StatusRider";
import Displacement from "../../../src/parser/enrichers/monster/Generic/Displacement";
import IgnoresDifficultTerrain from "../../../src/parser/enrichers/monster/Generic/IgnoresDifficultTerrain";
import TreeStride from "../../../src/parser/enrichers/monster/Generic/TreeStride";
import RockCatching from "../../../src/parser/enrichers/monster/Generic/RockCatching";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeEach(() => setMockSettings({ "enable-ddb-macro-region-behaviors": true, "add-ddb-macro-region-behaviors": true }));

beforeAll(() => installActivityConfigStubs());

function feature(Enricher: new (options: any) => any, name: string, text: string): any {
  const e = makeEnricherData(Enricher, {
    name,
    actions: null,
    ddbParser: { strippedHtml: text, actionData: { damageParts: [] } },
  });
  e.document = { system: { activities: {} }, effects: [] };
  return e;
}

describe("monster Flammable", () => {
  it("adds the ignited dice to the attacks the text names, as a disabled toggle", () => {
    const weapon = feature(Flammable, "Flammable", "Touched by flame, the test candle ignites: its weapon attacks deal an additional 3 (1d6) fire damage, and it loses 3 (1d6) hit points each round until doused.");
    expect(weapon.effects).toHaveLength(1);
    expect(weapon.effects[0]).toMatchObject({ name: "Flammable: Ignited", options: { transfer: true, disabled: true } });
    expect(weapon.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.rolls.damage.mwak.bonus", "1d6[fire]"],
      ["system.rolls.damage.rwak.bonus", "1d6[fire]"],
    ]);
    const melee = feature(Flammable, "Flammable", "When the test furnace ignites, its melee attacks deal an additional 10 (3d6) fire damage until the flame is put out.");
    expect(melee.effects[0].changes.map((c: any) => c.key)).toEqual(["system.rolls.damage.mwak.bonus", "system.rolls.damage.msak.bonus"]);
  });

  it("reads a run-together 'anadditional' and leaves named actions to the GM", () => {
    const e = feature(Flammable, "Flammable", "When the test pitch beast ignites, its melee attacks and Sludge Burst deal anadditional 13 (2d12) fire damage.");
    expect(e.ignitedBonus).toEqual({ formula: "2d12", type: "fire", melee: true, named: ["Sludge Burst"] });
    expect(e.effects[0].options.description).toMatch(/Add the same damage to Sludge Burst by hand/);
    expect(feature(Flammable, "Flammable", "When the test pitch beast ignites, its melee attacks and its bite deal an additional 3 (1d6) fire damage.").ignitedBonus).toBeNull();
    expect(feature(Flammable, "Flammable", "When the test pitch beast ignites, its melee attacks and Jet of Pitch deal an additional 3 (1d6) fire damage.").ignitedBonus?.named).toEqual(["Jet of Pitch"]);
  });

  it("keeps the parser's output for other wordings", () => {
    expect(feature(Flammable, "Flammable", "Whenever the test husk takes fire damage, it takes an extra 5 (1d10) fire damage.").effects).toEqual([]);
  });
});

describe("monster Shell Defense", () => {
  it("applies the AC bonus and the listed restrictions to the creature itself", () => {
    const e = feature(ShellDefense, "Shell Defense", "The test crab pulls itself under its carapace, where it has advantage on Strength and Constitution saving throws and a +4 bonus to AC. Hunkered down, the crab is prone, has disadvantage on Dexterity saving throws, can't take reactions, and its speed is 0. It leaves the carapace as a bonus action.");
    expect(e.type).toBe("utility");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true });
    const [effect] = e.effects;
    expect(effect.statuses).toEqual(["Prone"]);
    expect(effect.changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.ac.bonus", "4"],
      ["system.abilities.str.save.roll.mode", String(CONFIG.Dice.D20Roll.ADV_MODE.ADVANTAGE)],
      ["system.abilities.con.save.roll.mode", String(CONFIG.Dice.D20Roll.ADV_MODE.ADVANTAGE)],
      ["system.abilities.dex.save.roll.mode", String(CONFIG.Dice.D20Roll.ADV_MODE.DISADVANTAGE)],
      ["system.attributes.movement.multiplier", "0"],
    ]);
    expect(effect.midiChanges).toHaveLength(1);
    expect(effect.ac5eChanges).toHaveLength(1);
  });

  it("reads a restrained shell with only an AC bonus", () => {
    const [effect] = feature(ShellDefense, "Shell Defense", "The test snail curls up tight; it is restrained, and it gains a +4 bonus to its AC until it uncurls.").effects;
    expect(effect.statuses).toEqual(["Restrained"]);
    expect(effect.changes.map((c: any) => c.key)).toEqual(["system.attributes.ac.bonus"]);
    expect(effect.midiChanges).toEqual([]);
  });

  it("times a shell trait's bonus action and reads 'has a speed of 0'", () => {
    const e = feature(ShellDefense, "Shell", "Spending a bonus action to retract its legs, the test turtle gains a +2 bonus to AC, and it has a speed of 0 until it comes out.");
    expect(e.activity).toEqual({ targetSelf: true, noTemplate: true, activationType: "bonus" });
    expect(e.effects[0].changes.map((c: any) => [c.key, c.value])).toEqual([
      ["system.attributes.ac.bonus", "2"],
      ["system.attributes.movement.multiplier", "0"],
    ]);
  });
});

describe("monster Martial Role", () => {
  it("makes the Attacker bonus a disabled toggle", () => {
    const [effect] = feature(MartialRole, "Martial Role", "Pick a drill for the test recruit. Attacker. The recruit gains a +2 bonus to attack rolls. Defender. The recruit can shield an ally with its reaction.").effects;
    expect(effect).toMatchObject({ name: "Martial Role: Attacker", options: { transfer: true, disabled: true } });
    expect(effect.changes).toEqual([expect.objectContaining({ key: "attack", value: "2", type: "dnd5e.bonus" })]);
  });
});

describe("monster Leadership", () => {
  it("places a following ally emanation that adds the die to attack rolls and saves", () => {
    const e = feature(Leadership, "Leadership", "For 1 minute, whenever a nonhostile creature within 30 feet of the test drummer rolls to attack or save, the drummer beats a cadence and the creature can add a d4 to its roll.");
    expect(e.type).toBe("utility");
    expect(e.activity).toMatchObject({
      targetType: "ally",
      data: {
        duration: { value: "1", units: "minute" },
        target: { template: { type: "radius", size: "30" } },
      },
    });
    expect(e.activity.data.behaviors).toHaveLength(1);
    // one effect under the behavior's name: an AC5e opt-in, or a flat bonus without AC5e
    expect(e.effects).toHaveLength(2);
    const [optIn, flat] = e.effects;
    expect(optIn).toMatchObject({ name: "Leadership", standalone: true, ac5eOnly: true });
    expect(optIn.ac5eChanges.map((c: any) => c.key)).toEqual(["flags.automated-conditions-5e.attack.bonus", "flags.automated-conditions-5e.save.bonus"]);
    expect(optIn.ac5eChanges[0].value).toMatch(/^bonus=1d4; optin; name=Leadership; /);
    expect(optIn.options.description).toMatch(/Neutral creatures/);
    expect(flat).toMatchObject({ name: "Leadership", standalone: true, ac5eNever: true });
    expect(flat.changes.map((c: any) => [c.key, c.value])).toEqual([["attack", "1d4"], ["save", "1d4"]]);
  });

  it("gives a single inspired creature the die for one roll", () => {
    const e = feature(Leadership, "Leadership", "The test herald points at an ally within 30 feet of her. Before the herald's next turn begins, that ally can add a d10 to one attack roll or saving throw it makes.");
    expect(e.activity).toEqual({ targetType: "ally", data: { range: { override: true, value: "30", units: "ft" } } });
    expect(e.effects.map((effect: any) => effect.name)).toEqual(["Leadership: Inspired", "Leadership: Inspired"]);
    expect(e.effects[0]).toMatchObject({ ac5eOnly: true, options: { expiry: "sourceStart" } });
    expect(e.effects[0].daeSpecialDurations).toBeUndefined();
    // one roll: AC5e deletes the effect once the die is used
    expect(e.effects[0].ac5eChanges[1].value).toMatch(/^bonus=1d10; optin; once; name=Leadership; /);
    expect(e.effects[1].changes.map((c: any) => c.value)).toEqual(["1d10", "1d10"]);
  });

  it("reads a die run into its article", () => {
    expect(feature(Leadership, "Leadership", "For 1 minute, the test boss can utter a command whenever a nonhostile creature that it can see within 30 feet of it makes an attack roll or a saving throw. The creature can add ad4 to its roll.").die).toBe("d4");
  });
});

describe("monster Shield", () => {
  it("gives the bonus to the creature itself until the start of its next turn", () => {
    const e = feature(Shield, "Shield (3/Day)", "When the test scholar is hit by an attack, it calls forth an invisible barrier. Until the start of its next turn, the scholar has a +5 bonus to AC, including against the triggering attack.");
    expect(e.activity).toMatchObject({ name: "Shield", targetSelf: true });
    expect(e.effects[0]).toMatchObject({ name: "Shield: Benefit", options: { expiry: "sourceStart" } });
    expect(e.effects[0].changes[0]).toMatchObject({ key: "system.attributes.ac.bonus", value: "5" });
  });

  it("targets an amulet's wearer", () => {
    const e = feature(Shield, "Shield", "If the wearer of the test statue's locket is attacked while the statue stands beside them, the statue grants a +2 bonus to the wearer's AC.");
    expect(e.activity.targetSelf).toBeUndefined();
    expect(e.effects[0].changes[0]).toMatchObject({ value: "2" });
    expect(e.effects[0]).toMatchObject({ daeSpecialDurations: ["isAttacked"] });
    expect(e.effects[0].options.description).toMatch(/remove the effect once that attack resolves/);
  });

  it("keeps a cast or a shield weapon as the parser built it", () => {
    expect(feature(Shield, "Shield (2/Day)", "The test mage casts Shield in response to that spell's trigger, using the same spellcasting ability as Spellcasting.").type).toBeNull();
    expect(feature(Shield, "Shield", "Melee Weapon Attack: +6 to hit, reach 5 ft., one creature. Hit: 6 (1d6 + 3) bludgeoning damage.").effects).toEqual([]);
  });
});

describe("monster Fear of Fire aliases", () => {
  it("names the activity and effect after the feature", () => {
    const e = feature(FearOfFire, "Aversion to Fire", "If the test ooze takes fire damage, it has disadvantage on attack rolls and ability checks until the end of its next turn.");
    expect(e.activity.name).toBe("Aversion to Fire");
    expect(e.effects[0]).toMatchObject({ name: "Aversion to Fire: Benefit", activityMatch: "Aversion to Fire" });
  });
});

describe("monster ConditionSaveAdvantage", () => {
  it("reads the statuses from the text and leaves other wordings alone", () => {
    const gug = feature(ConditionSaveAdvantage, "Alien Mind", "The test giant has Advantage on saving throws to avoid or end the Charmed or Frightened conditions.");
    expect(gug.effects[0].ac5eChanges[0].value).toBe("riderStatuses.charmed || riderStatuses.frightened");
    const reader = feature(ConditionSaveAdvantage, "Alien Mind", "If a creature tries to read the test horror's thoughts, that creature must succeed on a DC 15 Intelligence saving throw or be stunned for 1 minute.");
    expect(reader.effects).toEqual([]);
    const chief = feature(ConditionSaveAdvantage, "Heart of Hruggek", "The test chief has advantage on saving throws against being stunned, paralyzed, or put to sleep.");
    expect(chief.effects[0].ac5eChanges[0].value).toBe("riderStatuses.stunned || riderStatuses.paralyzed");
    const cultist = feature(ConditionSaveAdvantage, "Doomvault Devotion", "Inside the test crypt, the cultist has advantage on saving throws against being charmed or frightened.");
    expect(cultist.effects[0].ac5eChanges[0].value).toBe("riderStatuses.charmed || riderStatuses.frightened");
    const guard = feature(ConditionSaveAdvantage, "Mental Resistance", "The test guard has advantage on saving throws against being charmed, and spells can't paralyze it.");
    expect(guard.effects[0].ac5eChanges[0].value).toBe("riderStatuses.charmed");
  });
});

describe("monster StatusRider burning breaths and sprays", () => {
  it("adds Burning only where the text burns the target", () => {
    const spray = feature(StatusRider, "Acid Spray", "Dexterity Saving Throw: DC 12, each creature in a 10-foot Cone. Failure: 7 (2d6) Acid damage, and the target is Burning (1d6 Acid).");
    // the parenthetical damage replaces the condition's Fire, so the status is left off
    expect(spray.effects).toHaveLength(1);
    expect(spray.effects[0].statuses).toBeUndefined();
    expect(spray.effects[0].options.description).toMatch(/in place of 1d4 Fire/);
    const glob = feature(StatusRider, "Acid Spray", "Dexterity Saving Throw: DC 12, each creature in a 10-foot Cone. Failure: 7 (2d6) Acid damage, and the target has the Burning condition (1d6 Acid).");
    expect(glob.effects).toHaveLength(1);
    expect(glob.effects[0].statuses).toBeUndefined();
    const plus = feature(StatusRider, "Acid Spray", "Failure: 7 (2d6) Acid damage, and the target has the Burning condition (1d6 + 2 Acid).");
    expect(plus.effects.map((effect: any) => effect.statuses)).toEqual([undefined]);
    // a rules reference in parentheses is the ordinary condition
    const ref = feature(StatusRider, "Burn", "Hit: 6 (1d6 + 3) Fire damage, and the target has the Burning condition (see the rules glossary).");
    expect(ref.effects[0].statuses).toEqual(["Burning"]);
    const scald = feature(StatusRider, "Burn", "Melee Attack Roll: +5, reach 5 ft. Hit: 6 (1d6 + 3) Fire damage, and the target has the Burning condition.");
    expect(scald.effects[0].statuses).toEqual(["Burning"]);
    const breath = feature(StatusRider, "Steam Breath", "Dexterity Saving Throw: DC 15, each creature in a 30-foot Cone. Failure: 22 (4d10) Fire damage, and the target starts burning. Success: Half damage only.");
    expect(breath.effects[0].statuses).toEqual(["Burning"]);
    expect(feature(StatusRider, "Steam Breath", "Each creature in that area must make a DC 10 Dexterity saving throw, taking 4 (1d8) fire damage on a failed save.").effects).toEqual([]);
  });
});

describe("monster Displacement", () => {
  it("gives a passive trait a transfer grant, gated on the conditions that suppress it", () => {
    const e = feature(Displacement, "Displacement", "Attack rolls against the test cat have Disadvantage. This trait is suppressed while the cat has the Incapacitated or Restrained conditions.");
    expect(e.type).toBeNull();
    expect(e.activity).toBeNull();
    const [effect] = e.effects;
    expect(effect).toMatchObject({ name: "Displacement", options: { transfer: true } });
    expect(effect.activityMatch).toBeUndefined();
    expect(effect.midiChanges[0].key).toBe("flags.midi-qol.grants.disadvantage.attack.all");
    expect(effect.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.grants.attack.disadvantage",
      value: "!opponentActor.statuses.incapacitated && !opponentActor.statuses.restrained; name=Displacement",
    });
    expect(effect.options.description).not.toMatch(/by hand/);
  });

  it("skips attackers with truesight and notes a hit disrupting it", () => {
    const [effect] = feature(Displacement, "Displacement", "The test cat projects an illusion, causing attack rolls against it to have disadvantage. Creatures with truesight ignore this trait. If it is hit by an attack, this trait is disrupted until the end of its next turn.").effects;
    expect(effect.ac5eChanges[0].value).toBe("!opponentActor.statuses.incapacitated && !(rollingActor.attributes.senses.ranges.truesight > 0 && rollingActor.attributes.senses.ranges.truesight >= (distance || 0)); name=Displacement");
    expect(effect.options.description).toMatch(/Disable this effect by hand/);
  });

  it.each([
    "The test blob's form ripples, so attack rolls against it have Disadvantage. This trait is suppressed while the blob has a speed of 0.",
    "The test blob's form ripples, so attack rolls against it have Disadvantage. The trait ceases to function while the blob is unable to move.",
  ])("gates a trait the text suppresses at Speed 0 on the holder being able to move: %s", (text) => {
    const [effect] = feature(Displacement, "Displacement", text).effects;
    expect(effect.ac5eChanges[0].value).toBe("!opponentActor.statuses.incapacitated && opponentActor.canMove; name=Displacement");
  });

  it("suppresses on a named condition from the dictionary, not exhaustion", () => {
    const [effect] = feature(Displacement, "Displacement", "Attack rolls against the test cat have Disadvantage. This trait is suppressed while the cat is Grappled or has a level of Exhaustion.").effects;
    expect(effect.ac5eChanges[0].value).toBe("!opponentActor.statuses.incapacitated && !opponentActor.statuses.grappled; name=Displacement");
  });

  it("applies a bonus action version to the creature itself for its duration", () => {
    const e = feature(Displacement, "Displacement (Recharge 5-6)", "The test mage projects an illusion, causing any creature to have disadvantage on attack rolls against the mage. The effect lasts for 1 minute, and it ends early if the mage takes damage.");
    expect(e.type).toBe("utility");
    expect(e.activity).toEqual({ name: "Displacement", targetSelf: true, noTemplate: true });
    const [effect] = e.effects;
    expect(effect).toMatchObject({ activityMatch: "Displacement", options: { transfer: false, durationSeconds: 60 } });
    expect(effect.options.description).toMatch(/Remove this effect by hand if it ends early/);
  });

  it("notes the end of a use whose effect ends if the creature takes damage", () => {
    const [effect] = feature(Displacement, "Displacement (Recharge 5-6)", "As a bonus action, the test mage blurs its outline, causing any creature to have disadvantage on attack rolls against it. The effect ends if the test mage takes damage or its speed becomes 0.").effects;
    expect(effect.options.description).toMatch(/Remove this effect by hand if it ends early/);
    expect(effect.ac5eChanges[0].value).toBe("!opponentActor.statuses.incapacitated && opponentActor.canMove; name=Displacement");
  });

  it("ignores other text", () => {
    expect(feature(Displacement, "Displacement", "The test cat swaps places with an ally.").effects).toEqual([]);
  });
});

describe("monster IgnoresDifficultTerrain", () => {
  it.each([
    ["The test squid ignores difficult terrain, and magical effects can't reduce its speed.", "all"],
    ["The test goat ignores nonmagical difficult terrain.", "nonmagical"],
    ["Testra's movement is unaffected by Difficult Terrain.", "all"],
    ["The test raptor ignores non-magical difficult terrain.", "nonmagical"],
    ["The test gardener is unaffected by difficult terrain.", "all"],
    ["The test boulder doesn't need to expend extra movement to move through Difficult Terrain.", "all"],
    ["The test boulder doesn’t need to expend extra movement to move through Difficult Terrain.", "all"],
  ])("adds the terrain to the ignored set: %s", (text, value) => {
    const [effect] = feature(IgnoresDifficultTerrain, "Unhindered", text).effects;
    expect(effect).toMatchObject({ name: "Unhindered", options: { transfer: true } });
    expect(effect.changes.map((c: any) => [c.key, c.value])).toEqual([["system.attributes.movement.ignoredDifficultTerrain", value]]);
  });

  it.each([
    "While in contact with water, the test nymph ignores difficult terrain.",
    "The test camel ignores difficult terrain created by dirt or sand.",
    "The test eel ignores difficult terrain, but only in water.",
    "The test lizard has advantage on saving throws against being knocked prone.",
  ])("keeps a conditional or narrower wording as text: %s", (text) => {
    expect(feature(IgnoresDifficultTerrain, "Sure Footing", text).effects).toEqual([]);
  });
});

describe("monster TreeStride", () => {
  it("makes the teleport target the creature with no area", () => {
    const e = feature(TreeStride, "Tree Stride", "If within 5 feet of a Large tree, the test sprite teleports to a space within 5 feet of a second Large tree that is within 30 feet of the first tree.");
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
  });

  it("leaves a movement wording with no activity alone", () => {
    expect(feature(TreeStride, "Tree Stride", "Once on its turn, the test sprite can use 10 feet of its movement to step into one tree.").activity).toBeNull();
  });
});

describe("monster RockCatching", () => {
  it("targets the creature making its own save", () => {
    const e = feature(RockCatching, "Rock Catching", "If a rock is hurled at the test giant, it can, with a successful DC 10 Dexterity saving throw, catch it.");
    e.ddbParser.isSave = true;
    expect(e.activity).toMatchObject({ targetSelf: true, noTemplate: true });
  });

  it("leaves a wording with no save alone", () => {
    const e = feature(RockCatching, "Rock Catching", "The test giant reduces the damage by 1d10.");
    e.ddbParser.isSave = false;
    expect(e.activity).toBeNull();
  });
});
