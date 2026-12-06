import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastUses } from "./_ItemActivities";

/**
 * Gold Rings of Might (One-Shot Wonders: Holiday Adventure Pack): 5 charges, 1 at dawn (DDB's);
 * Lightning Bolt for 1 charge and Chain Lightning for 3 (DDB's casts, DC 15). Shocking Grasp is cast
 * innately, so it spends nothing (DDB's cast spent a charge). Expending the last charge ends the
 * enchantment: by hand.
 */
export default class GoldRingsOfMight extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data as { system?: { activities?: Record<string, I5eActivity> } }, { unlimited: ["Shocking Grasp"] });
  }

}
