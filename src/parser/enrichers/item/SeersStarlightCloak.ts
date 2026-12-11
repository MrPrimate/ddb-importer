import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Seer's Starlight Cloak (The Griffon's Saddlebag: Book Two), for a cleric, druid or wizard: an action
 * casts guidance (at will, as item cantrips are), and while you can see the night sky an action casts
 * augury, read in shooting stars, once per dusk (DDB's).
 */
export default class SeersStarlightCloak extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: ["Guidance"] });
    setItemCastDetails(this.data, {
      "Guidance": {
        activation: actionActivation(),
      },
      "Augury": {
        activation: actionActivation("While you can see the night sky: the omen shows as shooting stars (three or more good, one bad, two both, none neither)"),
      },
    });
  }

}
