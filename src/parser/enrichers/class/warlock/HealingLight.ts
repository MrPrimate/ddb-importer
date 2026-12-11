import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class HealingLight extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      addScalingMode: "amount",
      data: {
        consumption: {
          scaling: {
            allowed: true,
            max: "clamp(@abilities.cha.mod, 1, @item.uses.value)",
          },
        },
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 6,
          types: ["healing"],
          scalingMode: "whole",
          scalingNumber: 1,
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: `1 + @classes.${this.classIdentifier("Warlock")}.levels`,
        spent: null,
        period: "lr",
      }),
    };
  }

}
