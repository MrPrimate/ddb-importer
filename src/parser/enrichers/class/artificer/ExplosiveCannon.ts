import Generic from "../Generic";
import { rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ExplosiveCannon extends Generic {

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      data: {
        range: rangePatch({ value: 60 }),
        target: targetPatch({
          template: templatePatch({ size: "20" }),
        }),
      },
    };
  }

}
