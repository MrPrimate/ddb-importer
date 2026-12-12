import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * Absorbing lightning charges the golem until the end of its next turn: its weapon hits deal extra
 * lightning damage, and a creature touching it or hitting it in melee from within 5 feet takes
 * lightning damage. The parser puts both rolls on one damage activity with a 5 ft area, so each is
 * its own roll on one creature. Tracking the charged turn is by hand.
 */
export default class ConductiveBody extends _MonsterFeatureSupport {

  get weaponSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bits weapon attacks deal an extra \d+ \(\d+d\d+\)/i).test(sentence)) ?? "";
  }

  get touchSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bany creature that touches it or hits it with a melee attack\b/i).test(sentence)) ?? "";
  }

  get touchParts(): I5eDamagePart[] {
    return this.damageTokens(this.touchSentence).map((token) => token.part);
  }

  override get activity(): IDDBActivityData | null {
    const parts = this.touchParts;
    if (parts.length === 0) return null;
    return {
      name: "Charged Retaliation",
      primaryOnly: true,
      removeDamageParts: true,
      damageParts: parts,
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
      activationType: "special",
      activationCondition: "While charged, a creature touches the golem or hits it with a melee attack from within 5 feet",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.damageTokens(this.weaponSentence).map((token) => token.part);
    if (this.touchParts.length === 0 || damageParts.length === 0) return [];
    return [
      this.extra("Charged Weapon Damage", "ddbConductiveWpn", "damage", {
        generateDamage: true,
        damageParts,
        allowCritical: true,
        activationOverride: specialActivation("A weapon hit while charged, until the end of the golem's next turn"),
      }),
    ];
  }

}
