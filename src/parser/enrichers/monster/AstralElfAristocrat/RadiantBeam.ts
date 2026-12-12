import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/** "in a 5-foot-wide, 60-foot-long line": the parser reads no area from the width-first wording. */
export default class RadiantBeam extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const line = this.text.match(/\bin a (\d+)-foot-wide, (\d+)-foot-long line\b/i);
    if (!line) return null;
    return {
      rangeSelf: true,
      overrideTemplate: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          template: templatePatch({ type: "line", size: line[2], width: line[1], units: "ft" }),
        }),
      },
    };
  }

}
