import Teleport from "../Generic/Teleport";

/**
 * The seeker turns invisible and teleports up to 30 feet, staying invisible until the start of its
 * next turn or until it makes an attack roll (DAE 1Attack, processed by midi-qol).
 */
export default class VeilWalk extends Teleport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bturns invisible\b/i).test(this.text)) return super.effects;
    return [
      ...super.effects,
      {
        name: "Veil Walk: Invisible",
        statuses: ["Invisible"],
        activityTypesMatch: ["teleport"],
        options: {
          expiry: "targetStart",
          description: "Invisible, with its gear, until the start of its next turn or until it makes an attack roll.",
        },
        daeSpecialDurations: ["1Attack"],
      },
    ];
  }

}
