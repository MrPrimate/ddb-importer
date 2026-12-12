import _ApothecaryDamage from "./_ApothecaryDamage";

/** The dagger's extra 1d6 is of the Apothecary type; the piercing base damage stays. */
export default class AlchemicalDagger extends _ApothecaryDamage {

  override get activity(): IDDBActivityData | null {
    const part = this.apothecaryPart;
    if (!part) return null;
    return { removeDamageParts: true, damageParts: [part], allowCritical: true };
  }

}
