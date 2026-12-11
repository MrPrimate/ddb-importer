import Generic from "../Generic";
import { consumptionPatch, itemUsesTarget } from "../../data/ActivityShapes";

/** Crimson Sorcery: 5 sorcery points restore Sanguine Feast's long-rest use. */
export default class RestoreSanguineFeast extends Generic {

  override get activity(): IDDBActivityData {
    return {
      activationType: "none",
      data: {
        consumption: consumptionPatch({
          targets: [itemUsesTarget("-1"), itemUsesTarget("5", "feat:sorcery-points")],
          scaling: false,
        }),
      },
    };
  }

}
