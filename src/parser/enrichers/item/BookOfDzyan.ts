import DDBEnricherData from "../data/DDBEnricherData";
import { attunementCheck } from "./_ItemActivities";
import { activityRoll, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Book of Dzyan (Cthulhu by Torchlight): attuned by a DC 20 Intelligence (Arcana) check. DDB's effect
 * carries the languages and the +1 spell save DC; this adds seeing invisible creatures within 30 feet
 * and Advantage on Insight checks. Its drawback rolls a d20 at the start of each turn near a kind of
 * creature you have never seen, a 10 or higher spending that turn's action studying it.
 */
export default class BookOfDzyan extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Insatiable Curiosity",
      activationType: "special",
      activationCondition: "At the start of each of your turns while a kind of creature you have never seen before is present: on a 10 or higher you can only use your action this turn to study it. Once you do, that kind of creature no longer calls for the roll",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d20", name: "Curiosity" }),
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
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Book of Dzyan: Insight",
        changes: [helper.rollModeChange("system.skills.ins.roll.mode", helper.ADVANTAGE)],
        tokenChanges: helper.detectionModeChanges("seeInvisibility", 30),
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You see invisible creatures and objects within 30 feet and have Advantage on Wisdom (Insight) checks; an Insight result of 20 or higher teaches you a secret about the creature, once per creature. Touching a wall or object detects secret doors and hidden compartments within 5 feet of you.",
        },
      },
    ];
  }

}
