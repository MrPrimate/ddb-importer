import type DDBItem from "../../item/DDBItem";
import DDBEnricherData from "../data/DDBEnricherData";
import { hasItemSource, itemFeature } from "./_ItemActivities";

/**
 * Pipe (The Lord of the Rings Roleplaying), a tool: with proficiency, spending a use of pipe-weed
 * and at least an hour smoking gives you inspiration, once per long rest. A character with The Art
 * of Smoking gets nothing here, as that feat's action replaces the once-per-rest limit with its own
 * proficiency bonus uses. Other books' records of the same name get nothing.
 */
export default class Pipe extends DDBEnricherData {

  static SMOKE = "Smoke for Inspiration";

  /** The character has The Art of Smoking; false on a munch, where the feats are the mule's. */
  get hasArtOfSmoking(): boolean {
    const parser = this.ddbParser as DDBItem | undefined;
    if (!parser || parser.isMuncher) return false;
    return (parser.ddbData?.character?.feats ?? []).some((feat) => feat.definition?.name === "The Art of Smoking");
  }

  get smokes(): boolean {
    return hasItemSource(this, 154) && !this.hasArtOfSmoking;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.smokes) return [];
    return [
      itemFeature(Pipe.SMOKE, {
        activationType: "hour",
        period: "lr",
        condition: "Proficient with pipes: spend one use of pipe-weed and at least an hour smoking to gain inspiration",
      }),
    ];
  }

  override get override(): IDDBOverrideData | null {
    if (!this.smokes) return null;
    return { retainActivityUseSpent: true };
  }

}
