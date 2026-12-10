import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Spirit Appendage (Obojima: Tales from the Tall Grass): you grow a 6-foot prehensile tail, usable as a
 * third arm, for 1d12 days. Drinking rolls the days and applies the generic tracking effect, untimed
 * (the parse read a day with no count).
 */
export default class SpiritAppendage extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d12", name: "Days", prompt: false, visible: true },
        duration: specialDuration("1d12 days (click Days on the card)"),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return { trackingEffect: true };
  }

}
