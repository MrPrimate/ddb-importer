import WeaponProperties from "./_WeaponProperties";
import { weaponStrike } from "./_ItemActivities";

/**
 * Squasher (The Griffon's Saddlebag: Book One): a squash greatclub. A Druid can use their Wisdom
 * modifier instead of Strength for its melee attack and damage rolls (Druidic Strike, an optional second
 * attack using Wisdom).
 */
export default class Squasher extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    const strike = weaponStrike("Druidic Strike", {
      parts: [],
      condition: "A Druid's melee attack with the greatclub using their Wisdom modifier",
    });
    foundry.utils.setProperty(strike, "overrides.data.attack.ability", "wis");
    return [strike];
  }

}
