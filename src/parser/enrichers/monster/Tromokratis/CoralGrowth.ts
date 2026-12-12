import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

const AC_ID = "ddbCoralGrowthAC";

/**
 * "Until the start of its next turn, Tromokratis and its hearts gain a +2 bonus to AC." The save
 * is the parser's; the bonus is Tromokratis's own, a self use beside it. The hearts are not
 * creatures of their own, so their AC is by hand.
 */
export default class CoralGrowth extends _MonsterFeatureSupport {

  get acBonus(): string | null {
    return (/\bUntil the start of its next turn, [^.]*?\bgains? a \+(\d+) bonus to AC\b/i).exec(this.text)?.[1] ?? null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.acBonus) return [];
    const activity = this.extra("AC Bonus", AC_ID, "utility", {
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "self", count: "1" }),
      rangeOverride: rangePatch({ units: "self" }),
      activationOverride: specialActivation("After using Coral Growth."),
    });
    // extra() keeps secondary rolls effect-free; this one carries the AC bonus
    activity.overrides = { ...activity.overrides, noeffect: false };
    return [activity];
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.acBonus;
    if (!bonus) return [];
    return [
      {
        name: `${this.key}: AC Bonus`,
        activityMatch: "AC Bonus",
        changes: [_MonsterFeatureSupport.ChangeHelper.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus")],
        options: { transfer: false, expiry: "sourceStart", description: "<p>The hearts gain the same bonus to AC.</p>" },
      },
    ];
  }

}
