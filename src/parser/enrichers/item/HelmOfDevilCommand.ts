import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Helm of Devil Command: 3 charges, 1 to cast dominate monster (save DC 21) on a devil; the spell
 * fails and the charge is wasted on anything else. The charges return 24 hours after the last one
 * is spent, which no dnd5e recovery period expresses, so they are restored by hand. Sensing and
 * speaking telepathically to devils within 1,000 feet is narrative. The parsed utility (lasting
 * the recharge's 24 hours) is replaced by the cast, DDB's item spell or the one read from the
 * description.
 */
export default class HelmOfDevilCommand extends DDBEnricherData {

  static SPELL = "Dominate Monster";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    // a shipped cast spends a charge only when DDB's spell carries a limited use of its own
    setItemCastCharges(data, [{ spell: HelmOfDevilCommand.SPELL, charges: 1, dc: 21 }]);
    setItemCastDetails(data, {
      [HelmOfDevilCommand.SPELL]: {
        dc: 21,
        activation: actionActivation("Devils only: against any other creature the spell fails and the charge is wasted"),
      },
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
