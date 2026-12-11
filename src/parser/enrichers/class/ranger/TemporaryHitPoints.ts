import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class TemporaryHitPoints extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Temporary Hit Points",
      type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      targetType: "self",
      activationType: "action",
      addActivityConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "max(1, @abilities.wis.mod)", types: ["temphp"] }),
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
