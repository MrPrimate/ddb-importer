import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Enchanted Feather (Grim Hollow Campaign Guide): a Magic action casts Remove Curse, after which the
 * feather is nonmagical: one use, spent by the cast, with no recovery.
 */
export default class EnchantedFeather extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data as { system?: { activities?: Record<string, I5eActivity> } }, [{ spell: "Remove Curse", charges: 1 }]);
  }

}
