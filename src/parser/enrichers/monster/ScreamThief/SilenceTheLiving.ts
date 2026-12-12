import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch } from "../../data/ActivityShapes";

/**
 * Silence the Living: DDB prints the save as "a DC13 Wisdom saving throw", which the parser does
 * not read, so the psychic damage and the Frightened condition landed on a plain damage roll. It is
 * the Wisdom save it describes, half damage and no condition on a success. Being unable to make a
 * sound and the Humanoid-only target are by hand.
 */
export default class SilenceTheLiving extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        save: activitySave({ ability: ["wis"], dc: 13 }),
        damage: damagePatch({ onSave: "half" }),
        target: targetPatch({ type: "creature", count: "1" }),
      },
    };
  }

}
