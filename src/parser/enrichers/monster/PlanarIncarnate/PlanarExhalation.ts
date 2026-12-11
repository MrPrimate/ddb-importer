import _PlanarFormDamage from "./_PlanarFormDamage";

/** The exhalation's damage type follows the incarnate's form. */
export default class PlanarExhalation extends _PlanarFormDamage {

  override get activity(): IDDBActivityData | null {
    const part = this.formPart;
    if (!part) return null;
    return { primaryOnly: true, removeDamageParts: true, damageParts: [part] };
  }

}
