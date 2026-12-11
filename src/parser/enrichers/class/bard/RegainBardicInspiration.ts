import DDBEnricherData from "../../data/DDBEnricherData";
import { spellSlotTarget } from "../../data/ActivityShapes";

export default class RegainBardicInspiration extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      itemConsumeValue: "-1",
      activationType: "special",
      addConsumptionScalingMax: "9",
      additionalConsumptionTargets: [
        spellSlotTarget("1", "1", { scalingMode: "level" }),
      ],
      data: {
        name: "Regain via Spell Slot",
      },
    };
  }
}
