import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Clockwork Armor (The Book of Many Things), the root and the four armors (exact-name hints: a
 * "Clockwork " include would catch the Clockwork Amulet): 4 charges (1d4 at dawn, DDB's); after you
 * roll a d20 while wearing it, spend a charge to make the number rolled a 10. The parse built nothing.
 */
export default class ClockworkArmor extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Orderly Roll",
      activationType: "special",
      activationCondition: "When you make a d20 roll while wearing the armor: the number rolled becomes a 10",
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
