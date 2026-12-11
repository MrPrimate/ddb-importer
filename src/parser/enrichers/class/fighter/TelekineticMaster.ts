import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

export default class TelekineticMaster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spend Energy Die to Regain Use",
      addItemConsume: true,
      activationType: "special",
      additionalConsumptionTargets: [
        itemUsesTarget("-1"),
      ],
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Telekinetic Master: Weapon Attack",
        max: "1",
        period: "lr",
      }),
      retainChildUses: true,
    };
  }

}
