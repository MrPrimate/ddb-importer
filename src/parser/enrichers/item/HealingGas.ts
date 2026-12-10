import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Healing Gas (Obojima: Tales from the Tall Grass): thrown at a point within 60 feet, it releases a
 * ball of gas; each creature within 5 feet of it regains 1d4 + 1 Hit Points. The parse had a bare
 * utility on a touched creature.
 */
export default class HealingGas extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      overrideActivation: true,
      overrideTarget: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { contiguous: false, type: "sphere", size: "5", units: "ft", count: "1" },
        },
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", types: ["healing"] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
