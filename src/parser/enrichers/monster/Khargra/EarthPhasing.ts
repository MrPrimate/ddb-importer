import { rangePatch, specialActivation, specialDuration, targetPatch, templatePatch } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Until the end of its next turn, the khargra can fly through nonmagical earth and stone ... if it
 * remains within earth or stone when this ability ends, it takes 14 (4d6) force damage": the action
 * deals nothing, so it is a utility, and the damage is an activity of its own for when the ability
 * ends inside the stone.
 */
export default class EarthPhasing extends _MonsterFeatureSupport {

  get endDamage(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/\bwhen this ability ends\b/i).test(s));
    return sentence ? this.damageTokens(sentence).map((token) => token.part) : [];
  }

  override get type(): IDDBActivityType | null {
    return this.endDamage.length > 0 ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.endDamage.length === 0) return null;
    const until = (/^until the end of its next turn\b/i).test(this.text);
    return {
      name: "Phase",
      targetType: "self",
      removeDamageParts: true,
      ...(until ? { data: { duration: specialDuration("Until the end of its next turn") } } : {}),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const parts = this.endDamage;
    if (parts.length === 0) return [];
    return [
      this.extra("Ends Within Stone", "earthPhasingEnd1", "damage", {
        generateDamage: true,
        damageParts: parts,
        activationOverride: specialActivation("When the ability ends while the khargra is within earth or stone"),
        targetOverride: targetPatch({ type: "self", count: "1", choice: false, template: templatePatch({ type: "" }) }),
        rangeOverride: rangePatch({ units: "self" }),
      }),
    ];
  }

}
