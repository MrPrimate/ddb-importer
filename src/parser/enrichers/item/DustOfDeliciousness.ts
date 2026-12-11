import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses, touchRange } from "../data/ActivityShapes";

/**
 * Dust of Deliciousness (Explorer's Guide to Wildemount): enough dust for six servings; anyone who
 * eats treated food has Disadvantage on Wisdom checks and Wisdom saving throws for 1 hour.
 */
export default class DustOfDeliciousness extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Season Food",
      activationCondition: "Sprinkle over a serving of food; anyone who eats it is affected",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: touchRange(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({ max: "6", autoDestroy: false }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Dust of Deliciousness: Dulled Senses",
        changes: [
          helper.disadvantageAbilityCheckChange("wis"),
          helper.disadvantageAbilitySaveChange("wis"),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
        },
      },
    ];
  }

}
