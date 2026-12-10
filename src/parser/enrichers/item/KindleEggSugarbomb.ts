import DDBEnricherData from "../data/DDBEnricherData";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Kindle Egg Sugarbomb (The Griffon's Saddlebag: Book One): eaten as a Magic action, it gives you
 * Fire Resistance and tolerance of temperatures as low as -50 degrees Fahrenheit for 1 hour (Eat the
 * Sugarbomb, an applied effect in place of DDB's save). Eating one under another sugarbomb risks Upset
 * Stomach.
 */
export default class KindleEggSugarbomb extends DDBEnricherData {

  static EAT = "Eat the Sugarbomb";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: KindleEggSugarbomb.EAT,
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
        name: "Kindle Egg Sugarbomb: Warmth",
        activityMatch: KindleEggSugarbomb.EAT,
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("fire")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "Resistance to Fire damage, and you tolerate temperatures as low as -50 degrees Fahrenheit without protection.",
        },
      },
      upsetStomachEffect("Kindle Egg Sugarbomb"),
    ];
  }

  // DDB's only effect is the always-on resistance the eaten sugarbomb applies instead
  override get clearAutoEffects(): boolean {
    return true;
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
