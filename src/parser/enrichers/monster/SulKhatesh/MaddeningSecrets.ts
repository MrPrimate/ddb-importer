import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * "The target must succeed on a DC 26 Wisdom saving throw or expend one of its spell slots of 3rd
 * level or lower and deal 26 (4d12) force damage to each creature within 30 feet of it": the save
 * is the target's alone, and the burst a damage activity of its own around that target. The spent
 * slot, and the stun for a creature with none to spend, are by hand.
 */
export default class MaddeningSecrets extends _MonsterFeatureSupport {

  get burst(): { radius: string; range: string | null; parts: I5eDamagePart[] } | null {
    const match = (/\bdeal ([^.]+?) damage to each creature within (\d+) feet of it\b/i).exec(this.text);
    if (!match) return null;
    const parts = this.damageTokens(`${match[1]} damage`).map((token) => token.part);
    // the burst is centred on the target, so it reaches as far as the target can be chosen
    const range = (/\bcan see within (\d+) feet\b/i).exec(this.text)?.[1] ?? null;
    return parts.length > 0 ? { radius: match[2], range, parts } : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.burst) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      removeDamageParts: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const burst = this.burst;
    if (!burst) return [];
    return [
      this.extra("Arcane Burst", "maddeningSecBrst", "damage", {
        generateDamage: true,
        damageParts: burst.parts,
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: burst.radius }),
        ...(burst.range ? { rangeOverride: rangePatch({ units: "ft", value: burst.range }) } : {}),
        activationOverride: specialActivation("When the target fails the save and expends a spell slot"),
      }),
    ];
  }

}
