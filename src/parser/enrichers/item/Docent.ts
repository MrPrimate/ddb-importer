import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Docent (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War): a sentient item embedded
 * in a warforged. Life Support: whenever you end your turn with 0 hit points, the docent makes a
 * Wisdom (Medicine) check with a +6 bonus to stabilize you (DC 10, a roll here, whose card offers the
 * Stable status for a success, as Ghost Lantern's stabilize). Its languages,
 * skill and at-will spell are rolled when it is made and are its own, so they stay text.
 */
export default class Docent extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Life Support",
      activationType: "special",
      activationCondition: "Whenever you end your turn with 0 hit points: on DC 10 or higher the docent stabilizes you",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
      noeffect: false,
      data: {
        roll: { formula: "1d20 + 6", prompt: false, visible: true, name: "Docent Medicine" },
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Stabilized",
      statuses: ["Stable"],
      options: { transfer: false, durationSeconds: null, description: "On a 10 or higher, the docent stabilizes you." },
    }];
  }

}
