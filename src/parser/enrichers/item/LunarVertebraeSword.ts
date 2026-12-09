import VertebraeSword from "./VertebraeSword";
import LunarWeapon from "./LunarWeapon";

/**
 * Lunar Vertebrae Sword (Obojima: Tales from the Tall Grass): a moonlight Vertebrae Sword, so it keeps
 * the sword's 5 Rakes and adds the Lunar Weapon's At Night attack.
 */
export default class LunarVertebraeSword extends VertebraeSword {

  override get activity(): IDDBActivityData | null {
    return LunarWeapon.nightActivity(this);
  }

  override get override(): IDDBOverrideData {
    return { ...super.override, ...LunarWeapon.nightOverride(this) };
  }

}
