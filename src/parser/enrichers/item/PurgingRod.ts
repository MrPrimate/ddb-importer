import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemActivity, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Purging Rod (Dungeons of Drakkenheim): once per day, holding it, an action casts purge
 * contamination (on its own use); afterwards a d20 roll of 1 melts the rod into sludge.
 */
export default class PurgingRod extends DDBEnricherData {

  static CASTS = [{ spell: "Purge Contamination", period: "day" as const, activation: { type: "action" as const, value: 1, condition: "While holding the rod" } }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(PurgingRod.CASTS),
      ...ownUseCasts(this, PurgingRod.CASTS),
      itemActivity("Melt Check", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After casting purge contamination: on a 1, the rod melts into sludge (destroy it manually)",
        data: { roll: { formula: "1d20", prompt: false, visible: true, name: "Melt Check" } },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, PurgingRod.CASTS);
    dropOwnUseCastFallbacks(this, PurgingRod.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
