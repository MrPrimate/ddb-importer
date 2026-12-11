import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, itemUsesTarget } from "../data/ActivityShapes";

/**
 * Wraps of Aphaeleon (Grim Hollow Campaign Guide): on your turn, spend 3 Focus Points (no action
 * required) to end the Incapacitated, Paralyzed or Stunned condition on yourself: spent from the
 * monk's focus pool by identifier.
 */
export default class WrapsOfAphaeleon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Temperance",
      activationType: "special",
      activationCondition: "On your turn, no action required: end the Incapacitated, Paralyzed, or Stunned condition on yourself",
      overrideActivation: true,
      noConsumeTargets: false,
      additionalConsumptionTargets: [itemUsesTarget("3", "feat:monks-focus")],
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: { duration: instantDuration() },
    };
  }

  override get override(): IDDBOverrideData {
    return { replaceActivityUses: true };
  }

}
