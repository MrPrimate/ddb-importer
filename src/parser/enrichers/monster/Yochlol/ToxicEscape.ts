import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * The yochlol teleports up to 30 feet, then each creature within 5 feet of the space it arrives in
 * saves. The parser reads the 30-foot teleport as the area; the save's area is the 5 feet around the
 * yochlol once it has arrived.
 */
export default class ToxicEscape extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: rangePatch({ units: "self", value: null, special: "" }),
        target: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: "5" }),
      },
    };
  }

}
