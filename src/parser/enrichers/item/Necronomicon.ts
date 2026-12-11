import DDBEnricherData from "../data/DDBEnricherData";
import { attunementCheck, optinCheckAdvantage } from "./_ItemActivities";
import { activityRoll, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Necronomicon (Cthulhu by Torchlight): attuned by a DC 20 Intelligence (Arcana) check. DDB's effect
 * carries the languages and the +2 spell save DC; the doubled proficiency on Intelligence checks and
 * the extra spell slots are by hand. Charisma checks to sway a mythos deity have Advantage (an AC5e
 * opt-in, or a disabled effect). At midnight each day a d20 of 10 or higher adds a Doom point; with 20
 * accumulated Doom points the bearer vanishes.
 */
export default class Necronomicon extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Doom of the Necronomicon",
      activationType: "special",
      activationCondition: "At midnight each day: on a 10 or higher you gain a Doom of the Necronomicon point (by hand). Once you have 20 accumulated Doom points you vanish into thin air, leaving only the Necronomicon",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d20", name: "Doom" }),
        duration: instantDuration(),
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
      attunementCheck("int", "arc", "20", "To attune to the book"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return optinCheckAdvantage(
      "Necronomicon: Sway the Mythos",
      ["cha"],
      "Charisma check to sway a mythos deity's attitude",
      "Advantage on Charisma checks to sway a mythos deity's attitude toward you.",
    );
  }

}
