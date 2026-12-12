import _ApothecaryDamage from "./_ApothecaryDamage";

/** The flask's failed-save damage is of the Apothecary type, so the typeless dice take the five types. */
export default class ExplosiveFlask extends _ApothecaryDamage {

  override get activity(): IDDBActivityData | null {
    const part = this.apothecaryPart;
    if (!part) return null;
    return { primaryOnly: true, removeDamageParts: true, damageParts: [part] };
  }

}
