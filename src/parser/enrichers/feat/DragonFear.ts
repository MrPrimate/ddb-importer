import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class DragonFear extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Roar",
      targetType: "creature",
      activationType: "action",
      activationCondition: "Expend a use of your Breath Weapon to roar",
      addItemConsume: true,
      itemConsumeTargetName: "Breath Weapon",
      data: {
        save: activitySave({
          ability: ["wis"],
          calculation: "cha",
        }),
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" }),
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frightened",
        statuses: ["Frightened"],
        options: {
          durationSeconds: 60,
        },
      },
    ];
  }

}
