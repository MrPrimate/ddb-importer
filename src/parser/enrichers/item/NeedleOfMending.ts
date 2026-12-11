import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Needle of Mending (Explorer's Guide to Wildemount): a magic dagger (+1, DDB's) that a bonus action
 * and command word turn into a sewing needle and back; while holding it, an action casts the
 * mending cantrip at will (the spell's own casting time is a minute). The cast is DDB's item spell
 * or the one read from the description.
 */
export default class NeedleOfMending extends DDBEnricherData {

  // "you can use an action to cast the mending cantrip": the spell itself takes a minute
  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      Mending: { activation: actionActivation("While holding the needle") },
    });
  }

}
