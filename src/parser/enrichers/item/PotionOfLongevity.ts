import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Longevity: drinking it reduces your physical age by 1d6 + 6 years, with a cumulative
 * 10 percent chance on each later potion of ageing by as much instead. The official item's shape:
 * a Drink that rolls the years and lasts no time; the description parse read "6 years" as its
 * duration.
 */
export default class PotionOfLongevity extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d6 + 6", name: "Determine Years" },
      },
    };
  }

}
