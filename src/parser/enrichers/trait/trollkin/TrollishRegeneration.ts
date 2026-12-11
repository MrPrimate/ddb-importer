import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, hitDiceTarget } from "../../data/ActivityShapes";

/**
 * Trollkin: a bonus action spends up to proficiency bonus Hit Dice, rolling each plus Constitution.
 * Each scaling step spends another die, and the heal rolls the dice spent (`@consumed.hd`).
 */
export default class TrollishRegeneration extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "bonus",
      activationCondition: "Lost until a Short Rest after taking Acid or Fire damage",
      additionalConsumptionTargets: [
        hitDiceTarget("largest", "1", { scalingMode: "amount" }),
      ],
      data: {
        consumption: consumptionPatch({ scaling: "@prof" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "@consumed.hd + @scaling * @abilities.con.mod",
          types: ["healing"],
        }),
      },
    };
  }

}
