import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Baba Yaga's Mortar (Tasha's Cauldron of Everything), the mortar's own record: Traverse the Night,
 * an action while holding the pestle inside the mortar. The parser built a one-creature utility
 * lasting the hour of travel.
 */
export default class BabaYagasMortar extends DDBEnricherData {

  static get TRAVERSE(): IDDBActivityData {
    return {
      name: "Traverse the Night",
      activationType: "action",
      activationCondition: "Holding the pestle inside the mortar: travel to a named place or creature within 1,000 miles, arriving in 1 hour (1 minute at night); or throw out remains the mortar ground to travel to that creature's native plane or world, arriving in 1 minute (Bones Know Their Home)",
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        target: {
          override: true,
          affects: { type: "self", count: "", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "" },
        },
        duration: instantDuration(),
      },
    };
  }

  override get activity(): IDDBActivityData {
    return BabaYagasMortar.TRAVERSE;
  }

}
