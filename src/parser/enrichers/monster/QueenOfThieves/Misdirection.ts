import Teleport from "../Generic/Teleport";

/**
 * Misdirection: the reaction's teleport, and the Queen of Thieves is invisible for 1 minute or until
 * she attacks or casts a spell (DAE 1Attack and 1Spell, which midi-qol processes). The reaction's
 * "When she would take damage" opening is its trigger. The illusory double is by hand.
 */
export default class Misdirection extends Teleport {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    const trigger = (/^(When [^,.]+),/).exec(this.text)?.[1];
    if (!activity || !trigger) return activity;
    return { ...activity, activationCondition: trigger };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...super.effects,
      {
        name: `${this.key}: Invisible`,
        statuses: ["Invisible"],
        activityTypesMatch: ["teleport"],
        options: {
          durationSeconds: 60,
          description: "Invisible for 1 minute, or until she attacks or casts a spell.",
        },
        daeSpecialDurations: ["1Attack", "1Spell"],
      },
    ];
  }

}
