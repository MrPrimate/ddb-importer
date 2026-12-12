import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * "The archon causes a corpse it can see within 30 feet of it to burst ... Each creature within 10
 * feet of the corpse when it bursts must succeed on a DC 16 Dexterity saving throw": the burst is
 * centred on the corpse, at the corpse's range, not an area around the archon.
 */
export default class ReturnToNyx extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const range = (/\bcorpse it can see within (\d+) feet of it\b/i).exec(this.text)?.[1];
    const radius = (/\bEach creature within (\d+) feet of the corpse\b/i).exec(this.text)?.[1];
    if (!range || !radius) return null;
    return {
      rangeValue: Number(range),
      rangeType: "ft",
      overrideRange: true,
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "sphere", size: radius, units: "ft" }),
        }),
      },
    };
  }

}
