import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, weaponDamageBonus, weaponDamageEnchantment } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ashbraid (Northlands Worldbook), each "Ashbraid <axe>" record and the "Ashbraid" root (typed as
 * ammunition, so it gets nothing). DDB's +1 stands; its extra 1d6 Fire on a hit is a modifier the
 * attack drops, so it rides an enchantment on the axe, gated on attunement. A creature hit has
 * Vulnerability to Fire until the start of your next turn (Searing Strike). The text has a creature
 * with Resistance to Fire lose it instead, which the one effect gives too: dnd5e halves for the
 * Resistance and doubles for the Vulnerability, so its Fire damage lands at full (an odd amount one
 * lower). Immunity still wins.
 */
export default class Ashbraid extends WeaponProperties {

  static SEAR = "Searing Strike";

  get isWeapon(): boolean {
    return this.data.type === "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isWeapon) return [];
    return [
      itemProperty(Ashbraid.SEAR, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You hit a creature with the axe: it has Vulnerability to Fire damage until the start of your next turn (a creature with Resistance to Fire loses it instead; no effect on Immunity)",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: {
          visibility: { requireMagic: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isWeapon) return [];
    return [
      weaponDamageEnchantment("Ashbraid: Fire", [weaponDamageBonus(this, "1d6[fire]")], {
        description: "The axe deals an extra 1d6 Fire damage on a hit while you are attuned to it.",
      }),
      {
        name: "Ashbraid: Seared",
        activityMatch: Ashbraid.SEAR,
        changes: [DDBEnricherData.ChangeHelper.damageVulnerabilityChange("fire")],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Vulnerability to Fire damage until the start of the attacker's next turn. A creature with Resistance to Fire loses it instead: dnd5e applies both, so its Fire damage lands at full.",
        },
      },
    ];
  }

}
