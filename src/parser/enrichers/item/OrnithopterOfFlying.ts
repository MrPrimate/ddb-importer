import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ornithopter of Flying (The Wild Beyond the Witchlight): a 30-foot flying speed while ridden (DDB's
 * modifier, a transfer effect on the equipped item; it can't hover), for a rider of up to 300
 * pounds. Losing its rider in the air grounds it for 1d6 + 4 days, the parsed utility's roll (the
 * parse read the days as its duration).
 */
export default class OrnithopterOfFlying extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Grounded",
      activationType: "special",
      activationCondition: "If it loses its rider while airborne, it falls and can't fly again for this many days",
      noConsumeTargets: true,
      data: {
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d6 + 4", name: "Days Grounded" },
      },
    };
  }

}
