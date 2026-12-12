import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Lorinda shape-shifts into Mother ... for 8 hours. ... When Lorinda reverts to her true form, each
 * creature in a 30-foot Emanation ... Failure: The target has the Frightened condition for 1
 * minute": the parser built the reversion's save as the bonus action, spending the use, and gave
 * the Frightened the transformation's 8 hours. The bonus action spends the use and shape-shifts;
 * the save is a special use when she reverts, with the minute. Reverting at 50 Hit Points or fewer
 * is by hand.
 */
export default class MothersVisage extends _MonsterFeatureSupport {

  get revertMinutes(): number | null {
    const minutes = this.text.match(/\breverts to her true form\b[\s\S]*?\bFailure: The target has the Frightened condition for (\d+) minutes?\b/i)?.[1];
    return minutes ? Number(minutes) : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.revertMinutes) return null;
    return {
      name: "Revert to True Form",
      activationType: "special",
      activationCondition: "Lorinda reverts to her true form",
      noConsumeTargets: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.revertMinutes) return [];
    return [
      {
        init: { name: "Mother's Visage", type: "utility" },
        overrides: {
          type: "utility",
          addItemConsume: true,
          activationType: "bonus",
          targetType: "self",
          rangeSelf: true,
          noTemplate: true,
          noeffect: true,
        },
      },
    ];
  }

  /** the parser's Frightened (with its Disadvantage on saves) keeps its changes and takes the minute */
  override async cleanup(): Promise<void> {
    const minutes = this.revertMinutes;
    if (!minutes) return;
    for (const effect of (this.document.effects ?? []) as I5eEffectData[]) {
      if (!(effect.statuses ?? []).includes("frightened")) continue;
      effect.duration = { ...effect.duration, value: minutes * 60, units: "seconds" };
    }
  }

}
