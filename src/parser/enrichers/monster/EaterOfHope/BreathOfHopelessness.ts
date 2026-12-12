import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * "On a failed save, the target takes 26 (4d12) necrotic damage and is cursed for 1 minute. While
 * cursed in this way, the target takes an extra 6 (1d12) necrotic damage whenever the eater of hope
 * hits it with an attack." The save rolls only its own damage; the curse's extra damage is a roll
 * of its own for each hit on a cursed target.
 */
export default class BreathOfHopelessness extends _MonsterFeatureSupport {

  /** The sentence giving the cursed target its extra damage on a hit. */
  get curseSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bwhile cursed\b[^.]*\bextra\b[^.]*\bwhenever\b[^.]*\bhits it\b/i).test(sentence)
      && this.damageTokens(sentence).length > 0) ?? null;
  }

  get saveSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bon a failed save\b/i).test(sentence) && this.damageTokens(sentence).length > 0) ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const save = this.saveSentence;
    if (!this.curseSentence || !save) return null;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      damageParts: this.damageTokens(save).map((token) => token.part),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const curse = this.curseSentence;
    if (!curse || !this.activity) return [];
    return [
      this.extra("Cursed Damage", "ddbHopelessCurse", "damage", {
        generateDamage: true,
        damageParts: this.damageTokens(curse).map((token) => token.part),
        activationOverride: specialActivation("The eater of hope hits a target cursed by its breath with an attack."),
      }),
    ];
  }

}
