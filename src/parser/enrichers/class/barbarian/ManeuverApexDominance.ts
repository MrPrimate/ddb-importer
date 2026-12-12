import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class ManeuverApexDominance extends DDBEnricherData {

  override get builtFeaturesFromActionFilters(): string[] {
    return ["Apex Dominance"];
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "action",
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        save: activitySave({
          ability: ["str"],
          calculation: "con",
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 10, type: "force" }),
          ],
        }),
      },
    };
  }

}
