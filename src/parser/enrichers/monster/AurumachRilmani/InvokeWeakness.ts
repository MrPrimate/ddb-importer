import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The save only curses the target. The extra damage lands on the aurumach's next hit against the
 * cursed target, so it is its own damage activity rather than part of the save.
 */
export default class InvokeWeakness extends _MonsterFeatureSupport {

  get hitSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bThe next time the [\w ]+? hits the cursed target\b/i).test(sentence)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    return this.hitSentence ? { primaryOnly: true, removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.damageTokens(this.hitSentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    const attack = (/\bwith an? ([\w ]+?) attack\b/i).exec(this.hitSentence)?.[1];
    return [
      this.extra("Cursed Hit Damage", "ddbInvokeWeakHit", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(
          `The next hit against the cursed target${attack ? ` with a ${attack} attack` : ""}`,
        ),
      }),
    ];
  }

}
