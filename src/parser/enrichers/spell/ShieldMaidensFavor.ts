import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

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
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "The target of the triggering attack" }, template: {} },
        roll: activityRoll({ formula: "(1 + @scaling.increase)d10 + @mod", name: "Damage Reduction" }),
      },
    };
  }

}
