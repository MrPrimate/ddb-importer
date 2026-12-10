import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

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
        duration: instantDuration(),
      },
    };
  }

  /** Expunge Imbalance, DDB's item spell or the one read from the description: 2 charges, a bonus action. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: BreastplateOfBalance.SPELL, charges: 2 }]);
    setItemCastDetails(this.data, { [BreastplateOfBalance.SPELL]: { activation: { type: "bonus", value: 1, condition: "Expunge Imbalance, while wearing the armor" } } });
  }

}
