import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, limitedUses, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Dominic's Field Guide to Language (The Griffon's Saddlebag: Book Two): an action, the command
 * word and a language fill the book with translations between Common and that language (once per
 * 24 hours). Reading it for 1 hour, which a short rest allows, lets you speak, read and write the
 * chosen language for 24 hours; only one creature can read it at a time.
 */
export default class DominicsFieldGuideToLanguage extends DDBEnricherData {

  static READ = "Read the Book";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Choose a Language",
      activationType: "action",
      activationCondition: "Speak the command word and a language of your choice: the pages fill with translations between Common and that language. A found book holds a random language",
      overrideActivation: true,
      addActivityConsume: true,
      rangeSelf: true,
      targetType: "self",
      noeffect: true,
      data: {
        uses: limitedUses({ max: "1", period: "day" }),
        duration: specialDuration("Until a language is chosen again"),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DominicsFieldGuideToLanguage.READ, {
        activationType: "hour",
        condition: "Read the book for 1 hour, which can be done during a short rest; only one creature can read from it at a time",
        duration: activityDuration({ units: "hour", value: "24" }),
        effects: true,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dominic's Field Guide: Language",
        activityMatch: DominicsFieldGuideToLanguage.READ,
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange(";The field guide's chosen language", 20, "system.traits.languages.custom")],
        options: {
          transfer: false,
          durationSeconds: 86400,
          description: "You can magically speak, read and write the language the book translates (set the language by hand).",
        },
      },
    ];
  }

}
