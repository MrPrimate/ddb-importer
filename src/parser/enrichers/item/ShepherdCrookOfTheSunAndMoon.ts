import ShepherdCrook from "./ShepherdCrook";
import WeaponOfTheSunAndMoon from "./WeaponOfTheSunAndMoon";

/**
 * Shepherd Crook of the Sun and Moon (Obojima: Tales from the Tall Grass): a Weapon of the Sun and Moon made
 * from a Shepherd Crook, so it keeps the crook's Hook bonus action beside the family's properties and Eclipse
 * Powers.
 */
export default class ShepherdCrookOfTheSunAndMoon extends ShepherdCrook {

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
