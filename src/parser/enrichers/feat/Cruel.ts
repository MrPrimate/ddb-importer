import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activityRoll, damagePatch } from "../data/ActivityShapes";

/**
 * Cruel: proficiency bonus d6 cruelty dice, one per turn. Spent for extra damage (the activity),
 * Temporary Hit Points on a critical hit, or rolled as an Intimidation bonus (the plain roll).
 */
export default class Cruel extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cruelty Die Damage",
      targetType: "creature",
      targetCount: 1,
      activationType: "special",
      activationCondition: "You deal damage to a creature (one cruelty die per turn)",
      addItemConsume: true,
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6 })] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Cruelty Die",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d6", name: "Cruelty Die" }),
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "You make a Charisma (Intimidation) check (add the roll)",
          }),
        },
        overrides: { addItemConsume: true },
      },
      {
        init: {
          name: "Cruelty Die Temp HP",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["temphp"] }),
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "You score a critical hit (one cruelty die per turn)",
          }),
        },
        overrides: { addItemConsume: true, targetType: "self", rangeSelf: true },
      },
    ];
  }

}
