import ElementalWeapon from "./_ElementalWeapon";

export default class Tinderstrike extends ElementalWeapon {

  get element(): string {
    return "Fire";
  }

  get ritual(): string {
    return "Dance of the All-Consuming Fire";
  }

}
