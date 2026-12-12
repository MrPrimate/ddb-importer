import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Iron Fangs (Grim Hollow Campaign Guide): +2 to attack and damage rolls with your Bite, which deals
 * your choice of Force or Piercing damage: an enchantment of a natural weapon (the bite), adding
 * Force to its damage types to pick from on the roll.
 */
export default class IronFangs extends DDBEnricherData {

  static FANGS = "Iron Fangs";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cap Your Bite",
      activationType: "special",
      activationCondition: "While you wear the tooth caps: enchant your Bite",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: permanentDuration(),
        restrictions: weaponRestrictions({ categories: ["natural"], allowMagical: true }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      type: "enchant",
      name: IronFangs.FANGS,
      activityMatch: "Cap Your Bite",
      changes: [
        helper.overrideChange(`{} (${IronFangs.FANGS})`, 20, "name"),
        helper.addChange("mgc", 20, "system.properties"),
        helper.upgradeChange("2", 20, "system.magicalBonus"),
        helper.addChange("force", 20, "system.damage.base.types"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: "+2 bonus to attack and damage rolls with this Bite, which deals your choice of Force or Piercing damage.",
      },
    }];
  }

}
