import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Elder Elixir (Obojima: Tales from the Tall Grass): your age doubles for 1d12 months. Drink rolls
 * the months and applies the generic tracking effect, whose length is set by hand from the roll; the
 * parse left a month unit with no count.
 */
export default class ElderElixir extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d12", name: "Months", prompt: false, visible: true },
        duration: specialDuration("1d12 months (click Months on the card)"),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
