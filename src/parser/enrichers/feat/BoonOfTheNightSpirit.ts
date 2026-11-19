import DDBEnricherData from "../data/DDBEnricherData";

export default class BoonOfTheNightSpirit extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shadowy Form",
      activationType: "special",
      activationCondition: "Within dim light or darkness",
      targetType: "self",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      { action: { name: "Merge with Shadows", type: "feat", rename: ["Merge with Shadows"] } },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const shadow = {
      name: "Shadowy Form",
      // Resistance to all damage except Psychic and Radiant
      changes: DDBEnricherData.allDamageTypes(["psychic", "radiant"]).map((element) =>
        DDBEnricherData.ChangeHelper.damageResistanceChange(element),
      ),
      activityMatch: "Shadowy Form",
    };
    const merge = {
      name: "Merge with Shadows: Invisible",
      statuses: ["Invisible"],
      options: {
        description: " The condition ends on you immediately after you take an action, a Bonus Action, or a Reaction.",
        durationSeconds: 6,
      },
      activityMatch: "Merge with Shadows",
    };
    return [shadow, merge];
  }

}
