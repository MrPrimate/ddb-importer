import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Retractable Shield (Grim Hollow): worn as a bracer, it gives its +2 AC only while extended (equip
 * it to extend it, unequip to retract). As a Reaction to an attack hitting you, extending it adds
 * your Proficiency Bonus to your AC against that attack; turning the hit into a miss allows one melee
 * attack against the attacker, and the shield stays extended until the start of your next turn.
 */
export default class RetractableShield extends DDBEnricherData {

  static EXTEND = "Extend the Shield";

  override get activity(): IDDBActivityData {
    return {
      name: RetractableShield.EXTEND,
      activationType: "reaction",
      activationCondition: "An attack hits you. Equip the shield (extended) until the start of your next turn; if the attack now misses, you can make one melee attack with a weapon or an Unarmed Strike against the attacker if it is within your reach",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: { value: "", units: "spec", special: "Against the triggering attack", override: true },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Retractable Shield: Extended",
        activityMatch: RetractableShield.EXTEND,
        options: {
          transfer: false,
          durationSeconds: null,
          // the reaction falls on the attacker's turn: the bonus ends with it, or delete it once the
          // attack is resolved
          expiry: "turnEnd",
          description: "Your Proficiency Bonus is added to your AC against the triggering attack; delete this once the attack is resolved.",
        },
        changes: [DDBEnricherData.ChangeHelper.signedAddChange("@prof", 20, "system.attributes.ac.bonus")],
      },
    ];
  }

}
