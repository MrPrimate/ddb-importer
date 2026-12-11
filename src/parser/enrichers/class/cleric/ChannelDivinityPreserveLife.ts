import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityPreserveLife extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      // "As a Magic action ... Choose Bloodied creatures within 30 feet of yourself (which can include you)"
      activationType: "action",
      targetType: "creature",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Cleric")}.levels * 5`,
          types: ["healing"],
        }),
        range: rangePatch({ units: "self", value: null }),
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "30", units: "ft" }),
        }),
      },
    };
  }
}
