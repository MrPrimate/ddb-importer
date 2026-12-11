import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

const KICK = "Kick an object that has a mundane or magical means of preventing access";

/**
 * Knocking Boots (The Griffon's Saddlebag: Book One): once per dawn a kick casts knock on the object
 * kicked (DDB's cast and its dawn use, made a touch range).
 */
export default class KnockingBoots extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      Knock: { activation: actionActivation(KICK), range: { value: "", units: "touch" } },
    });
  }
}
