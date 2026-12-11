import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Glamerweave (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): while worn, a
 * bonus action creates or ends a moving illusory pattern in the cloth, at will. DDB's text also
 * carries the uncommon version's once-per-dawn d4, which the parse read as this item's use, so the
 * common clothing has no uses (Uncommon Glamerweave has the d4).
 */
export default class Glamerweave extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Illusory Pattern",
      activationType: "bonus",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      data: { duration: activityDuration({ units: "perm", special: "Until you end it" }) },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "" }) };
  }

}
