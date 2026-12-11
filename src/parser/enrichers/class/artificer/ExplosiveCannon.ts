import Generic from "../Generic";
import { targetPatch } from "../../data/ActivityShapes";

export default class ExplosiveCannon extends Generic {

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      data: {
        range: {
          value: 60,
        },
        target: targetPatch({
          template: { size: "20" },
        }),
      },
    };
  }

}
