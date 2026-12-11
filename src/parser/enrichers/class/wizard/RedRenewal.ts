import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, hitDiceTarget, itemUsesTarget } from "../../data/ActivityShapes";

/**
 * Sangromancer: once per long rest, finishing a Short Rest restores spent Hit Point Dice and
 * Sangromancy Dice (Full-Blooded) equal to half your Wizard level, through negative costs.
 */
export default class RedRenewal extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "shortRest",
      activationCondition: "You finish a Short Rest",
      data: {
        consumption: consumptionPatch({
          targets: [
            itemUsesTarget(),
            hitDiceTarget("largest", `-floor(@classes.${this.classIdentifier("Wizard")}.levels / 2)`),
            itemUsesTarget(`-floor(@classes.${this.classIdentifier("Wizard")}.levels / 2)`, "full-blooded"),
          ],
          scaling: false,
        }),
      },
    };
  }

}
