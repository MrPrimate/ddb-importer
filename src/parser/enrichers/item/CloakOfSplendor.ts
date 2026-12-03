import { dropOwnUseCastFallbacks, finishOwnUseCasts, itemFeature, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cloak of Splendor (Book of Ebon Tides): once per day each, gripping its edges casts sunbeam (it ends
 * if you let go), and an action creates ten lights as bright as lanterns, each shedding sunlight in a
 * 20-foot radius, which a bonus action moves up to 60 feet (each within 30 feet of another and no more
 * than 100 feet from you).
 */
export default class CloakOfSplendor extends DDBEnricherData {

  static CASTS = [{
    spell: "Sunbeam",
    period: "day" as TLimitedUsePeriod,
    activation: { type: "action" as TActivationCost, value: 1, condition: "Grip the cloak's edges; letting go ends the spell" },
  }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Ten Lights", {
        activationType: "action",
        condition: "Ten lights, each shedding sunlight in a 20-foot radius; a bonus action moves any of them up to 60 feet (each within 30 feet of another, and one winks out beyond 100 feet of you)",
        period: "day",
        duration: { value: "", units: "spec", special: "Until a light winks out" },
      }),
      ...ownUseCastFallbacks(CloakOfSplendor.CASTS),
      ...ownUseCasts(this, CloakOfSplendor.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, CloakOfSplendor.CASTS);
    dropOwnUseCastFallbacks(this, CloakOfSplendor.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
