import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Dusk Dagger (The Griffon's Saddlebag: Book Two), every rarity and the root: a hit on a creature
 * completely in dim light or darkness deals an extra 1d4 (uncommon), 1d8 (rare) or 1d12 (very rare)
 * psychic, its own damage roll. The root, with no rarity, offers all three.
 */
export default class DuskDagger extends WeaponProperties {

  static DICE: Record<string, number> = { "Uncommon": 4, "Rare": 8, "Very Rare": 12 };

  static strike(denomination: number, name = "Dusk Strike"): IDDBAdditionalActivity {
    return itemProperty(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, types: ["psychic"] })],
      condition: "When you hit a creature that is completely in dim light or darkness with the dagger",
      // a thrown dagger hits at range too
      range: { value: null, units: "spec", special: "The creature hit" },
      noeffect: true,
      data: { duration: instantDuration() },
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rarity = (/\((Uncommon|Rare|Very Rare)\)\s*$/).exec(this.recordName)?.[1];
    if (rarity) return [DuskDagger.strike(DuskDagger.DICE[rarity])];
    return Object.entries(DuskDagger.DICE).map(([name, denomination]) => DuskDagger.strike(denomination, `Dusk Strike (${name})`));
  }

}
