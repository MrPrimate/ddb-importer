import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Blast Scepter (Waterdeep: Dungeon of the Mad Mage): an arcane focus whose attuned wielder casts
 * thunderwave as a 4th-level spell (DC 16) as an action with no spell slot, and with no stated
 * limit, so at will. The cast, DDB's item spell or the one read from the description, replaces the
 * description utility; DDB's modifiers give the fire and lightning resistance.
 */
export default class BlastScepter extends DDBEnricherData {

  static SPELL = "Thunderwave";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      // a cast without a cast level would take the spell's own level
      [BlastScepter.SPELL]: { dc: 16, level: 4 },
    });
  }

}
