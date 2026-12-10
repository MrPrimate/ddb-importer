import DDBEnricherData from "../data/DDBEnricherData";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Hasty Sugarbomb (The Griffon's Saddlebag: Book One): eaten as a Magic action, it raises your Speed by
 * 5 feet for 1 hour (Eat the Sugarbomb, an applied effect in place of DDB's always-on one). Eating one
 * under another sugarbomb risks Upset Stomach.
 */
export default class HastySugarbomb extends DDBEnricherData {

  static EAT = "Eat the Sugarbomb";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: HastySugarbomb.EAT,
      activationType: "action",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "hour", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [upsetStomachSave()];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hasty Sugarbomb: Speed",
        activityMatch: HastySugarbomb.EAT,
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange(5)],
        options: { transfer: false, durationSeconds: 3600, description: "Your Speed increases by 5 feet." },
      },
      upsetStomachEffect("Hasty Sugarbomb"),
    ];
  }

  // DDB's only effect is the always-on Speed bonus the eaten sugarbomb applies instead
  override get clearAutoEffects(): boolean {
    return true;
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
