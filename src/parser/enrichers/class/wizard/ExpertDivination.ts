import DDBEnricherData from "../../data/DDBEnricherData";
import { spellSlotTarget } from "../../data/ActivityShapes";

export default class ExpertDivination extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Regain Spell Slot",
      targetType: "self",
      noConsumeTargets: true,
      addConsumptionScalingMax: "5",
      additionalConsumptionTargets: [
        spellSlotTarget("1", "-1", { scalingMode: "level" }),
      ],
    };
  }
}
