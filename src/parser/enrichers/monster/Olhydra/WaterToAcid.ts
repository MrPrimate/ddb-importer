import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation, specialActivation } from "../../data/ActivityShapes";

/**
 * The legendary action only turns the body to acid until her next turn; the contact damage is rolled
 * when a creature touches or strikes her during that time, so it sits on a free damage activity. The
 * parser only builds its start-of-turn roll on a damage activity, so the grappled creatures' damage is
 * rebuilt beside it.
 */
export default class WaterToAcid extends _MonsterFeatureSupport {

  get contactSentence(): string | null {
    const match = (/[^.]*\bcomes into contact with [^.]+? takes \d+ \(\d+d\d+\) \w+ damage[^.]*\./i).exec(this.text);
    return match ? match[0].trim() : null;
  }

  get contactParts(): I5eDamagePart[] {
    const sentence = this.contactSentence;
    return sentence ? this.damageTokens(sentence).map((token) => token.part) : [];
  }

  get grappledSentence(): string | null {
    const match = (/[^.]*\bgrappled by [^.]+? takes \d+ \(\d+d\d+\) \w+ damage at the start of its turn\./i).exec(this.text);
    return match ? match[0].trim() : null;
  }

  override get type(): IDDBActivityType | null {
    return this.contactParts.length > 0 ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.contactParts.length === 0) return null;
    return { primaryOnly: true, removeDamageParts: true, targetType: "self", rangeSelf: true, noTemplate: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const damageParts = this.contactParts;
    if (damageParts.length === 0) return [];
    return [
      this.extra("Acid Contact", "ddbWaterAcidCnt1", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(this.contactSentence ?? ""),
      }),
      ...this.grappledActivities,
    ];
  }

  get grappledActivities(): IDDBAdditionalActivity[] {
    const sentence = this.grappledSentence;
    if (!sentence) return [];
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    return [
      this.extra("Ongoing Damage", "ddbWaterAcidGrp1", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: activityActivation({ type: "turnStart", condition: sentence }),
      }),
    ];
  }

}
