import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Valda's Spire Player Pack 2 Shock Trooper. Rapid Advance doubles your Speed during the first
 * round of each combat, an activity applying the doubled Speed for one round. First Strike is
 * DDB's action.
 */
export default class ShockTrooper extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Rapid Advance",
      activationType: "special",
      activationCondition: "The first round of each combat",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rapid Advance",
        activityMatch: "Rapid Advance",
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("2", 30)],
        // ends with the round rather than at this creature's next turn start
        options: { durationSeconds: null, expiry: "roundEnd", description: "Speed doubled during the first round of combat." },
      },
    ];
  }

}
