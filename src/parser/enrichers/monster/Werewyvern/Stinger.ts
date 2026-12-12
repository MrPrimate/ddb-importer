import RisesUnderControl from "../Generic/RisesUnderControl";

/**
 * "Hit: ... Poison damage, and the target has the Poisoned condition until the start of the
 * werewyvern's next turn. If the target is a Humanoid, it is subjected to the following effect.
 * Constitution Saving Throw ... Failure: The target is cursed": the hit poisons, so the Poisoned
 * effect links to the attack, and the save carries only the lycanthropy curse, as the other
 * lycanthropes' saves do.
 */
export default class Stinger extends RisesUnderControl {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bthe target has the Poisoned condition until the start of the werewyvern['’]s next turn\b/i).test(this.text)) return [];
    return [
      {
        name: "Status: Poisoned",
        statuses: ["Poisoned"],
        activityTypesMatch: ["attack"],
        options: { expiry: "sourceStart" },
      },
      ...((/\bFailure: The target is cursed\b/i).test(this.text)
        ? [{
          name: "Status: Cursed",
          statuses: ["Cursed"],
          activityTypesMatch: ["save"] as IDDBActivityType[],
          options: { expiry: null, durationSeconds: null },
        }]
        : []),
    ];
  }

}
