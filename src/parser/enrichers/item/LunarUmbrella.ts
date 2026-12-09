import Umbrella from "./Umbrella";
import LunarWeapon from "./LunarWeapon";

/**
 * Lunar Umbrella (Obojima: Tales from the Tall Grass): a moonlight Umbrella, so it keeps the
 * Umbrella's Break Fall reaction and adds the Lunar Weapon's At Night attack.
 */
export default class LunarUmbrella extends Umbrella {

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData | null {
    return LunarWeapon.nightOverride(this);
  }

}
