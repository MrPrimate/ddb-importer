import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Homeroot (The Griffon's Saddlebag: Book Two): planted over 1 minute and left buried for 1 hour,
 * the root grows into an underground dwelling under an entrance stump. A bonus action opens the
 * stump's door; another, pulling the red root at the end of the hall, opens a hidden second entrance
 * 60 feet away until the start of your next turn (DC 15 Perception to notice). The dwelling's rooms,
 * lighting, plant growth redesigns and the stump's 100 hit points are in the description. DDB's
 * bonus-action utility becomes the door.
 */
export default class Homeroot extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open the Door",
      activationType: "bonus",
      activationCondition: "Speak the command: the stump's round door appears and opens, revealing the tunnel down into the dwelling. It is immune to the knock spell and similar magic",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetSelf: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Plant the Root", {
        activationType: "minute",
        condition: "Bury the root in soil. If it remains buried for 1 hour, it grows into a comfortable wooden dwelling underground, with an entrance stump where it was buried",
      }),
      itemFeature("Pull the Red Root", {
        activationType: "bonus",
        condition: "Inside the dwelling: the hallway extends upward into a tunnel and creates a temporary, well-hidden entrance (DC 15 Wisdom (Perception) to notice) in an unoccupied space 60 feet from the stump, lasting until the start of your next turn",
        duration: { value: "", units: "spec", special: "Until the start of your next turn" },
      }),
    ];
  }

}
