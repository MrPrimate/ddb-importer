import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

export default class BolsteringPerformance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Temporary Hit Points",
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      targetType: "self",
      activationType: "shortRest",
      activationCondition: "End of a short or long rest",
      data: {
        range: rangePatch({ units: "ft", value: 30 }),
        healing: DDBEnricherData.basicDamagePart({ bonus: "@details.level + @abilities.wis.mod", type: "temphp" }),
      },
    };
  }

}
