import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks } from "./_ItemActivities";

/**
 * Spirit Board: 3 charges, 1 back at dawn, spent by DDB's casts (augury 1, commune 3), the official
 * item's shape. The parsed description utility is kept but spends nothing, so it cannot drain a charge
 * meant for a cast; a spell missing from the compendium leaves a "Cast <Spell>" utility spending its
 * charges in its place.
 */
export default class SpiritBoard extends DDBEnricherData {

  static CASTS = [{ spell: "Augury", charges: 1 }, { spell: "Commune", charges: 3 }];

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(SpiritBoard.CASTS);
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, SpiritBoard.CASTS.map((cast) => cast.spell));
  }

}
