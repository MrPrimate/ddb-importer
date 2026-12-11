import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class HungeringMight extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Restore Hit Points",
      activationType: "special",
      targetType: "self",
      addActivityConsume: true,
      activationCondition: "Blooded and in Wrath of the Wild",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 10,
          bonus: "@abilities.wis.mod",
          types: ["healing"],
        }),
        uses: limitedUses({
          max: "1",
          period: "turnStart",
        }),
      },
    };
  }

}
