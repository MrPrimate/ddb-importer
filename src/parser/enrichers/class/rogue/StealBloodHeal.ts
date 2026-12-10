import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class StealBloodHeal extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Heal Instead of Restoring Die",
      targetType: "self",
      activationType: "special",
      activationCondition: "Dealing Sneak Attack damage while Bloodied",
      data: {
        range: rangePatch({ units: "self" }),
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["healing"] }),
      },
    };
  }

}
