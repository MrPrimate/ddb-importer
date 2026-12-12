import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * A rider on a hit, used after the hit lands (special activation): the extra damage lands with
 * the hit, whatever the save, and the Strength save only decides the restraint. The parser puts
 * the damage on the save, so the save keeps only the restraint and the damage is its own roll.
 */
export default class BrambleShot extends _MonsterFeatureSupport {

  static TRIGGER = "The ranged weapon hit this shot is used on";

  get damageSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bThe attack deals an extra \d+ \(\d+d\d+/i).test(sentence)) ?? "";
  }

  get damageParts(): I5eDamagePart[] {
    // the sentence also holds the save, so only the clause before it is the extra damage
    return this.damageTokens(this.damageSentence.split(/, and the target must\b/i)[0]).map((token) => token.part);
  }

  override get activity(): IDDBActivityData | null {
    if (this.damageParts.length === 0) return null;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      activationType: "special",
      activationCondition: BrambleShot.TRIGGER,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.damageParts;
    if (damageParts.length === 0) return [];
    return [
      this.extra("Bramble Damage", "ddbBrambleShotDm", "damage", {
        generateDamage: true,
        damageParts,
        allowCritical: true,
        activationOverride: specialActivation(BrambleShot.TRIGGER),
      }),
    ];
  }

}
