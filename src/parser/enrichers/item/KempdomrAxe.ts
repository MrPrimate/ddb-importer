import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Kempdomr Axe (Northlands Worldbook), each "Kempdomr <axe>" record and the "Kempdomr Axe" root
 * (typed as ammunition, so it gets nothing). DDB's +1 and 5 charges (1d4 + 1 at dawn) stand. When you
 * hit with a melee attack you can spend a charge for an extra 3d8 Force and push the target 10 feet
 * for every size category it is smaller than Gargantuan (Jotun Strike, in place of DDB's
 * "Restriction:" attacks). Giant's Boon, while you also wear an attuned Belt of Giant Strength or
 * Gauntlets of Ogre Power: the bonus is +2 (a disabled enchantment to enable), the strike deals 4d8
 * (its own activity) and the axe regains all its charges at dawn (by hand).
 */
export default class KempdomrAxe extends WeaponProperties {

  static STRIKE = "Jotun Strike";

  static BOON_STRIKE = "Jotun Strike (Giant's Boon)";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  strike(name: string, dice: number, boon: boolean): IDDBAdditionalActivity {
    const push = "push the target 10 feet away from you for every size category it is smaller than Gargantuan (Gargantuan creatures are not pushed)";
    return itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: boon
        ? `You hit with a melee attack while wearing an attuned Belt of Giant Strength or Gauntlets of Ogre Power: ${push}`
        : `You hit with a melee attack: ${push}`,
      range: { value: null, units: "spec", special: "The creature hit" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 8, type: "force" })],
      charges: "1",
      data: {
        visibility: { requireMagic: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      this.strike(KempdomrAxe.STRIKE, 3, false),
      this.strike(KempdomrAxe.BOON_STRIKE, 4, true),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [{
      type: "enchant",
      name: "Kempdomr Axe: Giant's Boon",
      changes: [DDBEnricherData.ChangeHelper.overrideChange("2", 20, "system.magicalBonus")],
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: "Enable while you are attuned to the axe and wearing a Belt of Giant Strength or Gauntlets of Ogre Power to which you are also attuned: the bonus to attack and damage rolls is +2, Jotun Strike deals 4d8 (use its Giant's Boon version), and the axe regains all expended charges at dawn.",
      },
    }];
  }

  override get override(): IDDBOverrideData {
    return this.isWeapon ? {} : this.noItemUses;
  }

}
