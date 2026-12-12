import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Burst of Breath on the variant-less Ashwalker: "damage of the type noted in its Breath Born trait",
 * which lists acid, cold, fire, lightning and poison by the dragon that killed it, so the typeless
 * damage gets those five to pick from. The typed variants (Ashwalker (Fire) and so on) need nothing.
 */
export default class BurstOfBreath extends _MonsterFeatureSupport {

  static BREATH_BORN_TYPES = ["acid", "cold", "fire", "lightning", "poison"];

  override get activity(): IDDBActivityData | null {
    const formula = (/\((\d+d\d+(?:\s*[+-]\s*\d+)?)\) damage of the type noted in its Breath Born trait\b/i).exec(this.text)?.[1];
    if (!formula) return null;
    const types = BurstOfBreath.BREATH_BORN_TYPES;
    return { removeDamageParts: true, damageParts: [{ ...this.damage(formula, types[0]), types }] };
  }

}
