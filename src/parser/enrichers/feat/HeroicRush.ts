import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Heroic Rush. Triumphant Boost: scoring a Critical Hit gives +10 feet Speed and (with
 * AC5e) Advantage on attack rolls until the end of your next turn. Victorious Inspiration is DDB's
 * action.
 */
export default class HeroicRush extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Triumphant Boost",
      activationType: "special",
      activationCondition: "You score a Critical Hit",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Triumphant Boost",
        activityMatch: "Triumphant Boost",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("10", 20, "system.attributes.movement.speeds.walk")],
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("1", 20, "flags.automated-conditions-5e.attack.advantage")],
        options: { expiry: "sourceEnd", description: "+10 feet Speed and Advantage on attack rolls until the end of your next turn." },
      },
    ];
  }

}
