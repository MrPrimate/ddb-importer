import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Breastplate of Balance (The Book of Many Things): 4 charges (1d4 at dawn, DDB's). Equalize, a
 * reaction for a charge: a d20 roll by you or a creature you can see within 60 feet is made without
 * its Advantage or Disadvantage. Expunge Imbalance: lesser restoration as a bonus action for 2 charges.
 */
export default class BreastplateOfBalance extends DDBEnricherData {

  static SPELL = "Lesser Restoration";

  override get activity(): IDDBActivityData {
    return {
      name: "Equalize",
      activationCondition: "When you or a creature you can see within 60 feet is about to roll a d20 with Advantage or Disadvantage: it rolls without either",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(BreastplateOfBalance.SPELL) ? [] : [itemCast(BreastplateOfBalance.SPELL, { charges: 2 })];
  }

  /** Expunge Imbalance, built or shipped: 2 charges, a bonus action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BreastplateOfBalance.SPELL, charges: 2 }]);
    setItemCastDetails(this.data, { [BreastplateOfBalance.SPELL]: { activation: { type: "bonus", value: 1, condition: "Expunge Imbalance, while wearing the armor" } } });
  }

}
