import Umbrella from "./Umbrella";
import WeaponOfTheSunAndMoon from "./WeaponOfTheSunAndMoon";

/**
 * Umbrella of the Sun and Moon (Obojima: Tales from the Tall Grass): a Weapon of the Sun and Moon
 * made from an Umbrella, so it keeps Break Fall beside the family's properties and Eclipse Powers.
 */
export default class UmbrellaOfTheSunAndMoon extends Umbrella {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [...super.additionalActivities, ...WeaponOfTheSunAndMoon.properties(this)];
  }

  override get override(): IDDBOverrideData {
    return { ...super.override, ...WeaponOfTheSunAndMoon.OVERRIDE };
  }

  override async cleanup(): Promise<void> {
    WeaponOfTheSunAndMoon.eclipseCasts(this.data);
  }

}
