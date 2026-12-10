import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Unknown Elixir (Obojima: Tales from the Tall Grass): you can cast one random spell of 6th level or
 * lower without a spell slot (save DC 17, spell attack +9), and the effect lasts until you do.
 * Drinking applies the generic tracking effect, lasting until the spell is cast; the spell is chosen
 * by hand.
 */
export default class UnknownElixir extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until the spell is cast"),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
