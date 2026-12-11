import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Wavebender's Leiomano (The Griffon's Saddlebag: Book One): a +1 Glaive that casts control water once
 * per dawn (DDB's cast on the item's use), redirect flow only, ending early if you let go of it. Rowing a
 * waterborne vehicle with it adds 5 feet (1/2 mile per hour) to the vehicle's Speed per leiomano.
 */
export default class WavebendersLeiomano extends DDBEnricherData {

  static CONDITION = "Redirect flow only. The spell ends early if you are no longer holding the weapon";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Control Water": {
        activation: actionActivation(WavebendersLeiomano.CONDITION),
      },
    });
  }
}
