import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * When she takes damage, Skylla turns invisible and teleports up to 60 feet. The invisibility lasts
 * until the start of her next turn, or until she attacks or casts a spell. The staff charges it
 * spends are not on the stat block.
 */
export default class EldritchEscape extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const distance = this.text.match(/up to (\d+) feet/i)?.[1];
    if (!distance) return [];
    return [
      this.extra("Teleport", "ddbEldritchTelep", "teleport", {
        rangeOverride: { override: true, value: distance, units: "ft", special: "" },
        targetOverride: { prompt: false, affects: { count: "1", type: "self" }, template: {} },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eldritch Escape: Invisible",
        statuses: ["Invisible"],
        activityTypesMatch: ["utility"],
        options: { expiry: "turnStart" },
        daeSpecialDurations: ["1Attack", "1Spell"],
      },
    ];
  }

}
