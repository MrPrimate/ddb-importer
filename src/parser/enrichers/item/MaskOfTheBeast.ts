import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Mask of the Beast (Tomb of Annihilation): 3 charges, all back at dawn; while worn, 1 charge casts
 * animal friendship. The cast replaces the description utility; it is DDB's item spell or the one
 * read from the description, and is given the charge in cleanup.
 */
export default class MaskOfTheBeast extends DDBEnricherData {

  static SPELL = "Animal Friendship";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "recoverAll" }]);
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: MaskOfTheBeast.SPELL, charges: 1 }]);
    setItemCastDetails(data, {
      [MaskOfTheBeast.SPELL]: { activation: actionActivation("While wearing the mask") },
    });
  }

}
