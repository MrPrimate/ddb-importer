import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Horatio's Impossible Ship in a Bottle (The Griffon's Saddlebag: Book Two): speaking the command
 * word opens the bottle, and once submerged in enough water the ship slips out as a 50-foot sailing
 * ship with a crew of 10 unseen servants, destroying the bottle. DDB's utility becomes the release;
 * resealing it in an aged bottle is in the description.
 */
export default class HoratiosImpossibleShipInABottle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Release the Ship",
      activationType: "special",
      activationCondition: "Speak the command word to open the bottle, then submerge it in a large enough body of water: the ship slips out, destroying the bottle, and becomes a 50-by-15-foot sailing ship crewed by 10 unseen servants that obey you and your friends aboard",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
