import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { targetPatch } from "../../data/ActivityShapes";

/**
 * A demon lord's or archdevil's "Cultists of ..." block lists traits its cultists can gain; it is not
 * an action of the stat block's own. Its activity is a description only: no lair activation, area,
 * save or damage read from the cultists' traits.
 */
export default class CultBenefits extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      removeDamageParts: true,
      noTemplate: true,
      rangeSelf: true,
      overrideTarget: true,
      data: { target: targetPatch({ type: "", count: "", choice: false }) },
      noeffect: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

}
