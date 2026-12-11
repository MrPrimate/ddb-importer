import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The Warlord Class (KibblesTasty). A Wisdom save or Frightened for the duration, repeated at the end
 * of each of the target's turns; one more target per slot level above 1st (the Dreadlord's
 * Supernatural Dread casts it at the level of the Leadership Dice spent).
 */
export default class Frighten extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "creature",
          count: "1 + @scaling.increase",
          choice: false,
          special: "",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [repeatSave("wis", "At the end of each of the target's turns")];
  }

}
