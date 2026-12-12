import DDBEnricherData from "../data/DDBEnricherData";
import { litWeaponEnchantment } from "./_ItemActivities";
import { equipmentRestrictions, selfEnchant, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Bounder's Ball (The Griffon's Saddlebag: Book Two): attached to a weapon without the heavy
 * property, a bonus action makes the weapon shed bright light in 10 feet and dim light for 10 more,
 * and its animal spirit retrieves the weapon after a ranged attack. The light is a self enchantment
 * on the ball (its token light lights the carrier); speaking the word again ends it.
 */
export default class BoundersBall extends DDBEnricherData {

  static LIGHT = "Light the Weapon";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BoundersBall.LIGHT,
      activationType: "bonus",
      activationCondition: "Speak the command word while the ball is attached to a weapon; stowing the weapon also puts out the light",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        enchant: selfEnchant(),
        restrictions: equipmentRestrictions({ allowMagical: true }),
        duration: specialDuration("Until you speak the command word again or stow the weapon"),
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

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Bounder's Ball: Lit",
      activity: BoundersBall.LIGHT,
      endName: "Put Out the Light",
      changes: [],
      light: { bright: 10, dim: 20 },
      description: "The weapon sheds bright light in a 10-foot radius and dim light for an additional 10 feet. After a ranged attack with it, the ball's spirit returns it to your hand or drops it at your feet.",
    });
  }

}
