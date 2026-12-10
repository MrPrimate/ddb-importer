import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dispelling Ammunition (Arcana Unleashed), the root and its arrow, bolt, needle and bullet records:
 * a target the piece damages loses every ongoing spell of level 3 or lower, and the piece stops being
 * magical. The parsed utility describing it took an action; it happens on the damage, as the official
 * "Dispelling Effect". Ending the spells is by hand.
 */
export default class DispellingAmmunition extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Dispelling Effect",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        activation: {
          type: "special",
          value: null,
          condition: "When a target takes damage from this ammunition: any ongoing spell of level 3 or lower on it ends, and the ammunition is no longer magical",
          override: true,
        },
        range: { value: null, units: "spec", special: "The target the ammunition damaged", override: true },
        duration: instantDuration(),
        // the official effect, and the piece's magic, go when the ammunition's magic is suppressed
        visibility: { requireMagic: true },
      },
    };
  }

}
