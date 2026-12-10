import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class InvigoratingFeast extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.HEAL : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      targetType: "creature",
      targetCount: "7",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "2d6 + 10",
          types: ["temphp"],
        }),
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

}
