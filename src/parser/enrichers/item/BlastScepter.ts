import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Blast Scepter (Waterdeep: Dungeon of the Mad Mage): an arcane focus whose attuned wielder casts
 * thunderwave as a 4th-level spell (DC 16) as an action with no spell slot, and with no stated
 * limit, so at will. The cast replaces the description utility; DDB's modifiers give the fire and
 * lightning resistance.
 */
export default class BlastScepter extends DDBEnricherData {

  static SPELL = "Thunderwave";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (shippedItemSpellNames(this).includes(BlastScepter.SPELL)) return [];
    return [itemCast(BlastScepter.SPELL, { dc: 16, level: 4 })];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      // a cast DDB ships without a cast level would take the spell's own level
      [BlastScepter.SPELL]: { dc: 16, level: 4 },
    });
  }

}
