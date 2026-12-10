import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Crimson Mist (Grim Hollow Campaign Guide): a Magic action sprays the pheromones on one target
 * within 5 feet for 1 minute; Beasts and other creatures that must attack the nearest creature attack
 * it instead while it is within 60 feet of them. DDB's parse read that 60 feet as an area.
 */
export default class CrimsonMist extends DDBEnricherData {

  static SPRAY = "Spray Pheromones";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CrimsonMist.SPRAY,
      activationType: "action",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Crimson Mist",
      activityMatch: CrimsonMist.SPRAY,
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Beasts, and other creatures that must attack the nearest creature, attack you instead while you are within 60 feet of them.",
      },
    }];
  }

}
