import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityRoll, targetPatch } from "../data/ActivityShapes";

/**
 * World of Warcraft (Evoker): the target reduces the damage it takes by 4d8, then loses 1d8 Hit
 * Points at the end of each of its turns until it has lost a separate 4d8 in total. DDB lists both
 * as damage of type "all", which dnd5e cannot apply, so both are rolls the table resolves.
 */
export default class TimeDilation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dilate Time",
      data: {
        roll: activityRoll({ formula: "4d8", name: "Damage Reduced" }),
        target: targetPatch({ type: "creature", count: "1", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Delayed Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "special", value: null, condition: "Once, to set the total Hit Points the target will lose" },
        target: null,
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "4d8", name: "Total Hit Points to Lose" }),
        },
      }),
      slotFreeActivity({
        name: "End of Turn Loss",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "special", value: null, condition: "At the end of each of the target's turns, until the total is lost" },
        target: null,
        build: {
          generateRoll: true,
          rollOverride: activityRoll({ formula: "1d8", name: "Hit Points Lost" }),
        },
      }),
    ];
  }

}
