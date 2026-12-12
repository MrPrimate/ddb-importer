import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch } from "../../data/ActivityShapes";

/**
 * Rak Tulkhesh's spawned weapons, with his Deadly Critical: "When Rak Tulkhesh scores a critical
 * hit, he rolls the damage dice three times, instead of twice". dnd5e doubles the dice on a
 * critical hit, so the third roll is the hit's dice added once as the attack's extra critical
 * damage, in the hit's damage type.
 */
export default class SpawnedMeleeWeapon extends _MonsterFeatureSupport {

  get thirdRoll(): string | null {
    const match = (/\bHit: \d+ \((\d+d\d+)(?: ?[+-] ?\d+)?\) (\w+) damage\b/i).exec(this.text);
    if (!match) return null;
    return `${match[1]}[${match[2].toLowerCase()}]`;
  }

  override get activity(): IDDBActivityData | null {
    const bonus = this.thirdRoll;
    if (!bonus) return null;
    return {
      data: { damage: damagePatch({ criticalBonus: bonus }) },
    };
  }

}
