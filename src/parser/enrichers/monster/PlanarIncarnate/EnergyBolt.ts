import _PlanarFormDamage from "./_PlanarFormDamage";

/** The bolt's damage type follows the incarnate's form, on the weapon's base damage and the attack. */
export default class EnergyBolt extends _PlanarFormDamage {

  override get activity(): IDDBActivityData | null {
    const part = this.formPart;
    if (!part) return null;
    return { removeDamageParts: true, damageParts: [part] };
  }

  override get override(): IDDBOverrideData | null {
    const part = this.formPart;
    if (!part) return null;
    return { data: { "system.damage.base": part } };
  }

}
