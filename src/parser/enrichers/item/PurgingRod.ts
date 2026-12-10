import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemActivity } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Purging Rod (Dungeons of Drakkenheim): once per day, holding it, an action casts purge
 * contamination (DDB's item spell or the cast read from the description, on its own use);
 * afterwards a d20 roll of 1 melts the rod into sludge.
 */
export default class PurgingRod extends DDBEnricherData {

  static CASTS = [{ spell: "Purge Contamination", period: "day" as const, activation: { type: "action" as const, value: 1, condition: "While holding the rod" } }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Melt Check", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After casting purge contamination: on a 1, the rod melts into sludge (destroy it manually)",
        data: { roll: activityRoll({ formula: "1d20", name: "Melt Check" }) },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, PurgingRod.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
