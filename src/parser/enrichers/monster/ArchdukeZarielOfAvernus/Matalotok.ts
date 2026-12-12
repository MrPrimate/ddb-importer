import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * "In addition, the weapon emits a burst of cold that deals 10 (3d6) cold damage to each creature
 * within 30 feet of it": the hammer's attacks are against one target, and the burst is a damage
 * activity of its own around the wielder.
 */
export default class Matalotok extends _MonsterFeatureSupport {

  get burst(): { radius: string; part: I5eDamagePart } | null {
    const match = (/\bemits a burst of \w+ that deals ([^.]+?) damage to each creature within (\d+) feet of it\b/i).exec(this.text);
    if (!match) return null;
    const part = this.damageTokens(`${match[1]} damage`)[0]?.part;
    return part ? { radius: match[2], part } : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.burst) return null;
    return { targetType: "creature", targetCount: "1", noTemplate: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const burst = this.burst;
    if (!burst) return [];
    return [
      this.extra("Burst", "matalotokColdBst", "damage", {
        generateDamage: true,
        damageParts: [burst.part],
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: burst.radius }),
        rangeOverride: rangePatch({ units: "self" }),
        activationOverride: specialActivation("When the hammer hits"),
      }),
    ];
  }

}
