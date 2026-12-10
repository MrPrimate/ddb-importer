import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange } from "../data/ActivityShapes";

/**
 * Mirror of Insight (Faster, Purple Worm! Everybody Dies, Vol. 1): one viewer within 5 feet who looks
 * into it sees their greatest fear or desire. DDB's description-only utility stands, without the
 * 5-foot area its parse placed.
 */
export default class MirrorOfInsight extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "A creature views the mirror directly from within 5 feet of it",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: feetRange("5"),
      },
    };
  }

}
