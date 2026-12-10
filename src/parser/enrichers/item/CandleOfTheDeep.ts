import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Candle of the Deep: the official item, a consumable candle of 60 minutes lit for as many minutes
 * as you spend (consumption scaled by amount, the duration "@scaling" minutes), destroyed when burnt
 * out. It lights like a normal candle (bright light 5 feet, dim 5 feet more), an effect on the
 * activity the official copy lacks; the activity targets the user, so the card offers it to them.
 */
export default class CandleOfTheDeep extends DDBEnricherData {

  static ACTIVITY = "Light Candle (Minutes)";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: CandleOfTheDeep.ACTIVITY,
      activationType: "action",
      overrideActivation: true,
      rangeSelf: true,
      targetType: "self",
      noTemplate: true,
      noConsumeTargets: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "",
      addConsumptionScalingMax: "@item.uses.max",
      data: {
        duration: activityDuration({ units: "minute", value: "@scaling" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Candle of the Deep Light",
      activityMatch: CandleOfTheDeep.ACTIVITY,
      options: { transfer: false, description: "The candle gives off light and heat like a normal candle, even under water." },
      tokenChanges: [
        helper.upgradeChange("5", 20, "token.light.bright"),
        helper.upgradeChange("10", 20, "token.light.dim"),
        helper.overrideChange("#f8c377", 20, "token.light.color"),
        helper.overrideChange("0.4", 20, "token.light.alpha"),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    const uses = itemUses(this, "60");
    return { ...uses, uses: { ...uses.uses!, autoDestroy: true } };
  }

}
