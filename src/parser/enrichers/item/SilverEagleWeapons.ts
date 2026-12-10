import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, noExtraAttackDamage, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

const DAMAGE_TYPES: Record<string, string> = {
  greataxe: "slashing",
  greatsword: "slashing",
  maul: "bludgeoning",
  musket: "piercing",
};

/**
 * Silver Eagle Weapons (The Griffon's Saddlebag: Book One), the greataxe, greatsword, maul and musket: +1
 * weapons (DDB's bonus) dealing 2d6 damage instead of their normal dice: the base damage set to 2d6, and
 * DDB's 2d6 modifier kept off the attack so it is not rolled on top. A Critical Hit doesn't double their
 * dice; instead matching numbers on the two damage dice add a 1d6, rolled again while each new die matches
 * (Matched Dice, in place of DDB's typeless Restriction attack; the critical rule is noted on it).
 */
export default class SilverEagleWeapons extends WeaponProperties {

  get damageType(): string {
    const name = this.recordName.toLowerCase();
    return Object.entries(DAMAGE_TYPES).find(([weapon]) => name.includes(weapon))?.[1] ?? "";
  }

  override get activity(): IDDBActivityData {
    return { ...noExtraAttackDamage(), noeffect: true };
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return {
      data: {
        system: {
          damage: { base: { number: 2, denomination: 6, types: [this.damageType] } },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty("Matched Dice", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You hit and both of the weapon's damage dice show the same number: add 1d6, and keep rolling another 1d6 while each matches the previous roll. A Critical Hit doesn't double this weapon's damage dice",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: this.damageType })],
        range: { value: null, units: "spec", special: "The creature hit" },
        noeffect: true,
        data: { duration: instantDuration() },
      })),
    ];
  }

}
