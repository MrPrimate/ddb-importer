import FatedTwinWeapon from "./_FatedTwinWeapon";

/** Ardor (Grim Hollow: Player Pack and Campaign Guide), the fiendish twin of Zeal: necrotic, and its spells (five in the Player Pack, three in the Campaign Guide). */
export default class Ardor extends FatedTwinWeapon {

  get weaponName(): string {
    return "Ardor";
  }

  get spells(): string[] {
    return this.is2014
      ? ["Bane", "Banishment", "Bestow Curse", "Branding Smite", "Incendiary Cloud"]
      : ["Bane", "Bestow Curse", "Incendiary Cloud"];
  }

}
