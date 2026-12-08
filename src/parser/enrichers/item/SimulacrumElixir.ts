import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Simulacrum Elixir (Obojima: Tales from the Tall Grass): you sleep and wake in a construct clone of
 * yourself with half your hit point maximum, until you dismiss it or it drops to 0 hit points.
 * Drinking applies the generic tracking effect, untimed; the clone has no stat block and is by hand.
 */
export default class SimulacrumElixir extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: { value: "", units: "spec", special: "Until you dismiss the clone or it drops to 0 hit points", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
