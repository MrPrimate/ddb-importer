import Teleport from "../Generic/Teleport";

/**
 * The creature turns invisible and teleports, staying invisible until the start of its next turn or
 * until it makes an attack roll (DAE 1Attack) or deals damage by any means, a save included (DAE
 * DamageDealt), as its text says; midi-qol processes those DAE tags.
 */
export default class VeilWalk extends Teleport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bturns invisible\b|\bhas the invisible condition\b/i).test(this.text)) return super.effects;
    const onDamage = (/\bafter it deals damage\b/i).test(this.text);
    return [
      ...super.effects,
      {
        name: `${this.key}: Invisible`,
        statuses: ["Invisible"],
        activityTypesMatch: ["teleport"],
        options: {
          expiry: "targetStart",
          description: `Invisible, with its gear, until the start of its next turn or until it ${onDamage ? "deals damage" : "makes an attack roll"}.`,
        },
        daeSpecialDurations: [onDamage ? "DamageDealt" : "1Attack"],
      },
    ];
  }

}
