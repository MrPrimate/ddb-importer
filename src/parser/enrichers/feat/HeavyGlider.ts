import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Humblewood Heavy Glider. Gliding in heavy armor with a heavy weapon is description only. Landing
 * on a creature is an opposed Strength check, which an activity cannot roll for both sides, so the
 * landing activity carries the Prone condition to apply when the check is won; the push is manual.
 */
export default class HeavyGlider extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Crash Landing",
      activationType: "special",
      activationCondition: "You end a glide in the space of a hostile Large or smaller creature and win an opposed Strength check; on a loss you land in the nearest unoccupied space",
      targetType: "creature",
      targetCount: 1,
      data: {
        duration: durationPatch({ units: "inst", override: true }),
        range: { value: null, units: "spec", special: "The creature you land on", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Crash Landing: Prone",
        activityMatch: "Crash Landing",
        statuses: ["prone"],
        options: {
          description: "The creature is pushed 10 feet away and has the Prone condition.",
        },
      },
    ];
  }

}
