// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch } from "../../data/ActivityShapes";

export default class Bite extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.ATTACK : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "Start of each of your turn",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        save: activitySave({
          ability: ["dex"],
          calculation: "spellcasting",
        }),
      },
    };
  }

}
