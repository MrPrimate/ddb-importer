import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks } from "./_ItemActivities";

/**
 * Hag Eye: 3 charges back at dawn, spent by DDB's darkvision and see invisibility casts (1 each), the
 * official item's shape. The parsed description utility is kept but spends nothing, so it cannot
 * drain a charge meant for a cast; a spell missing from the compendium leaves a "Cast <Spell>"
 * utility spending its charge in its place.
 */
export default class HagEye extends DDBEnricherData {

  static CASTS = [{ spell: "Darkvision", charges: 1 }, { spell: "See Invisibility", charges: 1 }];

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks(HagEye.CASTS);
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, HagEye.CASTS.map((cast) => cast.spell));
  }

}
