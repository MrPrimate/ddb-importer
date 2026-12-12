import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Bracer of Flying Daggers (Waterdeep: Dragon Heist): an action pulls up to two magic daggers and
 * hurls them, a ranged attack with each (a dagger's 1d4 piercing at 20/60 feet); the daggers vanish
 * after they hit or miss and never run out. The attack uses Dexterity (the dagger's finesse lets a
 * stronger character choose Strength, by hand) and is proficient: dnd5e reads a trinket's proficiency
 * from its own field, which is set (almost everyone is proficient with daggers; an NPC already is).
 * It needs attunement.
 * dnd5e's activity range has no long range, so the 60 feet is in its special text.
 */
export default class BracerOfFlyingDaggers extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { system: { proficient: 1 } } };
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hurl Dagger",
      activationType: "action",
      activationCondition: "Make this attack twice, one per dagger; the daggers vanish after they hit or miss",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      allowCritical: true,
      removeDamageParts: true,
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["piercing"] })],
      requireMagic: true,
      data: {
        attack: attackPatch({ ability: "dex", type: "ranged", classification: "weapon" }),
        damage: damagePatch({ includeBase: false }),
        range: activityRange({ units: "ft", value: "20", special: "Long range 60 feet" }),
        duration: instantDuration(),
      },
    };
  }

}
