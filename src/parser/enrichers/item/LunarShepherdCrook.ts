import LunarWeapon from "./LunarWeapon";
import ShepherdCrook from "./ShepherdCrook";

/**
 * Lunar Shepherd Crook (Obojima: Tales from the Tall Grass): a moonlight Shepherd Crook, so it keeps the
 * crook's Hook and adds the Lunar Weapon's At Night attack.
 */
export default class LunarShepherdCrook extends ShepherdCrook {

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData | null {
    return LunarWeapon.nightOverride(this);
  }

}
