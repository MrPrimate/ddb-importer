import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class HourOfReaping extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        save: activitySave({
          ability: ["wis"],
          calculation: "wis",
        }),
      },
    };
  }

}
