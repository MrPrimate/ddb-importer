import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The Strength save only decides who is pulled toward the center. Every creature in the smaller
 * burst then takes the thunder damage, save or not, and saves against being stunned until the end
 * of its next turn.
 */
export default class ThunderousVortex extends _MonsterFeatureSupport {

  get burstSentence(): string {
    return this.sentences(this.text).find((s) => (/\btakes \d+ \(\d+d\d+\) \w+ damage and must succeed\b/i).test(s)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    return this.burstSentence ? { primaryOnly: true, removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.burstSentence;
    const radius = this.sentences(this.text)
      .map((s) => (/\bThen a burst of \w+ erupts in a (\d+)-foot-radius sphere\b/i).exec(s)?.[1])
      .find(Boolean);
    if (!sentence || !radius) return [];
    const extra = this.saveExtra("Thunder Burst", "ddbVortexBurst01", sentence, {
      onSave: "full",
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "sphere", size: radius }),
      activationOverride: specialActivation("Centered on the vortex, after the pull"),
    });
    if (!extra) return [];
    extra.overrides = { ...extra.overrides, noeffect: false };
    return [extra];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\bhave the stunned condition until the end of its next turn\b/i).test(this.burstSentence)) return [];
    return [{ name: "Status: Stunned", statuses: ["Stunned"], activityMatch: "Thunder Burst", options: { expiry: "targetEnd" } }];
  }

}
