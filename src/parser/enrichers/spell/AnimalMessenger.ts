import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave } from "../data/ActivityShapes";

export default class AnimalMessenger extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        save: activitySave({
          ability: ["cha"],
          calculation: "spellcasting",
        }),
      },
    };
  }

}
