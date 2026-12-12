import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * A spell attack whose hit lets the caster deal a second, fixed amount of Force damage to one other
 * creature it can see within 30 feet of the target. The parser sums that second amount onto the
 * attack; it is a damage roll of its own against the other creature, ranged from the target.
 */
export default class ExponentialLash extends _MonsterFeatureSupport {

  get second(): { token: ReturnType<_MonsterFeatureSupport["damageTokens"]>[number]; range: string } | null {
    const match = (/\bcause one creature it can see within (\d+) feet of the target to take\b/i).exec(this.text);
    if (!match) return null;
    const token = this.damageTokens(this.text).find((candidate) => candidate.index > match.index);
    return token ? { token, range: match[1] } : null;
  }

  override get activity(): IDDBActivityData | null {
    return this.second ? { removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const second = this.second;
    if (!second) return [];
    return [
      this.extra("Second Creature", "ddbExpLashSecond", "damage", {
        generateDamage: true,
        // a damage activity has no ability for the hit's @mod to read, so the printed bonus is kept
        damageParts: [this.damage(second.token.formula, second.token.type, { recurring: true })],
        activationOverride: specialActivation(`On a hit: one other creature within ${second.range} feet of the target`),
        rangeOverride: rangePatch({ units: "spec", special: `Within ${second.range} feet of the target` }),
      }),
    ];
  }

}
