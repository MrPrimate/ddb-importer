import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Ghallanda Cauldron (Exploring Eberron): cooking food in the cauldron cuts its cooking time by 90%
 * and gives Advantage on ability checks made with Cook's Utensils. With AC5e it is an opt-in on Cook's
 * Utensils checks; without, Cook applies that Advantage to you until you remove it when you stop
 * cooking (a roll mode on the tool, which dnd5e creates on the actor if missing).
 */
export default class GhallandaCauldron extends DDBEnricherData {

  static COOK = "Cook";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GhallandaCauldron.COOK,
      activationType: "special",
      activationCondition: "While attuned, cook food in the cauldron: it heats, chills or flavours the contents, and the cooking time is reduced by 90%",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("While you cook in the cauldron"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const name = "Ghallanda Cauldron: Cooking";
    const description = "Advantage on ability checks made using Cook's Utensils while cooking in the cauldron.";
    return [
      {
        name,
        ac5eOnly: true,
        ac5eChanges: [DDBEnricherData.ChangeHelper.ac5eChange("optin; tool.cook; name=Ghallanda Cauldron; description=Cooking food in the cauldron", 20, "flags.automated-conditions-5e.check.advantage")],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name,
        ac5eNever: true,
        activityMatch: GhallandaCauldron.COOK,
        // lasts as long as the cooking does, which the effect cannot know
        options: { transfer: false, durationSeconds: null, expiry: null, description: `${description} Remove the effect when you stop cooking.` },
        changes: [DDBEnricherData.ChangeHelper.rollModeChange("system.tools.cook.roll.mode", DDBEnricherData.ChangeHelper.ADVANTAGE)],
      },
    ];
  }

}
