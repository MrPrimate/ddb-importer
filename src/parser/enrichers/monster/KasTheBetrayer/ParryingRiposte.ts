import Parry from "../Generic/Parry";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Parry's AC bonus, then a Vengeful Sword attack against the attacker (made with that weapon) whose
 * hit deals extra slashing damage: the extra is its own roll.
 */
export default class ParryingRiposte extends Parry {

  get riposteParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/^On a hit, the target takes an additional \d+ \(\d+d\d+\)/i).test(s)) ?? "";
    return this.damageTokens(sentence).map((token) => token.part);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.riposteParts;
    if (!this.benefit || damageParts.length === 0) return [];
    return [
      this.extra("Riposte Damage", "ddbParryRiposteD", "damage", {
        generateDamage: true,
        damageParts,
        // extra damage on the sword's hit doubles on its critical hit like the hit's own dice
        allowCritical: true,
        activationOverride: specialActivation("On a hit with the riposte's Vengeful Sword attack"),
      }),
    ];
  }

}
