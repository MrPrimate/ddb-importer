import FryingPan from "./FryingPan";
import LunarWeapon from "./LunarWeapon";

/**
 * Lunar Frying Pan (Obojima: Tales from the Tall Grass): a moonlight Frying Pan, so it keeps the
 * pan's Guard bonus action and adds the Lunar Weapon's At Night attack.
 */
export default class LunarFryingPan extends FryingPan {

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData | null {
    return LunarWeapon.nightOverride(this);
  }

}
