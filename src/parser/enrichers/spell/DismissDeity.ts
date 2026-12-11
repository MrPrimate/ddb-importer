import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/** DDB sent the cast with no target: one Bloodied Mythos or Deity creature the caster can see. */
export default class DismissDeity extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A Bloodied Mythos or Deity creature you can see",
          override: true,
        }),
      },
    };
  }

}
