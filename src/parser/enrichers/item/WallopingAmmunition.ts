import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Walloping Ammunition (arrows, bolts, needles and bullets): the official Walloping Save, a DC 10
 * Strength save a creature hit by the ammunition makes, instantaneous; the parsed Prone effect
 * stays on a failure.
 */
export default class WallopingAmmunition extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Walloping Save",
      activationType: "special",
      activationCondition: "On a hit with this ammunition",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      // the creature hit can be at any range; the official activity's range is "any"
      rangeType: "any",
      overrideRange: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
