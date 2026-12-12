import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * A touch whose save decides between two outcomes: a failure drops the target to 0 hit points, a
 * success deals the printed damage. The parser rolls that damage on the hit and on the save, which
 * would apply it on a failure too, so the hit and the save keep no damage and the success damage is
 * an activity of its own. The drop to 0 hit points on a failure is the GM's.
 */
export default class QuiveringPalm extends _MonsterFeatureSupport {

  get successSentence(): string | null {
    if (!(/\bOn a failed save, the target is reduced to 0 hit points\./i).test(this.text)) return null;
    return (/\bOn a successful save, the target takes \d+ \(\d+d\d+\) \w+ damage\./i).exec(this.text)?.[0] ?? null;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.successSentence;
    if (!sentence) return [];
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    return [
      this.extra("Damage on a Successful Save", "ddbQuiverPalmSuc", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(sentence),
        // the touch's own reach
        rangeOverride: rangePatch({ units: "ft", value: "5" }),
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    if (!this.successSentence) return;
    for (const activity of this.activities) {
      if (["attack", "save"].includes(activity.type ?? "") && activity.damage) {
        activity.damage = { ...activity.damage, parts: [] };
      }
    }
  }

}
