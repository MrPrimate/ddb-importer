import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Fractal Key (Monsters of Drakkenheim): as an action in a Thin Place, open a gate to the Ethereal
 * Plane for 1 minute, after which the key crumbles. One use with no recovery, spent by the gate;
 * the gate itself is placed by hand.
 */
export default class FractalKey extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open an Ethereal Gate",
      addItemConsume: true,
      activationType: "action",
      activationCondition: "In a Thin Place: the gate lasts 1 minute, then the key crumbles to dust",
      overrideActivation: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "1" }), retainUseSpent: true };
  }

}
