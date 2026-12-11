import DDBEnricherData from "../data/DDBEnricherData";
import { hitDiceTarget } from "../data/ActivityShapes";

/**
 * Valda's Spire Player Pack 2 Metabolistic Magic, the "Vital Fuel" DDB action: once per Long Rest,
 * finishing a Short Rest you expend up to Proficiency Bonus Hit Point Dice to recover spell slots of
 * that combined level. The activity spends the dice (scaling by amount); the slots are chosen and
 * restored by hand.
 */
export default class VitalFuel extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "shortRest",
      activationCondition: "Recover spell slots with a combined level up to the Hit Point Dice expended",
      addConsumptionScalingMax: "@prof",
      additionalConsumptionTargets: [
        hitDiceTarget("smallest", "1", { scalingMode: "amount" }),
      ],
    };
  }

}
