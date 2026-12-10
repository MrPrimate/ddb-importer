import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Purse Piglet (The Griffon's Saddlebag: Book One): an animated ceramic piggy bank holding coins. A
 * Bonus Action command word summons it to you or a designated ally (Come Home, Little Piggy, in place
 * of DDB's 30-foot utility) or sends it to its pocket dimension (Go to Market, Little Piggy). It is a
 * Tiny object with AC 10 and HP 5 (text).
 */
export default class PursePiglet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Come Home, Little Piggy",
      activationType: "bonus",
      activationCondition: "Say the command words: the piglet appears beside you or a designated ally",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Go to Market, Little Piggy", {
        activationType: "bonus",
        condition: "Say the command words: the piglet returns to its pocket dimension",
      }),
    ];
  }

}
