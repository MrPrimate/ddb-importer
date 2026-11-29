import ElementalWeapon from "./_ElementalWeapon";

export default class Windvane extends ElementalWeapon {

  get element(): string {
    return "Air";
  }

  get ritual(): string {
    return "Song of the Four Winds";
  }

}
