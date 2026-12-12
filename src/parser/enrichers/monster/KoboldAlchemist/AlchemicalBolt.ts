import _ApothecaryDamage from "./_ApothecaryDamage";

/** The bolt's whole damage is of the Apothecary type, so the weapon's base damage takes the five types. */
export default class AlchemicalBolt extends _ApothecaryDamage {

  override get override(): IDDBOverrideData | null {
    if (!this.apothecaryPart) return null;
    return { data: { "system.damage.base.types": _ApothecaryDamage.APOTHECARY_TYPES } };
  }

}
