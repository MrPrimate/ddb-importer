import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

/**
 * On finishing a Short Rest, regain Sorcery Points: 4 in 2014 (once per short rest), up to half the
 * sorcerer level in 2024 (once per long rest, DDB's own use). The first target names the pool so the
 * replaceActivityUses linking resolves it; the second spends the feature's use.
 */
export default class SorcerousRestoration extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "shortRest",
      activationCondition: "When you finish a Short Rest",
      noConsumeTargets: true,
      additionalConsumptionTargets: [
        itemUsesTarget(this.is2014 ? "-4" : `-(floor(@classes.${this.classIdentifier("Sorcerer")}.levels / 2))`, "Sorcery Points"),
        itemUsesTarget(),
      ],
    };
  }

  override get override(): IDDBOverrideData {
    return {
      retainChildUses: true,
      replaceActivityUses: true,
      uses: this.is2014
        ? this._getUsesWithSpent({
          type: "class",
          name: "Sorcerous Restoration",
          max: "1",
          period: "sr",
        })
        : undefined,
    };
  }

}
