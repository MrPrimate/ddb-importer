import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * D&D Beyond Drops Pack Fighting (Fighting Style feat): +1 to the damage of a melee weapon attack or
 * Unarmed Strike when an ally that isn't Incapacitated is within 5 feet of the target, +2 when such
 * an ally also has the feat. With AC5e the +1 is automatic: `checkNearby` around the target counts
 * tokens with the attacker's own disposition (a number; `'different'` would also count a hostile
 * bystander beside a neutral target), the attacker too when it stands within 5 feet, and already
 * leaves out Incapacitated ones. Whether the ally has the feat is the player's call, so the second
 * +1 is an opt-in under the same condition. DDB's description activity is kept.
 */
export default class PackFighting extends Generic {

  static ALLY_NEARBY = "actionType.mwak && !!rollingActor.token && checkNearby(opponentId, rollingActor.token.document.disposition, 5, {count: (distance <= 5 ? 2 : 1)})";

  override get effects(): IDDBEffectHint[] {
    // DDB's same-name action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: "Pack Fighting",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`bonus=1; ${PackFighting.ALLY_NEARBY}`, 20, "flags.automated-conditions-5e.damage.bonus"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=1; optin; name=Pack Fighting (ally with the feat); description=An ally within 5 feet of the target also has Pack Fighting; ${PackFighting.ALLY_NEARBY}`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "+1 to the damage roll of a melee weapon attack or Unarmed Strike while an ally that doesn't have the Incapacitated condition is within 5 feet of the target, or +2 if such an ally also has this feat.",
        },
      },
    ];
  }

}
