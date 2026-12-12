import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { activityDuration, activityTarget, activityTemplate, selfRange } from "../../data/ActivityShapes";

/**
 * An aura the monster switches on that "fills a 10-foot-radius sphere centered on itself", "moves
 * with" it and "lasts for 1 minute": an emanation on the monster's token for the duration, whose
 * native behavior applies the subclass's effect to the monster and its allies inside it. The
 * parser's activation and uses stay. Ending it early (incapacitated, or another bonus action) is by
 * hand, and "creatures of its choice" are the monster's allies.
 */
export default abstract class _ActivatedAllyAura extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bfills a (\d+)-foot-radius sphere centered on itself\b/i).exec(this.text)?.[1] ?? null;
  }

  get minutes(): string | null {
    return (/\bThe aura moves with [\w ]+? and lasts for (\d+) minutes?\b/i).exec(this.text)?.[1] ?? null;
  }

  /** Whether the text grants the subclass's benefit. */
  abstract get grantsBenefit(): boolean;

  /** The effect the aura gives the creatures inside it, without its name. */
  abstract get auraEffect(): Omit<IDDBEffectHint, "name">;

  get isAura(): boolean {
    return this.radius !== null && this.minutes !== null && this.grantsBenefit;
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!this.isAura || !radius) return null;
    return {
      targetType: "ally",
      data: {
        duration: activityDuration({ units: "minute", value: this.minutes ?? "1" }),
        range: selfRange(),
        target: activityTarget({ type: "ally", template: activityTemplate({ count: "1", type: "radius", size: radius, units: "ft" }) }),
        behaviors: [_MonsterFeatureSupport.BehaviorHelper.applyEffect({ effects: this.key })],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAura) return [];
    return [{ ...this.auraEffect, name: this.key, standalone: true }];
  }

}
