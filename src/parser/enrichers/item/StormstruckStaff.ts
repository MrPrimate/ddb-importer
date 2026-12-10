import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, litWeaponEnchantment, weaponStrike } from "./_ItemActivities";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Stormstruck Staff (The Griffon's Saddlebag: Book One): a +1 quarterstaff with DDB's extra 1 Lightning on
 * a hit. For 1 minute after it or you, holding it, take Lightning damage from another source, or while
 * under shillelagh, its crystal glows (Crystal Glow, a self-enchantment shedding Bright Light in 10 feet
 * and Dim Light 10 feet more) and its extra damage is 1d6 Lightning instead (Glowing Strike, in place of
 * DDB's Restriction attack).
 */
export default class StormstruckStaff extends WeaponProperties {

  static GLOW = "Crystal Glow";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Glowing Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["lightning"] })],
        condition: "An attack while the crystal glows: the extra Lightning damage is 1d6 instead of 1",
      }),
      itemActivity(StormstruckStaff.GLOW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        data: {
          enchant: { self: true },
          restrictions: { type: "weapon", allowMagical: true },
          duration: durationPatch({ units: "minute", value: "1", special: "" }),
        },
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "The staff, or you while holding it, takes Lightning damage from another source, or the staff is under shillelagh",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return litWeaponEnchantment({
      name: "Stormstruck Staff: Crystal Glow",
      activity: StormstruckStaff.GLOW,
      endName: "End the Glow",
      changes: [],
      light: { bright: 10, dim: 20, color: "#9fd4ff" },
      description: "The crystal glows and pulses with electrical energy, shedding Bright Light in a 10-foot radius and Dim Light for an additional 10 feet. Use Glowing Strike for attacks while it glows.",
    });
  }

}
