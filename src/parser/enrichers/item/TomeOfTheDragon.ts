import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Tome of the Dragon (Forgotten Realms: Adventures in Faerûn): DDB's 12d6 necrotic damage to the ritual's
 * performers when it completes is instantaneous; the parse took the ritual's 180 days as its duration.
 */
export default class TomeOfTheDragon extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "The dracolich ritual completes; you and each assistant take the damage",
      data: {
        duration: instantDuration(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "You and each assistant in the ritual",
          override: true,
        }),
      },
    };
  }

}
