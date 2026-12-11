import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, targetPatch } from "../data/ActivityShapes";

/**
 * The reaction reduces the triggering attack's damage by 1d10 plus the spellcasting modifier, 1d10
 * more per slot level above 1st. DDB made that a damage roll of every type; it is a utility roll
 * of the reduction, with the extra dice read from the slot.
 */
export default class ShieldMaidensFavor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The target of the triggering attack",
          override: true,
        }),
        roll: activityRoll({ formula: "(1 + @scaling.increase)d10 + @mod", name: "Damage Reduction" }),
      },
    };
  }

}
