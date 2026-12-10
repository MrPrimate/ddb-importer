import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The nereid turns invisible as a bonus action while immersed; the invisibility lasts until it
 * leaves the water, ends it as another bonus action, or dies, all of which are the GM's to track,
 * so the parser's bonus action applies an Invisible effect with no duration.
 */
export default class AquaticInvisibility extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bcan make itself invisible as a bonus action\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.applies ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return {
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "While immersed in water",
      data: { duration: { value: "", units: "perm" } },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    return [
      {
        name: this.key,
        statuses: ["Invisible"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: "Invisible until the nereid leaves the water, ends the invisibility as a bonus action, or dies.",
        },
      },
    ];
  }

}
