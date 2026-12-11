import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save poisons the target for its duration, and while poisoned this way it takes the
 * Poison damage at the start of each of its turns until it succeeds on a repeat save. The save
 * itself deals nothing.
 */
export default class WitherBurst extends OngoingDamage {

  override get effects(): IDDBEffectHint[] {
    if (!this.split) return [];
    return [
      {
        name: "Wither Burst: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Poisoned, taking Wither Burst's Poison damage at the start of each of its turns. It repeats the saving throw at the end of each of its turns, ending the effect on a success.",
        },
      },
    ];
  }

}
