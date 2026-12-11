import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityTurnTheUnholy extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Turn the Unholy",
      addItemConsume: true,
      targetType: "creature",
      activationCondition: "Each fiend or undead that see or hear you",
      rangeSelf: true,
      data: {
        save: activitySave({
          ability: ["wis"],
          calculation: "cha",
        }),
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "radius", size: "30", units: "ft" }),
          prompt: false,
        }),
      },
    };
  }


}
