import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "sphere", size: "5", units: "ft" }),
          override: true,
        }),
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", types: ["healing"] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
