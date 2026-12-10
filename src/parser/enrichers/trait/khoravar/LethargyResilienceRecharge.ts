import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch } from "../../data/ActivityShapes";

export default class LethargyResilienceRecharge extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        roll: rollPatch({ formula: "1d4", name: "Days till Recharge" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: {
            max: 1,
            spent: 0,
            recovery: [],
          },
        },
      },
    };
  }

}
