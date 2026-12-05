import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastUses } from "./_ItemActivities";

/**
 * Frog Prince Statuette: kissing it casts Mandy's Feral Follower, turning the statuette into a
 * commoner. The cast is read from the description; the text limits it to once per dawn.
 */
export default class FrogPrinceStatuette extends DDBEnricherData {

  static SPELL = "Mandy's Feral Follower";

  // the casts' own uses are not DDB's, so a spent one is kept across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [FrogPrinceStatuette.SPELL], period: "dawn" });
  }

}
