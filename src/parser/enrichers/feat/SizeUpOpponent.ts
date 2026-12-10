import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Humblewood Bandit Cunning, the "Size Up Opponent" DDB action: an Intelligence (Investigation)
 * check you roll yourself, costing none of the feat's uses. The DC is 10 + the target's challenge
 * rating, which the activity cannot read, so it is left for the table to compare.
 */
export default class SizeUpOpponent extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CHECK;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilitySizUOfNe1",
      name: "Size Up Opponent",
      activationType: "action",
      activationCondition: "A creature you have seen fight; DC 10 + its challenge rating",
      targetType: "self",
      noConsumeTargets: true,
      data: {
        check: {
          associated: ["inv"],
          ability: "int",
          dc: {
            calculation: "",
            formula: "",
          },
          visible: true,
        },
        duration: durationPatch({ units: "inst", override: true }),
      },
    };
  }

}
