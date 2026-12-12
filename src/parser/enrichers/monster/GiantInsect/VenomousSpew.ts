import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch } from "../../data/ActivityShapes";

export default class VenomousSpew extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "10" }),
        save: activitySave({
          ability: ["con"],
          calculation: "spellcasting",
        }),
      },
    };
  }

}
