import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, bonusActivation, damagePatch, rangedSpellAttack } from "../data/ActivityShapes";

const RANGE: I5eActivityRange = { override: true, value: "30", units: "ft" };

const TARGET: I5eActivityTarget = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} };

/**
 * The cast makes the first sickle attack (a creature within 30 feet); Sickle Strike is the slot-free
 * bonus action attack on later turns, scaling from the slot picked at use. A hit grants Temporary
 * Hit Points equal to half the damage dealt: a slot-free heal that rolls 0, with that amount entered
 * as its situational bonus.
 */
export default class CullingSickle extends DDBEnricherData {

  static damageParts(): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 })];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        range: RANGE,
        target: TARGET,
        damage: damagePatch({ parts: CullingSickle.damageParts() }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Sickle Strike",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: bonusActivation("On a later turn, while the spell lasts"),
        target: TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: RANGE,
          generateAttack: true,
          attackOverride: rangedSpellAttack({ ability: "spellcasting" }),
          generateDamage: true,
          damageParts: CullingSickle.damageParts(),
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The sickle hits: half the damage dealt (enter it as the situational bonus)",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"], scalingMode: "none" }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

}
