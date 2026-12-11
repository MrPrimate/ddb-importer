import DDBEnricherData from "../../data/DDBEnricherData";
import { savePatch } from "../../data/ActivityShapes";

export default class AmongTheDead extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      data: {
        save: savePatch({
          ability: ["wis"],
          calculation: "spellcasting",
        }),
      },
    };
  }

}
