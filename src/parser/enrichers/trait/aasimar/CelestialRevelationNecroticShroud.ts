import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class CelestialRevelationNecroticShroud extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "enemy",
      data: {
        save: activitySave({
          ability: ["cha"],
          calculation: "cha",
        }),
      },
    };
  }

}
