import ElementalWeapon from "./_ElementalWeapon";

export default class Ironfang extends ElementalWeapon {

  get element(): string {
    return "Earth";
  }

  get ritual(): string {
    return "The Rumbling";
  }

  override get charges(): { max: string; recovery: I5eSystemLimitedUses["recovery"] } {
    return { max: "3", recovery: [{ period: "dawn", type: "formula", formula: "1d3" }] };
  }

  override get chargedCasts(): { spell: string; charges: number; dc: number }[] {
    return [{ spell: "Shatter", charges: 1, dc: 17 }];
  }

}
