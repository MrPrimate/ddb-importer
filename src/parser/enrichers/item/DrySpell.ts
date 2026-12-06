import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Dry Spell (Frontiers of Eberron: Quickstone): DDB's single-use Control Water cast stands, without
 * components, but its save DC is the scroll's 15. Water the spell manipulates is destroyed when it
 * ends (described).
 */
export default class DrySpell extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Control Water": { dc: 15 },
    });
  }

}
