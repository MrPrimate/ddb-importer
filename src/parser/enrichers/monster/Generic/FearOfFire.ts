import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { descriptionPatch } from "../../data/ActivityShapes";

/**
 * Fear of Fire and Aversion to Fire: "If the golem takes fire damage, it has disadvantage on attack
 * rolls and ability checks until the end of its next turn." A Special utility applies the
 * Disadvantage to the creature itself when it takes the damage.
 */
export default class FearOfFire extends _MonsterFeatureSupport {
  get applies(): boolean {
    return (/Disadvantage on attack rolls and ability checks until the end of its next turn/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.applies ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return {
      name: this.key,
      targetSelf: true,
      noTemplate: true,
      data: { description: descriptionPatch({ value: `<p>${this.text}</p>` }) },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;

    return [
      {
        name: `${this.key}: Benefit`,
        changes: [C.ruleDisadvantageChange("attack"), C.ruleDisadvantageChange("check")],
        activityMatch: this.key,
        options: { expiry: "sourceEnd", description: this.text },
      },
    ];
  }
}
