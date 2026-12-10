import DDBEnricherData from "../data/DDBEnricherData";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Shielding Turtle Sugarbombs (The Griffon's Saddlebag: Book One): eaten as a Magic action, one reduces
 * your Speed by 10 feet for 1 minute (Eat the Sugarbomb, in place of DDB's save); trained with Shields and
 * wearing one on your back (not wielding one), you gain +1 AC while slowed (Turtle Shell, a separate
 * effect to apply when that holds). Eating one under another sugarbomb risks Upset Stomach.
 */
export default class ShieldingTurtleSugarbombs extends DDBEnricherData {

  static EAT = "Eat the Sugarbomb";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: ShieldingTurtleSugarbombs.EAT,
      activationType: "action",
      activationCondition: "Apply Turtle Shell too if you have training with Shields and wear one on your back without wielding one",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [upsetStomachSave()];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Shielding Turtle Sugarbomb: Sluggish",
        activityMatch: ShieldingTurtleSugarbombs.EAT,
        changes: [helper.movementBonusChange("-10")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your Speed is reduced by 10 feet for 1 minute.",
        },
      },
      {
        name: "Shielding Turtle Sugarbomb: Turtle Shell",
        activityMatch: ShieldingTurtleSugarbombs.EAT,
        changes: [helper.unsignedAddChange("1", 20, "system.attributes.ac.bonus")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "+1 bonus to AC while your Speed is reduced by the sugarbomb, if you have training with Shields and wear one on your back without wielding one.",
        },
      },
      upsetStomachEffect("Shielding Turtle Sugarbombs"),
    ];
  }

  // the eaten sugarbomb applies its effects, so any always-on copy DDB adds for them would double up
  override get clearAutoEffects(): boolean {
    return true;
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
