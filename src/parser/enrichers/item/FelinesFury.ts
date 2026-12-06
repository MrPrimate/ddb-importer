import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemUses, longRangeNote, setShotRange } from "./_ItemActivities";

/**
 * Feline's Fury (Heliana's Guide to Monster Hunting: Part 2), the tommybow records and DDB's
 * unsuffixed one. Rakshasa's Revenge imbues a bolt with a spell (save DC 15, no Concentration)
 * centred where it strikes, at the bow's range: daylight (diamonds), fireball (rubies), sleet storm
 * (sapphires) or stench (emeralds), each an action that spends one of the five bows' matched gem
 * pairs, the item's 5 uses. Spent pairs are replaced with 100 gp gems and recharge at the next dawn
 * (by hand). The gem pairs take the item uses, so the Reload magazine is not counted.
 */
export default class FelinesFury extends WeaponProperties {

  static SPELLS = ["Daylight", "Fireball", "Sleet Storm", "Stench"];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return FelinesFury.SPELLS.map((spell) => {
      const cast = itemCast(spell, { charges: 1, dc: 15 });
      foundry.utils.setProperty(cast, "build.spellOverride.properties", ["vocal", "somatic", "material", "concentration"]);
      foundry.utils.setProperty(cast, "overrides.data.activation", {
        type: "action",
        value: 1,
        condition: `Imbue a bolt with the spell of a bow's matched gem pair and fire it at a point or target within range: make the bow's attack to spend the bolt, and centre the spell where it strikes, or where it lands on a miss. The gems are destroyed${longRangeNote(this)}`,
        override: true,
      });
      // the bolt carries the spell to the bow's range, not the spell's own
      setShotRange(this, cast);
      return cast;
    });
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

}
