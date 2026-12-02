import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, ownUseCasts } from "./_ItemActivities";

/**
 * Wayfarer's Boots (Bigby Presents: Glory of the Giants): +10 feet walking speed and Advantage on
 * Survival checks (DDB's). Invoking the runes casts expeditious retreat once per dawn.
 */
export default class WayfarersBoots extends DDBEnricherData {

  static CASTS = [{ spell: "Expeditious Retreat" }];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, WayfarersBoots.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, WayfarersBoots.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
