import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, damagePatch } from "../data/ActivityShapes";

/**
 * Helm of the Chromatic Dragon (The Griffon's Saddlebag: Book Two): your breath weapon deals an extra
 * 1d6 of its type, which you choose from acid, cold, fire, lightning or poison, along with its shape
 * and save. DDB's damage activity rolled 1d6 of each type at once; it becomes one 1d6 of the chosen
 * type. A d6 after each breath gives another use on a 5 or 6.
 */
export default class HelmOfTheChromaticDragon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Extra Breath Damage",
      activationType: "special",
      activationCondition: "When you use your breath weapon: it deals an extra 1d6 damage of its type. Choose acid, cold, fire, lightning or poison damage, a 15-foot cone or a 5-by-30-foot line, and a Dexterity or Constitution saving throw",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"] })],
        }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Renewed Breath", {
        condition: "When you use your breath weapon, roll a d6: on a 5 or 6 you regain a use of your breath weapon",
        roll: activityRoll({ formula: "1d6", name: "Renewed Breath" }),
      }),
    ];
  }

}
