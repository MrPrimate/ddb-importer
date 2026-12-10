import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Medallion of Mettle (The Pugilist Class): whenever you gain Temporary Hit Points you gain 1d6 more.
 * dnd5e keeps the larger of two Temporary Hit Point pools rather than adding them, so a heal of its own
 * would do nothing: Mettle rolls the d6 to add to the incoming Temporary Hit Points before they apply.
 */
export default class MedallionOfMettle extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Mettle",
      activationType: "special",
      activationCondition: "You gain Temporary Hit Points: add the roll to them before you apply them",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d6", name: "Extra Temporary Hit Points" },
      },
    };
  }

}
