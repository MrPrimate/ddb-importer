import { itemFeature, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation, activityRoll } from "../data/ActivityShapes";

/**
 * Midwife Shears (The Crooked Moon Part One).
 *
 * - Cut the Unseen Thread: DDB's Dispel Magic (+4 to its ability check) and Remove Curse casts,
 *   each once per dusk.
 * - Curse of the Severed Thread: the -1 to saves against being pushed or knocked Prone, rising by 1
 *   with each cast, is applied by hand; failing such a save by 5 or more pushes you an extra
 *   (1d6) x 5 feet, a roll of its own.
 */
export default class MidwifeShears extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Curse of the Severed Thread", {
        condition: "Subtract 1 + the number of spells you have cast from the shears from saves to avoid being pushed or the Prone condition. Failing one by 5 or more pushes you this many feet straight away from the source, on top of any other push",
        roll: activityRoll({ formula: "(1d6) * 5", name: "Extra Push (feet)" }),
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: ["Dispel Magic", "Remove Curse"], period: "dusk" });
    setItemCastDetails(this.data, {
      "Dispel Magic": {
        activation: actionActivation("Use a +4 bonus for the ability check to end a spell of level 4 or higher"),
      },
    });
  }

}
