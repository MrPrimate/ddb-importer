import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class FerociousCharger extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "vs Prone",
      data: {
        save: activitySave({
          ability: ["str"],
          calculation: "str",
        }),
      },
    };
  }

}
