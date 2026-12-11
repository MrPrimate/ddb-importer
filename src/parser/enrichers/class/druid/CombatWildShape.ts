import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, spellSlotTarget } from "../../data/ActivityShapes";

/**
 * 2014 Circle of the Moon: while Wild Shaped, a bonus action and a spell slot regain 1d8 hit points
 * per slot level. The slot is a level-1 target that scales, so each level above 1st adds a die.
 */
export default class CombatWildShape extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Expend Spell Slot",
      targetType: "self",
      rangeSelf: true,
      activationType: "bonus",
      activationCondition: "While transformed by Wild Shape",
      data: {
        consumption: activityConsumption({
          // "level" raises the slot with the chosen scaling; any other mode always spends a 1st-level slot
          targets: [spellSlotTarget("1", "1", { scalingMode: "level" })],
          // the slider value is the slot level, up to 9th
          scaling: "9",
        }),
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 8,
          types: ["healing"],
          scalingMode: "whole",
          scalingNumber: 1,
        }),
      },
    };
  }

}
