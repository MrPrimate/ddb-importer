import FryingPan from "./FryingPan";
import WeaponOfTheSunAndMoon from "./WeaponOfTheSunAndMoon";

/**
 * Frying Pan of the Sun and Moon (Obojima: Tales from the Tall Grass): a Weapon of the Sun and Moon made
 * from a Frying Pan, so it keeps the pan's Guard bonus action beside the family's properties and Eclipse
 * Powers.
 */
export default class FryingPanOfTheSunAndMoon extends FryingPan {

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
