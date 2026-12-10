import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * L'Arsene's Quadnoculars (Heliana's Guide to Monster Hunting: Part 1): Spectacular Analytica, an
 * action staring at a corpse within 60 feet, tells what can be crafted and cooked from it. DDB's
 * description-only utility stands, aimed at the one corpse rather than the 60-foot area its parse
 * placed on you.
 */
export default class LArsenesQuadnoculars extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Spectacular Analytica",
      activationType: "action",
      activationCondition: "Stare intently at a corpse within 60 feet of you",
      overrideActivation: true,
      targetType: "object",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: feetRange("60"),
      },
    };
  }

}
