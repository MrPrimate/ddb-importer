import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Orb of Remembrance (The Griffon's Saddlebag: Book Two): an action primes the orb for 1 minute (DDB's
 * utility, Prime the Orb); squeezing it (no action) records the area within 30 feet as an illusory
 * diorama that replays the following 6 seconds (Capture Diorama). Touching a primed orb to a filled
 * one copies its diorama; the command word while shaking it clears the diorama.
 */
export default class OrbOfRemembrance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Prime the Orb",
      activationCondition: "Holding the orb, speak its command word. It stays primed for 1 minute or until it captures a diorama. Speaking the command word while shaking the orb clears its diorama instead",
      overrideActivation: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Capture Diorama", {
        activationType: "none",
        condition: "Squeeze the primed orb (no action): over 1 minute it shows an exact illusory diorama of the area within 30 feet of you, replaying the next 6 seconds while held. Touching a primed orb to one with a diorama copies it",
      }),
    ];
  }

}
