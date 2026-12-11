import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Northlands Blessing of Angrboda and Bergelmir, the "Prophetic Vision" DDB action: cast a
 * Divination spell of up to half your level without a slot, once per Long Rest. DDB builds an
 * attack that spends the feat's uses, which belong to Thunderous Strike; it is a Magic action with
 * a use of its own.
 */
export default class PropheticVision extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      activationType: "action",
      activationCondition: "Cast a 1-action Divination spell of a level up to half your character level without a slot (Wisdom)",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: { uses: limitedUses({ max: "1", period: "lr" }) },
    };
  }

}
