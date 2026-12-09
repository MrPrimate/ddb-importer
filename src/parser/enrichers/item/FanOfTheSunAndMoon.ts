import Fan from "./Fan";
import WeaponOfTheSunAndMoon from "./WeaponOfTheSunAndMoon";

/**
 * Fan of the Sun and Moon (Obojima: Tales from the Tall Grass): a Weapon of the Sun and Moon made
 * from a Fan, so it keeps the Fan's Deflect reaction beside the family's properties and Eclipse
 * Powers.
 */
export default class FanOfTheSunAndMoon extends Fan {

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
