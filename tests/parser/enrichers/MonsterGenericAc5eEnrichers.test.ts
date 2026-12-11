/**
 * Behavioural tests for the generic monster trait AC5e enrichers.
 *
 * The audit harness cannot validate AC5e value strings (they are an opaque DSL
 * to it), so these pin the exact key/value/type emitted per trait. A typo in a
 * sandbox identifier (riderStatuses, opponentActor, skill.prc) fails silently
 * in Foundry, which is exactly why the strings are asserted verbatim here.
 */
import MagicResistance from "../../../src/parser/enrichers/monster/Generic/MagicResistance";
import KeenSenses from "../../../src/parser/enrichers/monster/Generic/KeenSenses";
import SunlightSensitivity from "../../../src/parser/enrichers/monster/Generic/SunlightSensitivity";
import FeyAncestry from "../../../src/parser/enrichers/monster/Generic/FeyAncestry";
import DwarvenResilience from "../../../src/parser/enrichers/monster/Generic/DwarvenResilience";
import Brave from "../../../src/parser/enrichers/monster/Generic/Brave";
import DarkDevotion from "../../../src/parser/enrichers/monster/Generic/DarkDevotion";
import MentalFortitude from "../../../src/parser/enrichers/monster/Generic/MentalFortitude";
import TwoHeads from "../../../src/parser/enrichers/monster/Generic/TwoHeads";
import Camouflage from "../../../src/parser/enrichers/monster/Generic/Camouflage";
import ImprovedCritical from "../../../src/parser/enrichers/monster/Generic/ImprovedCritical";
import BloodFrenzy from "../../../src/parser/enrichers/monster/Generic/BloodFrenzy";
import Grappler from "../../../src/parser/enrichers/monster/Generic/Grappler";
import Evasion from "../../../src/parser/enrichers/monster/Generic/Evasion";
import SureFooted from "../../../src/parser/enrichers/monster/Generic/SureFooted";
import DuergarResilience from "../../../src/parser/enrichers/monster/Generic/DuergarResilience";
import TurnResistance from "../../../src/parser/enrichers/monster/Generic/TurnResistance";
import Ambusher from "../../../src/parser/enrichers/monster/Generic/Ambusher";
import GnomeCunning from "../../../src/parser/enrichers/monster/Generic/GnomeCunning";
import Resilience from "../../../src/parser/enrichers/monster/Generic/Resilience";
import Lance from "../../../src/parser/enrichers/monster/Generic/Lance";
import SurpriseAttack from "../../../src/parser/enrichers/monster/Generic/SurpriseAttack";
import { makeEnricherData } from "../../_fixtures/ddb/factories";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  // the native skill roll modes (Keen Senses, Two Heads, Camouflage) read CONFIG.Dice.D20Roll.ADV_MODE
  installActivityConfigStubs();
});

type TEnricher = new (options: any) => any;

function effectsFor(Enricher: TEnricher, name: string, strippedHtml?: string): any[] {
  const ddbParser = strippedHtml === undefined ? {} : { strippedHtml };
  return makeEnricherData(Enricher, { name, actions: null, ddbParser }).effects;
}

function ac5eChangesFor(Enricher: TEnricher, name: string, strippedHtml?: string): any[] {
  return effectsFor(Enricher, name, strippedHtml).flatMap((hint: any) => hint.ac5eChanges ?? []);
}

const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];

describe("Monster generic AC5e trait enrichers", () => {
  it("Magic Resistance pairs a midi twin with an ac5e save advantage", () => {
    const effects = effectsFor(MagicResistance, "Magic Resistance");
    expect(effects).toHaveLength(2);
    const [midi, ac5e] = effects;
    expect(midi.midiOnly).toBe(true);
    expect(midi.midiChanges[0].key).toBe("flags.midi-qol.magicResistance.all");
    expect(ac5e.ac5eOnly).toBe(true);
    expect(ac5e.midiNever).toBe(true);
    expect(ac5e.options.transfer).toBe(true);
    expect(ac5e.ac5eChanges[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value: "isSpell || isMagical",
      type: "ac5e",
    });
  });

  it("Keen senses variants grant native Perception advantage, unrelated Keen traits do not", () => {
    for (const name of ["Keen Smell", "Keen Hearing and Smell", "Keen Sight", "Keen Senses"]) {
      const [effect] = effectsFor(KeenSenses, name);
      // a plain skill roll mode needs no module
      expect(effect.ac5eOnly).toBeUndefined();
      expect(effect.ac5eChanges).toBeUndefined();
      expect(effect.options.transfer).toBe(true);
      expect(effect.changes).toEqual([
        { key: "system.skills.prc.roll.mode", value: "1", type: "add", priority: 20 },
      ]);
    }
    expect(effectsFor(KeenSenses, "Keen Mind")).toHaveLength(0);
  });

  it.each([
    [
      "Sunlight Sensitivity",
      "While in sunlight, the gloomkin has disadvantage on attack rolls, as well as on Wisdom (Perception) checks that rely on sight.",
      ["system.rolls.attack.mode", "system.skills.prc.roll.mode"],
    ],
    [
      "Sunlight Sensitivity",
      "While in sunlight, the gloomkin has Disadvantage on ability checks and attack rolls.",
      ["system.rolls.attack.mode", ...ABILITIES.map((a) => `system.abilities.${a}.check.roll.mode`)],
    ],
    [
      "Light Sensitivity",
      "While in Bright Light, the gloomkin has Disadvantage on attack rolls.",
      ["system.rolls.attack.mode"],
    ],
    [
      "Sunlight Weakness",
      "While in sunlight, the gloomkin has disadvantage on attack rolls, ability checks, and saving throws.",
      [
        "system.rolls.attack.mode",
        ...ABILITIES.map((a) => `system.abilities.${a}.check.roll.mode`),
        ...ABILITIES.map((a) => `system.abilities.${a}.save.roll.mode`),
        "system.attributes.death.roll.mode",
      ],
    ],
    [
      "Sun Sickness",
      "While in sunlight, the gloomkin has Disadvantage on d20 test;D20 Tests. It wilts if it stays there too long.",
      [
        "system.rolls.attack.mode",
        ...ABILITIES.map((a) => `system.abilities.${a}.check.roll.mode`),
        ...ABILITIES.map((a) => `system.abilities.${a}.save.roll.mode`),
        "system.attributes.death.roll.mode",
      ],
    ],
  ] as [string, string, string[]][])("%s reads its Disadvantage scope from the text: %s", (name, text, keys) => {
    const effects = effectsFor(SunlightSensitivity, name, text);
    expect(effects).toHaveLength(1);
    expect(effects[0].options.disabled).toBe(true);
    expect(effects[0].ac5eOnly).toBeUndefined();
    expect(effects[0].changes.map((c: any) => c.key)).toEqual(keys);
    expect(effects[0].changes.every((c: any) => c.value === "-1")).toBe(true);
  });

  it("Sunlight Sensitivity names the light the text names and skips text with no Disadvantage", () => {
    const bright = effectsFor(SunlightSensitivity, "Light Sensitivity", "While in Bright Light, the gloomkin has Disadvantage on attack rolls and checks.");
    expect(bright[0].options.description).toContain("bright light");
    expect(bright[0].changes).toHaveLength(7);
    expect(effectsFor(SunlightSensitivity, "Sunlight Hypersensitivity", "The gloomkin takes 10 radiant damage when it starts its turn in sunlight.")).toEqual([]);
  });

  it.each([
    [
      "If the lurker is subjected to an effect that allows it to make a Dexterity saving throw to take only half damage, it instead takes no damage if it succeeds on the saving throw, and only half damage if it fails, provided it doesn't have the Incapacitated condition.",
      "flags.midi-qol.superSaver.dex",
      true,
    ],
    [
      "If the lurker is subjected to an effect that allows it to make a saving throw to take only half damage, it instead takes no damage if it succeeds on the saving throw, and only half damage if it fails.",
      "flags.midi-qol.superSaver.all",
      false,
    ],
  ])("Evasion clears the text-read Incapacitated status and keeps the midi super saver: %s", (text, key, incapacitated) => {
    const enricher = makeEnricherData(Evasion, { name: "Evasion", actions: null, ddbParser: { strippedHtml: text } });
    expect(enricher.clearAutoEffects).toBe(true);
    const [effect] = enricher.effects;
    expect(effect.midiOnly).toBe(true);
    expect(effect.options?.transfer).toBe(true);
    expect(effect.midiChanges?.[0].key).toBe(key);
    expect(effect.midiChanges?.[0].value).toBe(`workflow?.saveActivity?.damage?.onSave === "half"${incapacitated ? " && !target.statuses?.incapacitated" : ""}`);
    expect(effect.options?.description?.includes("Incapacitated")).toBe(incapacitated);
  });

  it.each([
    [
      "The lurker has advantage on Strength and Dexterity saving throws made against effects that would knock it prone.",
      ["(riderStatuses.prone) && (ability.str || ability.dex)"],
    ],
    [
      "The lurker has advantage on ability checks and saving throws made against effects that would knock it prone.",
      [
        "riderStatuses.prone",
        "optin; true; name=Sure-Footed; description=Check against being knocked prone",
      ],
    ],
    [
      "The lurker has advantage on saving throws against being moved against its will or knocked prone.",
      [
        "riderStatuses.prone",
        "optin; true; name=Sure-Footed; description=Save against being moved against its will",
      ],
    ],
  ])("Sure-Footed reads its Prone advantage scope from the text: %s", (text, values) => {
    const changes = ac5eChangesFor(SureFooted, "Sure-Footed", text);
    expect(changes.map((change: any) => change.value)).toEqual(values);
    expect(changes[0].key).toBe("flags.automated-conditions-5e.save.advantage");
  });

  it.each([
    [
      "The stonefolk has advantage on saving throws against poison, spells, and illusions, as well as to resist being charmed or paralyzed.",
      "riderStatuses.charmed || riderStatuses.paralyzed || riderStatuses.poisoned || damageTypes.poison || isSpell",
    ],
    [
      "The stonefolk has Advantage on saving throws against spells and saving throws to avoid or end the Charmed, Paralyzed, or Poisoned condition.",
      "riderStatuses.charmed || riderStatuses.paralyzed || riderStatuses.poisoned || isSpell",
    ],
    ["The stonefolk has advantage on saving throws against poison.", "riderStatuses.poisoned || damageTypes.poison"],
  ])("Duergar Resilience reads its list from the text: %s", (text, value) => {
    const changes = ac5eChangesFor(DuergarResilience, "Duergar Resilience", text);
    expect(changes).toHaveLength(1);
    expect(changes[0].value).toBe(value);
  });

  it("Turn Resistance matches turning items and activities by name", () => {
    const [change] = ac5eChangesFor(TurnResistance, "Turn Resistance");
    expect(change.key).toBe("flags.automated-conditions-5e.save.advantage");
    // AC5e evaluates a condition as JavaScript against its sandbox
    const evaluate = new Function("sandbox", `with (sandbox) { return (${change.value}); }`);
    const result = (item: string, activity: string) => evaluate({ item: { name: item }, activity: { name: activity } });
    expect(result("Channel Divinity", "Turn Undead")).toBe(true);
    expect(result("Channel Divinity: Turn the Unholy", "")).toBe(true);
    expect(result("Sacred Flame", "Cast")).toBe(false);
  });

  it.each([
    [
      "In the first round of a combat, the lurker has advantage on attack rolls against any creature that hasn't taken a turn yet.",
      "combat.round === 1 && combat.turn < opponentActor.combatTurn",
    ],
    [
      "During the first round of combat, the lurker has advantage on attack rolls against any creature that hasn’t had a turn yet.",
      "combat.round === 1 && combat.turn < opponentActor.combatTurn",
    ],
    [
      "In the first round of a combat, the lurker has Advantage on attack rolls against any creature it has surprised.",
      "optin; combat.round === 1 && combat.turn < opponentActor.combatTurn; name=Ambusher; description=Attack against a creature surprised at the start of this combat",
    ],
    [
      "In the first round of a combat, the lurker has Advantage on attack rolls against any creature that began the combat surprised.",
      "optin; combat.round === 1; name=Ambusher; description=Attack against a creature that began this combat surprised",
    ],
  ])("Ambusher gates attack advantage on the first round: %s", (text, value) => {
    const changes = ac5eChangesFor(Ambusher, "Ambusher", text);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ key: "flags.automated-conditions-5e.attack.advantage", value });
  });

  it("Ambusher adds a critical hit opt-in and skips text with no Advantage", () => {
    const changes = ac5eChangesFor(
      Ambusher,
      "Ambusher",
      "In the first round of a combat, the lurker has Advantage on attack rolls against any creature that began the encounter surprised. Any hit the lurker scores against such a creature is a Critical Hit.",
    );
    expect(changes.map((change: any) => [change.key, change.value])).toEqual([
      ["flags.automated-conditions-5e.attack.advantage", "optin; combat.round === 1; name=Ambusher; description=Attack against a creature that began this combat surprised"],
      ["flags.automated-conditions-5e.damage.critical", "optin; combat.round === 1; name=Ambusher; description=Hit against a creature that began this combat surprised"],
    ]);
    expect(effectsFor(Ambusher, "Ambusher", "The lurker hides in the reeds before an ambush.")).toEqual([]);
  });

  it("Ambusher reads Assassinate's surprised critical hit as an opt-in on targets yet to act", () => {
    const yetToAct = "combat.round === 1 && combat.turn < opponentActor.combatTurn";
    const changes = ac5eChangesFor(
      Ambusher,
      "Assassinate",
      "During its first turn, the lurker has advantage on attack rolls against any creature that hasn't taken a turn. Any hit the lurker scores against a surprised creature is a critical hit.",
    );
    expect(changes.map((change: any) => [change.key, change.value])).toEqual([
      ["flags.automated-conditions-5e.attack.advantage", `${yetToAct} && isTurn`],
      ["flags.automated-conditions-5e.damage.critical", `optin; ${yetToAct}; name=Assassinate; description=Hit against a creature surprised at the start of this combat`],
    ]);
    const firstHit = effectsFor(
      Ambusher,
      "Assassinate",
      "During his first turn, the lurker has advantage on attack rolls against any creature who hasn't taken a turn. The first hit the lurker scores against a surprised creature is a critical hit.",
    )[0];
    expect(firstHit.options.description).toContain("The first hit against a surprised creature is a Critical Hit");
    expect(firstHit.ac5eChanges[1].value).toContain("description=First hit against");
    const anyTurn = ac5eChangesFor(Ambusher, "Ambusher", "In the first round of a combat, the lurker has advantage on attack rolls against any creature that hasn't taken a turn yet.");
    expect(anyTurn[0].value).toBe(yetToAct);
  });

  it("Ambusher with Initiative wording uses the native initiative mode", () => {
    const [effect] = effectsFor(Ambusher, "Ambusher", "The lurker has advantage on initiative rolls.");
    expect(effect.ac5eOnly).toBeUndefined();
    expect(effect.changes.map((c: any) => [c.key, c.value])).toEqual([["system.attributes.init.roll.mode", "1"]]);
  });

  it("Ambusher with Initiative wording adds Surprised immunity when it can't be surprised", () => {
    for (const text of ["The sentry can't be surprised, and it has advantage on initiative rolls.", "The sentry can't be surprise;surprised, and it has advantage on initiative rolls."]) {
      const [effect] = effectsFor(Ambusher, "Alert", text);
      expect(effect.changes.map((c: any) => [c.key, c.value])).toEqual([["system.attributes.init.roll.mode", "1"], ["system.traits.ci.value", "surprised"]]);
    }
  });

  it("Ambusher suppresses attack Disadvantage when the trait says it can't have it", () => {
    const [effect] = effectsFor(Ambusher, "Instinctive Reflexes", "The adept has advantage on initiative rolls, and it can't have disadvantage on attack rolls.");
    expect(effect.changes.map((c: any) => [c.key, c.type, c.value])).toEqual([["system.attributes.init.roll.mode", "add", "1"], ["system.rolls.attack.mode", "upgrade", "0"]]);
  });

  it("Ambusher gives only Surprised immunity to a trait that can't be surprised", () => {
    const [effect] = effectsFor(Ambusher, "Eternal Vigil", "The sentry can't be surprised. It also knows when a creature passes its gate.");
    expect(effect.changes.map((c: any) => [c.key, c.value])).toEqual([["system.traits.ci.value", "surprised"]]);
    expect(effectsFor(Ambusher, "Ambusher", "The lurker can't be surprised, and it has advantage on attack rolls against any creature that hasn't taken a turn.")[0].ac5eOnly).toBe(true);
  });

  it.each([
    [FeyAncestry, "Fey Ancestry", "riderStatuses.charmed"],
    [Brave, "Brave", "riderStatuses.frightened"],
    [DarkDevotion, "Dark Devotion", "riderStatuses.charmed || riderStatuses.frightened"],
    [MentalFortitude, "Mental Fortitude", "riderStatuses.charmed || riderStatuses.frightened"],
    [DwarvenResilience, "Dwarven Resilience", "riderStatuses.poisoned || damageTypes.poison"],
  ] as [TEnricher, string, string][])("%o %s grants conditional save advantage", (Enricher, name, value) => {
    const changes = ac5eChangesFor(Enricher, name);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({
      key: "flags.automated-conditions-5e.save.advantage",
      value,
      type: "ac5e",
    });
  });

  it("Two Heads keeps the condition saves on AC5e and adds a native Perception effect", () => {
    const effects = effectsFor(TwoHeads, "Two Heads");
    expect(effects).toHaveLength(2);
    const [saves, perception] = effects;
    expect(saves.ac5eOnly).toBe(true);
    expect(saves.ac5eChanges).toHaveLength(1);
    expect(saves.ac5eChanges[0].key).toBe("flags.automated-conditions-5e.save.advantage");
    expect(saves.ac5eChanges[0].value).toBe(
      "riderStatuses.blinded || riderStatuses.charmed || riderStatuses.deafened"
      + " || riderStatuses.frightened || riderStatuses.stunned || riderStatuses.unconscious",
    );
    // the Perception half is a plain skill roll mode, so it must not be gated on the module
    expect(perception.name).toBe("Two Heads: Perception");
    expect(perception.ac5eOnly).toBeUndefined();
    expect(perception.options.transfer).toBe(true);
    expect(perception.changes).toEqual([
      { key: "system.skills.prc.roll.mode", value: "1", type: "add", priority: 20 },
    ]);
  });

  it("Camouflage grants a disabled native Stealth advantage toggle", () => {
    const effects = effectsFor(Camouflage, "Stone Camouflage");
    expect(effects).toHaveLength(1);
    // the terrain restriction is manual: the effect ships disabled, but needs no module
    expect(effects[0].options).toMatchObject({ transfer: true, disabled: true });
    expect(effects[0].ac5eOnly).toBeUndefined();
    expect(effects[0].ac5eChanges).toBeUndefined();
    expect(effects[0].changes).toEqual([
      { key: "system.skills.ste.roll.mode", value: "1", type: "add", priority: 20 },
    ]);
    expect(effectsFor(Camouflage, "Camouflaged Webs")).toHaveLength(0);
  });

  it("Improved Critical uses the core weapon critical threshold flag", () => {
    const effects = effectsFor(ImprovedCritical, "Improved Critical");
    expect(effects[0].ac5eChanges).toBeUndefined();
    expect(effects[0].changes[0]).toMatchObject({
      key: "flags.dnd5e.weaponCriticalThreshold",
      value: "19",
      type: "downgrade",
    });
  });

  it("Blood Frenzy scopes to melee attacks only when the stat block says melee", () => {
    const hpCondition = "opponentActor.attributes.hp.value < opponentActor.attributes.hp.max";

    const generic = makeEnricherData(BloodFrenzy as TEnricher, { name: "Blood Frenzy", actions: null });
    expect(generic.effects[0].ac5eChanges[0].value).toBe(hpCondition);

    const melee = makeEnricherData(BloodFrenzy as TEnricher, { name: "Blood Frenzy", actions: null });
    melee.document = {
      system: { description: { value: "The shark has advantage on melee attack rolls against any damaged creature." } },
    };
    expect(melee.effects[0].ac5eChanges[0].value).toBe(
      `(actionType.mwak || actionType.msak) && ${hpCondition}`,
    );
  });

  it("Grappler grants attack advantage against grappled targets", () => {
    const changes = ac5eChangesFor(Grappler, "Grappler");
    expect(changes[0]).toMatchObject({
      key: "flags.automated-conditions-5e.attack.advantage",
      value: "opponentActor.statuses.grappled",
    });
  });

  it("Limited Magic Immunity limits the save advantage to spells above its cutoff", () => {
    const changes = ac5eChangesFor(MagicResistance, "Limited Magic Immunity", "The lurker can't be affected by spells of 3rd level or lower unless it wishes to be. It has advantage on saving throws against all other spells and magical effects.");
    expect(changes).toEqual([
      expect.objectContaining({
        key: "flags.automated-conditions-5e.save.advantage",
        value: "(isSpell && castingLevel > 3) || (!isSpell && isMagical)",
      }),
    ]);
  });

  it("Limited Magic Immunity and Avoidance name their effects after the feature", () => {
    const magic = effectsFor(MagicResistance, "Limited Magic Immunity");
    expect(magic.map((effect: any) => effect.name)).toEqual(["Limited Magic Immunity", "Limited Magic Immunity"]);
    // with a level cutoff there is no unscoped midi twin, and the AC5e effect stays when midi is active
    const scopedEffects = effectsFor(MagicResistance, "Limited Magic Immunity", "The lurker can't be affected by spells of 3rd level or lower unless it wishes to be.");
    expect(scopedEffects).toHaveLength(1);
    expect(scopedEffects[0].midiNever).toBe(false);
    const [avoidance] = effectsFor(Evasion, "Avoidance", "If the lurker is subjected to an effect that allows it to make a saving throw to take only half damage, it instead takes no damage if it succeeds.");
    expect(avoidance.name).toBe("Avoidance");
    expect(avoidance.midiChanges[0].key).toBe("flags.midi-qol.superSaver.all");
  });

  it("Turn Immunity succeeds on saves against turning, Turn Resistance has advantage", () => {
    const [immune] = ac5eChangesFor(TurnResistance, "Turn Immunity", "The lurker is immune to effects that turn Undead.");
    expect(immune.key).toBe("flags.automated-conditions-5e.save.success");
    expect(immune.value).toBe(TurnResistance.condition);
    const [feature] = ac5eChangesFor(TurnResistance, "Turning Immunity", "The lurker is immune to features that turn undead.");
    expect(feature.key).toBe("flags.automated-conditions-5e.save.success");
    const [resistant] = ac5eChangesFor(TurnResistance, "Turn Resistance", "The lurker has advantage on saving throws against any effect that turns undead.");
    expect(resistant.key).toBe("flags.automated-conditions-5e.save.advantage");
  });

  it("Gnome Cunning limits magic save advantage to the mental saves", () => {
    const changes = ac5eChangesFor(GnomeCunning, "Gnome Cunning", "The lurker has advantage on Intelligence, Wisdom, and Charisma saving throws against magic.");
    expect(changes).toEqual([
      expect.objectContaining({
        key: "flags.automated-conditions-5e.save.advantage",
        value: "(isSpell || isMagical) && (ability.int || ability.wis || ability.cha)",
      }),
    ]);
    const [effect] = effectsFor(GnomeCunning, "Gnome Cunning", "The lurker has advantage on Intelligence, Wisdom, and Charisma saving throws against magic.");
    expect(effect.options.description).not.toContain("repeat saves");
    const [fey] = effectsFor(FeyAncestry, "Fey Ancestry");
    expect(fey.options.description).toContain("repeat saves");
  });

  it.each([
    ["The lurker has advantage on saving throws against being poisoned.", "riderStatuses.poisoned"],
    ["The lurker has advantage on saving throws made to resist being poisoned.", "riderStatuses.poisoned"],
    ["The lurker has advantage on saving throws against poison.", "riderStatuses.poisoned || damageTypes.poison"],
    ["The lurker has advantage on saving throws against poison and disease.", "riderStatuses.poisoned || damageTypes.poison"],
    ["The lurker has advantage on saving throws against being frightened.", null],
  ])("Resilience reads the poison it resists: %s", (text, value) => {
    const changes = ac5eChangesFor(Resilience, "Resilience", text);
    if (value === null) {
      expect(changes).toEqual([]);
    } else {
      expect(changes).toEqual([expect.objectContaining({ key: "flags.automated-conditions-5e.save.advantage", value })]);
    }
  });

  it.each([
    ["Melee Weapon Attack: +6 to hit (with disadvantage if the target is within 5 ft.), reach 10 ft., one target.", true],
    ["Melee Weapon Attack: +6 to hit (with disadvantage against a target within 5 ft.), reach 10 ft., one target.", true],
    ["Melee Weapon Attack: +6 to hit, reach 10 ft., one target. The rider has disadvantage on this attack roll if the target is within 5 feet of it.", true],
    ["Melee Weapon Attack: +6 to hit, reach 10 ft., one target.", false],
  ])("Lance gives its own attacks disadvantage on close targets: %s", (text, expected) => {
    const changes = ac5eChangesFor(Lance, "Lance", text);
    if (!expected) {
      expect(changes).toEqual([]);
      return;
    }
    expect(changes).toEqual([
      expect.objectContaining({
        key: "flags.automated-conditions-5e.attack.disadvantage",
        value: "item.identifier === 'ddbimporter-self-identifier' && distance <= 5",
      }),
    ]);
  });

  it("Surprise Attack offers the first-round dice as an opt-in, scoped to a named weapon", () => {
    const firstRound = "combat.round === 1 && rollingActor.combatTurn >= 0 && opponentActor.combatTurn >= 0";
    const yetToAct = `${firstRound} && combat.turn < opponentActor.combatTurn`;
    const plain = ac5eChangesFor(SurpriseAttack, "Surprise Attack", "When the lurker surprises a foe, a hit from it in the first round of combat deals an extra 9 (2d8) damage.");
    expect(plain).toEqual([
      expect.objectContaining({
        key: "flags.automated-conditions-5e.damage.bonus",
        value: `bonus=2d8; optin; name=Surprise Attack; description=Hit against a creature surprised at the start of this combat; hasAttack && ${yetToAct}`,
      }),
    ]);
    const scoped = ac5eChangesFor(SurpriseAttack, "Surprise Attack", "If the lurker surprises a foe and hits it with a horn attack in the first round of combat, the foe takes an extra 9 (2d8) damage.");
    const generic = ac5eChangesFor(SurpriseAttack, "Surprise Attack", "If the lurker surprises a foe and hits it with a melee attack in the first round of combat, the foe takes an extra 9 (2d8) damage.");
    expect(generic[0].value).not.toContain("item.name");
    expect(scoped[0].value).toBe(`bonus=2d8; optin; name=Surprise Attack; description=Hit against a creature surprised at the start of this combat; hasAttack && ${yetToAct} && ['horn', 'horns'].includes(String(item.name ?? '').toLowerCase().split(' (')[0].trim())`);
    const advantage = ac5eChangesFor(SurpriseAttack, "Surprise Attack", "During the first round of combat the lurker is deadly to the unready: it has advantage on attack rolls against any creature that is surprised, and its hits on one add an extra 7 (2d6) damage.");
    expect(advantage.map((change: any) => [change.key, change.value])).toEqual([
      ["flags.automated-conditions-5e.damage.bonus", `bonus=2d6; optin; name=Surprise Attack; description=Hit against a creature that began this combat surprised; hasAttack && ${firstRound}`],
      ["flags.automated-conditions-5e.attack.advantage", `optin; name=Surprise Attack; description=Attack against a creature that began this combat surprised; ${firstRound}`],
    ]);
    expect(ac5eChangesFor(SurpriseAttack, "Surprise Attack", "The lurker attacks from hiding.")).toEqual([]);
  });

});
