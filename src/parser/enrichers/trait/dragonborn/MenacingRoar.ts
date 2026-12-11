import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class MenacingRoar extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        save: activitySave({
          ability: ["wis"],
          calculation: "con",
        }),
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" }),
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
          expiry: "sourceEnd",
          description: "Frightened until the end of your next turn.",
        },
      },
    ];
  }

}
