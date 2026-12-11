import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Rage Hammer (Northlands Worldbook), the "Rage Maul" and "Rage Warhammer" records and the "Rage
 * Hammer" root (typed as ammunition, so it gets nothing): when you enter a Rage you can make a melee
 * attack with the hammer as part of that Bonus Action, once per Short Rest. Rage Strike is that
 * attack, with the hammer's damage and its own use.
 */
export default class RageHammer extends WeaponProperties {

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [{
      init: { name: "Rage Strike", type: DDBEnricherData.ACTIVITY_TYPES.ATTACK },
      build: {
        generateAttack: true,
        generateDamage: true,
        generateRange: true,
        generateTarget: true,
        generateConsumption: false,
        includeBaseDamage: true,
        activationOverride: {
          type: "bonus",
          value: 1,
          condition: "As part of the Bonus Action you take to enter your Rage",
        },
      },
      overrides: {
        noeffect: true,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1", period: "sr" }),
          visibility: { requireMagic: true },
        } as Partial<I5eActivity>,
      },
    }];
  }

}
