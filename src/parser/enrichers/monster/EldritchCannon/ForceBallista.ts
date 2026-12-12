import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class ForceBallista extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      activationType: "bonus",
      activationCondition: "Only if the artificer uses a bonus action, in addition the cannon can also move",
      data: {
        range: rangePatch({ units: "ft", value: "120" }),
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({
            bonus: "",
            type: "force",
          })],
        }),
      },
    };
  }

}
