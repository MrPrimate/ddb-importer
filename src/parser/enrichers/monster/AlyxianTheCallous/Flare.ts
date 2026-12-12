import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/** The damage hits the chosen creature and every creature within 10 feet of it: an area on the target. */
export default class Flare extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const radius = this.text.match(/\bto it and creatures within (\d+) feet of it\b/i)?.[1];
    if (!radius) return null;
    return {
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ type: "radius", size: radius, units: "ft" }),
        }),
      },
    };
  }

}
