import Generic from "../Generic";
import { rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class MagicAwareness extends Generic {

  // the DDB action builds the activity, so the feature's own parse adds none
  override get type(): IDDBActivityType | null {
    return this.isAction ? null : Generic.ACTIVITY_TYPES.NONE;
  }

  // senses any spell or magic item within 60 feet of you
  override get activity(): IDDBActivityData {
    return {
      data: {
        range: rangePatch({ units: "self", value: null, override: true }),
        target: targetPatch({
          type: "space",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "60", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
