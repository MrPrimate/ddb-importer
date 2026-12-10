import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class PersistentRage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
      data: {
        range: rangePatch({ units: "self" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Rage: Regain Expended Uses",
        max: "1",
        period: "lr",
      }),
      retainOriginalConsumption: true,
      retainChildUses: true,
      data: {
        flags: {
          ddbimporter: {
            consumptionValue: `-@scale.${this.classIdentifier("Barbarian")}.rages`,
          },
        },
      },
    };
  }

}
