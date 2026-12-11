import OngoingDamage from "../Generic/OngoingDamage";

/**
 * A failed save charms the target for 1 minute; while charmed it can't take reactions, its speed is
 * halved, and it takes the psychic damage at the start of each of its turns rather than from the
 * save, which Ongoing Damage moves to its own activity.
 */
export default class PsionicCrown extends OngoingDamage {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bhave the charmed condition\b/i).test(this.text)) return super.effects;
    const C = OngoingDamage.ChangeHelper;
    const noReactions = (/\bcan't take reactions\b/i).test(this.text);
    return [
      {
        name: "Psionic Crown: Charmed",
        statuses: ["Charmed"],
        activityTypesMatch: ["save"],
        changes: (/\bspeed is halved\b/i).test(this.text) ? [C.movementMultiplierChange("0.5")] : [],
        midiChanges: noReactions ? [C.midiNoReactionsChange()] : [],
        ac5eChanges: noReactions ? [C.ac5eNoReactionsChange()] : [],
        options: {
          durationSeconds: this.seconds(this.text) ?? 60,
          description: "Charmed, with no reactions and half speed; the psychic damage comes at the start of each of its turns. A save at the end of each of its turns ends it.",
        },
      },
    ];
  }

}
