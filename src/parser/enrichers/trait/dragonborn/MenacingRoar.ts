import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class MenacingRoar extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        save: {
          ability: ["wis"],
          dc: {
            calculation: "con",
            formula: "",
          },
        },
        range: rangePatch({ units: "self" }),
        target: {
          affects: {
            type: "creature",
            choice: true,
          },
          template: {
            type: "radius",
            size: "10",
            units: "ft",
            count: "",
            contiguous: false,
            width: "",
            height: "",
          },
        },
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
