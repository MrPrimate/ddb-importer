import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Hand of the Master (The Griffon's Saddlebag: Book One): the glove works as a missing hand or fingers
 * (DDB's utility, text) and casts mage hand at will (DDB's cast); the spectral hand comes from the
 * glove, lasts twice as long (2 minutes) and carries twice the weight.
 */
export default class HandOfTheMaster extends DDBEnricherData {

  static CONDITION = "The spectral hand originates within the glove and can carry twice the normal weight";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Mage Hand": {
        activation: { type: "action", value: 1, condition: HandOfTheMaster.CONDITION },
        duration: durationPatch({ units: "minute", value: "2", special: "" }),
      },
    });
  }
}
