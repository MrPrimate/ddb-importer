import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Sacrificial Brand (Steinhardt's Guide to the Eldritch Hunt), the Eldritch Carving and its Drawn,
 * Tattooed and Scarified records: carving it takes an hour, which can be part of a Short Rest, and
 * attunes the bearer. Its benefits are the hunting monsters' (Advantage to find the bearer, bonuses
 * against them) during the Blood Moon, so nothing is applied to the bearer; a Scarified bearer can't be
 * surprised during the Blood Moon, which is by hand (dnd5e has no surprise). The parsed utility read
 * the 300-foot awareness as an area on one creature.
 */
export default class SacrificialBrand extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Carve the Brand",
      activationType: "hour",
      activationValue: 1,
      activationCondition: "The canvas envisions the rune while the carver applies the tool; it can be done as part of a Short Rest. Burning the flesh removes a Drawn or Tattooed carving; a Scarified one can't be removed",
      overrideActivation: true,
      noConsumeTargets: true,
      // carving the brand is how it is attuned, so it can't wait for attunement
      requireMagic: false,
      data: {
        range: touchRange(),
        duration: permanentDuration(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The canvas",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
