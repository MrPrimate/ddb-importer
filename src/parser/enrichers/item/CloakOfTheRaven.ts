import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, dropOwnUseCastFallbacks, finishOwnUseCasts, itemFeature, ownUseCastFallbacks } from "./_ItemActivities";

/**
 * Cloak of the Raven (Book of Ebon Tides): Advantage on Perception checks (DDB's modifier). In dim
 * light or sunlight, gripping its edges with both hands gives a flying speed of 30 feet, lost when you
 * let go or leave such light (DDB's modifier made it permanent, so it moves into Raven Flight). Once
 * per dawn, in dim light or sunlight, you can cast daylight as a readied action and carry it into
 * darkness (the cast is DDB's item spell or the one read from the description).
 */
export default class CloakOfTheRaven extends DDBEnricherData {

  static FLIGHT = "Raven Flight";

  static CASTS = [{
    spell: "Daylight",
    activation: { type: "action" as TActivationCost, value: 1, condition: "In dim light or sunlight, cast as a readied action; you can then carry the light into darkness" },
  }];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(CloakOfTheRaven.FLIGHT, {
        condition: "In dim light or sunlight, grip the cloak's edges with both hands; you lose the speed if you let go or are no longer in dim light or sunlight",
        duration: { value: "", units: "spec", special: "While you grip the cloak in dim light or sunlight" },
        effects: true,
      }),
      ...ownUseCastFallbacks(CloakOfTheRaven.CASTS),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Cloak of the Raven: Raven Flight",
        activityMatch: CloakOfTheRaven.FLIGHT,
        options: { transfer: false, description: "A flying speed of 30 feet while you grip the cloak's edges in dim light or sunlight." },
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly")],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, CloakOfTheRaven.CASTS);
    dropOwnUseCastFallbacks(this, CloakOfTheRaven.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.movement.speeds.fly"]);
      },
    };
  }

}
