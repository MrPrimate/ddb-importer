import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";

/**
 * Familiar Figurine: once per day the figurine casts find familiar as a Magic action, in place of
 * the spell's hour of casting.
 */
export default class FamiliarFigurine extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Find Familiar": { activation: { type: "action", value: 1, condition: "" } },
    });
  }

}
