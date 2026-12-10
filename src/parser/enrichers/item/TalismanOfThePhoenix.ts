import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Talisman of the Phoenix (Obojima: Tales from the Tall Grass): 1d4 charges, set at the maximum of 4
 * for the GM to lower. When you fail a death saving throw while carrying it, you can spend a charge
 * to succeed instead. Once the last charge is spent it burns up and reforms elsewhere, by hand.
 */
export default class TalismanOfThePhoenix extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Rise from the Ashes",
      activationType: "special",
      activationCondition: "When you fail a death saving throw while the talisman is on your person: succeed instead",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4");
  }

}
