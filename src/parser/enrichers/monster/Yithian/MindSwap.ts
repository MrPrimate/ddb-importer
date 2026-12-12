import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "the target has the Incapacitated condition and loses control of its body ... The possession lasts
 * until the body drops to 0 Hit Points or the yithian leaves as a Bonus Action. When the possession
 * ends ... The target is Stunned for 1 minute": the parser gave the Incapacitated the Stunned's
 * minute. The Incapacitated lasts until the possession ends, removed by hand, and a special use
 * applies the minute's Stunned when it does. Hiding the yithian and the swapped statistics are by
 * hand.
 */
export default class MindSwap extends _MonsterFeatureSupport {

  get stunMinutes(): number | null {
    const minutes = this.text.match(/\bWhen the possession ends\b[^.]*\.[^.]*?\bThe target is Stunned for (\d+) minutes?\b/i)?.[1];
    return minutes ? Number(minutes) : null;
  }

  override get clearAutoEffects(): boolean {
    return this.stunMinutes !== null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.stunMinutes) return [];
    return [
      {
        init: { name: "Possession Ends", type: "utility" },
        overrides: {
          type: "utility",
          activationType: "special",
          activationCondition: "The possession ends",
          noConsumeTargets: true,
          targetType: "creature",
          noTemplate: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const minutes = this.stunMinutes;
    if (!minutes) return [];
    return [
      {
        name: `${this.key}: Possessed`,
        statuses: ["Incapacitated"],
        activityTypesMatch: ["save"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: "Possessed by the yithian, which controls the body, until the body drops to 0 Hit Points or the yithian leaves as a Bonus Action. Remove it by hand when the possession ends.",
        },
      },
      {
        name: `${this.key}: Stunned`,
        statuses: ["Stunned"],
        activityMatch: "Possession Ends",
        options: { durationSeconds: minutes * 60 },
      },
    ];
  }

}
