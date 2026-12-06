import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Sneak Attack (1/Turn): extra damage on a hit with Advantage or next to an ally. "Within 5 feet
 * of an ally" is the condition, not an area or a range: the damage rides on whatever attack hit, so
 * the activity has no template and any range. DDB sometimes prints the damage clause twice, so the
 * activity keeps one damage part.
 */
export default class SneakAttack extends _MonsterFeatureSupport {

  get #condition(): string {
    // the 1/Turn limit is printed in the name (2014 reprints and 2024) or the text, and a few
    // carriers have neither
    const once = (/1\/turn/i).test(this.name) || (/\bonce per turn\b/i).test(this.text);
    const attack = (/\bweapon attack\b/i).test(this.text) ? "a weapon attack" : "an attack";
    const hit = `on a hit with ${attack} that has Advantage, or when an ally that isn't Incapacitated is within 5 feet of the target and the attack doesn't have Disadvantage.`;
    return once ? `Once per turn, ${hit}` : `${hit.charAt(0).toUpperCase()}${hit.slice(1)}`;
  }

  override get activity(): IDDBActivityData | null {
    const parts = this.parser.actionData?.damageParts ?? [];
    const repeated = parts.length > 1 && parts.every((part) => part.damageString === parts[0].damageString);
    return {
      activationType: "special",
      activationCondition: this.#condition,
      noTemplate: true,
      rangeType: "any",
      overrideRange: true,
      ...(repeated ? { removeDamageParts: true, damageParts: [parts[0].part] } : {}),
    };
  }

}
