import Fan from "./Fan";
import LunarWeapon from "./LunarWeapon";

/**
 * Lunar Fan (Obojima: Tales from the Tall Grass): a moonlight Fan, so it keeps the Fan's Deflect
 * reaction and adds the Lunar Weapon's At Night attack.
 */
export default class LunarFan extends Fan {

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData | null {
    return LunarWeapon.nightOverride(this);
  }

}
