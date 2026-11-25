import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The sparks light a 60-foot radius around the caster until the start of their next turn, as a
 * token light change. The Advantage on Perception checks to spot creatures hidden in shadows is for
 * anyone looking, so it stays text.
 */
export default class BrightSparks extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      overrideTarget: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bright Sparks",
        activityMatch: "Cast",
        options: {
          expiry: "sourceStart",
          description: "Bright blue light fills a 60-foot radius around you until the start of your next turn. Wisdom (Perception) checks to spot creatures hidden in shadows there have Advantage.",
        },
        tokenChanges: [
          DDBEnricherData.ChangeHelper.tokenChange("token.light.bright", "upgrade", 60),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.color", "override", "#4a7dff"),
          DDBEnricherData.ChangeHelper.tokenChange("token.light.alpha", "override", 0.25),
        ],
      },
    ];
  }

}
