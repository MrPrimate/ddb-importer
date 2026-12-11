import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

export default class BloodiedButUnbowed extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      additionalConsumptionTargets: [
        itemUsesTarget("-@scale.pugilist.moxie", "moxie"),
      ],
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "@classes.pugilist.levels * 4",
          types: ["temphp"],
        }),
      },
      targetType: "self",
    };
  }

}
