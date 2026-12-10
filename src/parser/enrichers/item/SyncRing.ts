import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sync Ring (D&D Beyond Drops): on attuning you choose a blank book you are touching, which copies
 * what you write with the ringed hand. The parse took the 24 hours that end the attunement as the
 * duration; the copying is text.
 */
export default class SyncRing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Choose a Blank Book",
      activationType: "special",
      activationCondition: "When you attune to the ring",
      targetType: "object",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "perm", special: "Until your attunement ends" }),
      },
    };
  }

}
