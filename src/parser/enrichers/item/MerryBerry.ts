import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Merry Berry (The Griffon's Saddlebag: Book One): eating a properly cooked berry gives Advantage for 24
 * hours on Intelligence and Wisdom checks that rely on smell or taste (an AC5e opt-in) and on checks
 * using Cook's Utensils (Eat the Cooked Berry).
 */
export default class MerryBerry extends DDBEnricherData {

  static EAT = "Eat the Cooked Berry";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: MerryBerry.EAT,
      activationType: "action",
      activationCondition: "A creature eats the properly cooked fruit (overcooking removes its benefits)",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "24" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Merry Berry: Heightened Senses",
      activityMatch: MerryBerry.EAT,
      changes: [helper.rollModeChange("system.tools.cook.roll.mode", helper.ADVANTAGE)],
      ac5eChanges: [
        helper.ac5eChange("optin; ability.int || ability.wis; name=Merry Berry; description=the check relies on smell or taste", 20, "flags.automated-conditions-5e.check.advantage"),
      ],
      options: {
        transfer: false,
        durationSeconds: 86400,
        description: "Advantage on ability checks using Cook's Utensils, and on Intelligence and Wisdom checks that rely on smell or taste.",
      },
    }];
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
