import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, litWeaponEnchantment } from "./_ItemActivities";
import { activityDuration, durationPatch, equipmentRestrictions, feetRange, selfEnchant } from "../data/ActivityShapes";

/**
 * Camper's Respite (The Griffon's Saddlebag: Book Two): a bonus action and its first command word
 * light the rod's brazier, a burning torch (bright light 20 feet, dim 20 more) until the word is
 * spoken again: a self enchantment with a light rider. An action and its second word plant it as a
 * 5-foot tent over 1 minute, an extradimensional room 15 feet on a side for up to 12 hours (AC 13,
 * collapsing at 20 damage, immune to poison and psychic damage). After the tent becomes a rod again
 * it can't be used for 12 hours, a wait dnd5e has no period for, so it is by hand.
 */
export default class CampersRespite extends DDBEnricherData {

  static LIGHT = "Light the Brazier";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Pitch the Tent",
      activationType: "action",
      activationCondition: "Place the rod brazier-down in an unoccupied space and speak its second command word: over 1 minute it becomes a 5-foot-square tent holding a 15-foot extradimensional room. Speak the word again (action) to dismiss it. Once it is a rod again it can't do this for 12 hours (by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: feetRange("5"),
        duration: activityDuration({ units: "hour", value: "12" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(CampersRespite.LIGHT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the first command word: the brazier burns as a torch until you speak it again",
        data: {
          enchant: selfEnchant(),
          restrictions: equipmentRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again" }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return litWeaponEnchantment({
      name: "Camper's Respite: Lit",
      activity: CampersRespite.LIGHT,
      endName: "Extinguish the Brazier",
      changes: [],
      light: { bright: 20, dim: 40, color: "#ff9329", animation: "torch" },
      description: "The rod's brazier burns as a torch: bright light in a 20-foot radius and dim light for an additional 20 feet.",
    });
  }

}
