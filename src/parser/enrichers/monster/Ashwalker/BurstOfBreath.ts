import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Burst of Breath on the variant-less Ashwalker: "damage of the type noted in its Breath Born trait",
 * which lists acid, cold, fire, lightning and poison by the dragon that killed it, so the typeless
 * damage gets those five to pick from. The typed variants (Ashwalker (Fire) and so on) need nothing.
 * The Dragonleaf Tree's "type noted in the Elemental Affinity trait" names the same five.
 */
export default class BurstOfBreath extends _MonsterFeatureSupport {

  static BREATH_BORN_TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  override get activity(): IDDBActivityData | null {
    // DDB drops the brackets in places: "taking 42 12d6 damage of the type noted in ..."
    const formula = (/\b(\d+d\d+(?:\s*[+-]\s*\d+)?)\)? damage of the type noted in (?:its|the) [\w ]+? trait\b/i).exec(this.text)?.[1];
    if (!formula) return null;
    const types = BurstOfBreath.BREATH_BORN_TYPES;
    return { removeDamageParts: true, damageParts: [{ ...this.damage(formula, types[0]), types }] };
  }

}
