import Teleport from "../Generic/Teleport";

/**
 * After taking damage the high fae teleports and has the invisible condition until the end of its
 * next turn, which rides on the teleport.
 */
export default class CapriciousStep extends Teleport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bhas the invisible condition and teleports\b/i).test(this.text)) return super.effects;
    return [
      ...super.effects,
      {
        name: "Capricious Step: Invisible",
        activityTypesMatch: ["teleport"],
        statuses: ["Invisible"],
        options: { expiry: "sourceEnd", description: "Invisible until the end of its next turn." },
      },
    ];
  }

}
