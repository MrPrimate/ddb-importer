import DDBEnricherData from "../data/DDBEnricherData";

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
        duration: { value: "1", units: "minute", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: { spent: 0, max: "1", recovery: [] }, retainUseSpent: true };
  }

}
