import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Manor Key: a creature with the Mark of Hospitality takes a Magic action to cast Mordenkainen's
 * magnificent mansion (a minute's casting otherwise), once per dawn. The cast spends the item's
 * use; the parser's bare utility would spend it again, so it is dropped.
 */
export default class ManorKey extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Mordenkainen's Magnificent Mansion": {
        activation: actionActivation("A creature with the Mark of Hospitality"),
      },
    });
  }

}
