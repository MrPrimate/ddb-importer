import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTemplate, targetPatch } from "../../data/ActivityShapes";

export default class Protector extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "Only if the artificer uses a bonus action, in addition the cannon can also move",
      data: {
        target: targetPatch({
          type: "ally",
          choice: true,
          template: activityTemplate({ type: "radius", size: "10" }),
        }),
        healing: DDBEnricherData.basicDamagePart({
          number: this.is2014 ? 1 : null,
          denomination: this.is2014 ? 8 : null,
          bonus: "",
          type: "temphp",
        }),
      },
    };
  }

}
