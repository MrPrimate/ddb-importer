import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, rollPatch, spellSlotTarget } from "../../data/ActivityShapes";

export default class SongOfDefense extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "reaction",
      activationCondition: "You take damage whilst Bladesong is active",
      data: {
        roll: rollPatch({ formula: `5 * @scaling`, name: "Damage Reduction" }),
        consumption: activityConsumption({
          targets: [spellSlotTarget("1", "1", { scalingMode: "level" })],
          scaling: "9",
        }),
      },
    };
  }

}
