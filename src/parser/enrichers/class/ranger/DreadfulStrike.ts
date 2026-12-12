import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, limitedUses } from "../../data/ActivityShapes";

export default class DreadfulStrike extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "Once per turn",
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["psychic"] })],
        }),
        uses: limitedUses({
          max: "max(1, @abilities.wis.mod)",
          spent: null,
          period: "lr",
          override: true,
        }),
      },
    };
  }

}
