import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * Movement through creatures, each of which saves against a rider, that hurts the monster itself if
 * it stops inside an object or another creature ("If Beledros ends this move inside an object, she
 * takes 5 (1d10) force damage and is shunted to the nearest unoccupied space"). The parser puts that
 * damage on the creatures' save; it is a damage roll of its own against the monster. Texts with no
 * such sentence keep the parser's build.
 */
export default class EndsInsideDamage extends _MonsterFeatureSupport {

  get selfDamage(): { token: ReturnType<_MonsterFeatureSupport["damageTokens"]>[number]; sentence: string } | null {
    for (const token of this.damageTokens(this.text)) {
      const start = this.text.lastIndexOf(".", token.index) + 1;
      const end = this.text.indexOf(".", token.end);
      const sentence = this.text.slice(start, end < 0 ? undefined : end + 1).trim();
      if ((/\bends? (?:its turn|this move(?:ment)?) (?:inside an object|in another creature's space)\b/i).test(sentence)
        && (/\bis (?:shunted|pushed)\b/i).test(sentence)) {
        return { token, sentence };
      }
    }
    return null;
  }

  override get activity(): IDDBActivityData | null {
    const self = this.selfDamage;
    if (!self) return null;
    return {
      removeDamageParts: true,
      damageParts: this.damageTokens(this.text).filter((token) => token.index !== self.token.index).map((token) => token.part),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const self = this.selfDamage;
    if (!self) return [];
    return [
      this.extra("Ends Inside", "ddbEndsInsideDmg", "damage", {
        generateDamage: true,
        damageParts: [self.token.part],
        activationOverride: specialActivation(self.sentence),
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "self", count: "1" }),
        rangeOverride: rangePatch({ units: "self" }),
      }),
    ];
  }

}
