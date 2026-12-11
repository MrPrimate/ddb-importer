import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save poisons the creature, and the larvae deal their Poison damage at the start of each
 * of its turns until it succeeds on a repeat save. The save itself deals nothing.
 */
export default class LarvalBurst extends OngoingDamage {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Larval Burst: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: {
          description: "Infested by larvae: poisoned, taking the Larval Burst's Poison damage at the start of each of its turns. It repeats the saving throw at the end of each of its turns, ending the effect on a success. Curing disease or removing the poisoned condition also ends it.",
        },
      },
    ];
  }

}
