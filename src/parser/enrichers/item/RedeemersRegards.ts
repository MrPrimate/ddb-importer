import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";

/**
 * Redeemer's Regards (The Griffon's Saddlebag: Book Two): a longbow whose ranged attacks count as
 * melee weapon attacks for Divine Smite and smite spells. Once per dawn (DDB's use), a Divine Smite
 * on an attack with it that expends a 1st-level spell slot can leave the slot unspent (Free Smite:
 * restore the slot by hand).
 */
export default class RedeemersRegards extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Free Smite", {
        activationType: "special",
        condition: "When you expend a 1st-level spell slot to use Divine Smite on an attack with this bow: don't expend the slot (restore it by hand). Ranged attacks with the bow count as melee weapon attacks for Divine Smite and smite spells",
        charges: "1",
      }),
    ];
  }

}
