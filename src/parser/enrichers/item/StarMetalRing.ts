import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Star Metal Ring (Grim Hollow Campaign Guide): while worn, your Unarmed Strikes are magical and
 * deal Force damage: an enchantment of the Unarmed Strike.
 */
export default class StarMetalRing extends DDBEnricherData {

  static ENCHANT = "Star Metal Strikes";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: StarMetalRing.ENCHANT,
      activationType: "special",
      activationCondition: "While you wear the ring: enchant your Unarmed Strike",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        duration: permanentDuration(),
        restrictions: weaponRestrictions({ allowMagical: true }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      type: "enchant",
      name: StarMetalRing.ENCHANT,
      activityMatch: StarMetalRing.ENCHANT,
      // above Martial Arts' custom die (priority 10)
      changes: [
        helper.overrideChange("{} (Star Metal)", 30, "name"),
        helper.addChange("mgc", 30, "system.properties"),
        helper.overrideChange("force", 30, "system.damage.base.types"),
      ],
      options: {
        durationSeconds: null,
        expiry: null,
        description: "Your Unarmed Strikes are magical and deal Force damage.",
      },
    }];
  }

}
