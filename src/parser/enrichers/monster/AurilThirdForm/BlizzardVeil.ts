import { activityDuration, targetPatch, templatePatch } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Auril creates a magical blizzard in a 30-foot-radius sphere centered on herself ... the sphere
 * moves with Auril ... or until her concentration is broken": an emanation that follows her, held
 * by concentration with no fixed time.
 */
export default class BlizzardVeil extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bin a (\d+)-foot-radius sphere centered on (?:herself|himself|itself)\b/i).exec(this.text)?.[1] ?? null;
  }

  get follows(): boolean {
    return (/\bthe sphere moves with\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius || !this.follows) return null;
    const concentration = (/\bconcentration is broken\b/i).test(this.text);
    return {
      rangeSelf: true,
      overrideTemplate: true,
      data: {
        target: targetPatch({ template: templatePatch({ type: "radius", size: radius, units: "ft" }) }),
        ...(concentration
          ? { duration: activityDuration({ units: "spec", special: "Until she drops to 0 hit points in this form or ends it", concentration: true }) }
          : {}),
      },
    };
  }

}
