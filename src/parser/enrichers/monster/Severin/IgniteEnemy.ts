import OngoingDamage from "../Generic/OngoingDamage";

/**
 * Fire damage Severin deals while wearing the mask sets the target alight: the trait fires on that
 * hit, not on a turn of its own, and Ongoing Damage carries the burning target's turn-start damage.
 * The 2014 fire is not the Burning condition, so the mark on the target is a described effect with
 * no status. Putting the fire out is by hand.
 */
export default class IgniteEnemy extends OngoingDamage {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    return activity ? { ...activity, activationType: "special", rangeType: "any", rangeValue: null } : null;
  }

  override get effects(): IDDBEffectHint[] {
    const split = this.split;
    if (!split) return super.effects;
    return [
      ...super.effects,
      {
        name: "Ignite Enemy: On Fire",
        activityTypesMatch: ["utility"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: `${split.condition}. A creature within reach can use an action to put the fire out.`,
        },
      },
    ];
  }

}
