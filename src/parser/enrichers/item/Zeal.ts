import FatedTwinWeapon from "./_FatedTwinWeapon";

/** Zeal (Grim Hollow: Player Pack and Campaign Guide), the celestial twin of Ardor: radiant, and its spells (five in the Player Pack, three in the Campaign Guide). */
export default class Zeal extends FatedTwinWeapon {

  get weaponName(): string {
    return "Zeal";
  }

  get spells(): string[] {
    return this.is2014
      ? ["Banishment", "Branding Smite", "Beacon of Hope", "Earthquake", "Heroism"]
      : ["Beacon of Hope", "Earthquake", "Heroism"];
  }

}
