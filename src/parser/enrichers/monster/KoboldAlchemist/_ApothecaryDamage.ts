import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Damage "of the type determined by Apothecary": the alchemist picks acid, cold, fire, lightning or
 * poison at the start of each of its turns, so the typeless damage gets those five to pick from
 * when it is rolled.
 */
export default class _ApothecaryDamage extends _MonsterFeatureSupport {

  static APOTHECARY_TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  /** The typeless dice before "damage of the type determined by Apothecary". */
  get apothecaryPart(): I5eDamagePart | null {
    // DDB drops the brackets in places: "takes 14 4d6 damage of the type determined by Apothecary"
    const formula = (/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\)? damage of the type determined by Apothecary\b/i).exec(this.text)?.[1];
    if (!formula) return null;
    return { ...this.damage(formula, _ApothecaryDamage.APOTHECARY_TYPES[0]), types: _ApothecaryDamage.APOTHECARY_TYPES };
  }

}
