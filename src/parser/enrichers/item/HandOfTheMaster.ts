import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Hand of the Master (The Griffon's Saddlebag: Book One): the glove works as a missing hand or fingers
 * (DDB's utility, text) and casts mage hand at will (DDB's cast); the spectral hand comes from the
 * glove, lasts twice as long (2 minutes) and carries twice the weight.
 */
export default class HandOfTheMaster extends DDBEnricherData {

  static CONDITION = "The spectral hand originates within the glove and can carry twice the normal weight";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: "Mage Hand", condition: `${HandOfTheMaster.CONDITION}. It lasts 2 minutes` }]);
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Mage Hand": {
        activation: { type: "action", value: 1, condition: HandOfTheMaster.CONDITION },
        duration: { value: "2", units: "minute", special: "" },
      },
    });
    dropCastFallbacks(this, ["Mage Hand"]);
  }

}
