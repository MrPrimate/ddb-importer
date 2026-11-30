import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Helm of Devil Command: 3 charges, 1 to cast dominate monster (save DC 21) on a devil; the spell
 * fails and the charge is wasted on anything else. The charges return 24 hours after the last one
 * is spent, which no dnd5e recovery period expresses, so they are restored by hand. Sensing and
 * speaking telepathically to devils within 1,000 feet is narrative. The parsed utility (lasting
 * the recharge's 24 hours) is replaced by the cast.
 */
export default class HelmOfDevilCommand extends DDBEnricherData {

  static SPELL = "Dominate Monster";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(HelmOfDevilCommand.SPELL)) return [];
    return [itemCast(HelmOfDevilCommand.SPELL, { charges: 1, dc: 21 })];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    // a shipped cast spends a charge only when DDB's spell carries a limited use of its own
    setItemCastCharges(data, [{ spell: HelmOfDevilCommand.SPELL, charges: 1, dc: 21 }]);
    setItemCastDetails(data, {
      [HelmOfDevilCommand.SPELL]: {
        dc: 21,
        activation: { type: "action", value: 1, condition: "Devils only: against any other creature the spell fails and the charge is wasted" },
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
