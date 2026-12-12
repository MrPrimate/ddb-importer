import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "Any creature with an Intelligence of 4 or more that is within 30 feet of the dragon must succeed
 * on a DC 16 Wisdom saving throw or be charmed": every creature in an emanation around the dragon,
 * not one creature at range. The Intelligence floor is the GM's.
 */
export default class MalevolentPresence extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const radius = (/\bwithin (\d+) feet of the dragon must succeed\b/i).exec(this.text)?.[1];
    if (!radius) return null;
    return {
      targetType: "creature",
      rangeSelf: true,
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "radius", size: radius, units: "ft" }),
        }),
      },
    };
  }

}
