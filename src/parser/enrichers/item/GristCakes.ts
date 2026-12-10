import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Grist Cakes (Frontiers of Eberron: Quickstone): a pack of up to 10 cakes, regenerating 1d6 a day
 * while one is left (the recovery is 0 once the pack is empty); eating one is a Magic action that
 * restores 1 Hit Point and a day's nourishment. Cakes spoiled by Fire or Acid damage (1d4 of them,
 * permanently) lower the maximum by hand. DDB's parse was a utility with no uses.
 */
export default class GristCakes extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Eat a Cake",
      addItemConsume: true,
      targetType: "creature",
      activationCondition: "Also nourishes the creature for one day",
      overrideActivation: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["healing"] }),
        duration: instantDuration(),
        range: { value: null, units: "touch", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "day", type: "formula", formula: "1d6 * min(1, @item.uses.value)" }]);
  }

}
