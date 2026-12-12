import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import type DDBItem from "../../item/DDBItem";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, weaponDamageBonus } from "./_ItemActivities";
import { permanentDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Dragonkin Weapon (The Griffon's Saddlebag: Book One), the root and each weapon (the name hint): a +1
 * to +3 weapon (DDB's bonus on each record) attuned by a Dragonborn, dealing an extra 1d6 of your
 * Breath Weapon's damage type on every hit. Attune to Breath is a self-enchantment with a profile per
 * breath type: the chosen one carries the 1d6 as a damage rule on the weapon's attacks while attuned,
 * in place of DDB's restricted attack. The bonus to your Breath Weapon's save DC, equal to the
 * weapon's, is by hand.
 */
export default class DragonkinWeapon extends WeaponProperties {

  static ATTUNE = "Attune to Breath";

  // DDB's list of breath weapon damage types
  static BREATH_TYPES = ["acid", "cold", "fire", "lightning", "poison", "force", "necrotic", "psychic", "radiant", "thunder"];

  get isWeapon(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "weapon";
  }

  // the root's primary is a description-only utility with nothing to replace it
  override get stopDefaultActivity(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [itemActivity(DragonkinWeapon.ATTUNE, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
      noeffect: false,
      activationType: "special",
      activationCondition: "When you attune to the weapon: choose your Breath Weapon's damage type. Your Breath Weapon's save DC rises by the weapon's bonus",
      data: {
        enchant: selfEnchant(),
        restrictions: weaponRestrictions({ allowMagical: true }),
        duration: permanentDuration(),
      },
    })];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return DragonkinWeapon.BREATH_TYPES.map((type) => {
      const label = utils.capitalize(type);
      return {
        name: `${label} Breath`,
        type: "enchant",
        activityMatch: DragonkinWeapon.ATTUNE,
        changes: [
          helper.overrideChange(`{} (${label})`, 20, "name"),
          weaponDamageBonus(this, `1d6[${type}]`),
        ],
        options: {
          durationSeconds: null,
          expiry: null,
          description: `While you are attuned, the weapon deals an extra 1d6 ${label} damage on a hit.`,
        },
        data: { _id: utils.namedIDStub(`${label} Breath`, { prefix: "ench", postfix: "ef" }) },
      };
    });
  }

}
