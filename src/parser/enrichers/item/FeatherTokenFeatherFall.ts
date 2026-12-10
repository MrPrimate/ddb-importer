import DDBEnricherData from "../data/DDBEnricherData";
import SystemHelpers from "../../../lib/SystemHelpers";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Feather Token (Feather Fall) (Wayfinder's Guide to Eberron / Eberron: Rising from the Last War):
 * when you fall at least 20 feet with it on your person you descend 60 feet per round and take no
 * falling damage; the token is spent when you land. The use applies a fall effect (falling damage
 * immunity on dnd5e 6.1, which has the falling type) to remove on landing.
 */
export default class FeatherTokenFeatherFall extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Feather Fall",
      activationType: "special",
      activationCondition: "When you fall at least 20 feet while the token is on your person",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: specialDuration("Until you land") },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Feather Fall",
      options: {
        transfer: false,
        durationSeconds: null,
        description: "You descend 60 feet per round and take no damage from falling. Remove this effect when you land.",
      },
      changes: SystemHelpers.dnd5eSupports("fallingResistance")
        ? [DDBEnricherData.ChangeHelper.damageImmunityChange("falling")]
        : [],
    }];
  }

}
