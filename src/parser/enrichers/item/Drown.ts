import ElementalWeapon from "./_ElementalWeapon";

export default class Drown extends ElementalWeapon {

  get element(): string {
    return "Water";
  }

  get ritual(): string {
    return "Tears of Endless Anguish";
  }

}
