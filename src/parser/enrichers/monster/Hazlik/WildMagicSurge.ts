import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityTarget, damagePatch, specialRange } from "../../data/ActivityShapes";

/**
 * "4: Implode. Dexterity Saving Throw: DC 18. Failure: The target takes 10 (3d6) Force damage.
 * Failure or Success: Each creature within 5 feet of the target takes 10 (3d6) Force damage": the
 * parser put both rolls on the target's save. The save keeps the target's, and the creatures around
 * it take theirs from a damage roll of its own. Misty Movement's teleport and the surge roll are by
 * hand.
 */
export default class WildMagicSurge extends _MonsterFeatureSupport {

  get nearby(): { range: string; formula: string; type: string } | null {
    const match = this.text.match(/\bImplode\b[\s\S]*?Failure or Success: Each creature within (\d+) feet of the target takes \d+ \((\d+d\d+)\) (\w+) damage\b/i);
    return match ? { range: match[1], formula: match[2], type: match[3].toLowerCase() } : null;
  }

  /** the other surges' saves stay as the parser built them */
  override get keepParsedActivities(): boolean {
    return this.nearby !== null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const nearby = this.nearby;
    if (!nearby) return [];
    return [
      {
        init: { name: "4: Implode (Nearby Creatures)", type: "damage" },
        overrides: {
          type: "damage",
          activationType: "special",
          activationCondition: `Each creature within ${nearby.range} feet of Implode's target`,
          noeffect: true,
          noConsumeTargets: true,
          data: {
            // measured from Implode's target, not from Hazlik, and as many creatures as stand there
            range: specialRange(`Within ${nearby.range} feet of Implode's target`),
            target: activityTarget({ type: "creature" }),
            damage: damagePatch({ parts: [this.damage(nearby.formula, nearby.type)] }),
          },
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    if (!this.nearby) return;
    for (const activity of this.activities) {
      if (activity.type !== "save" || !(/\bImplode$/).test(activity.name ?? "")) continue;
      const damage = (activity as { damage?: { parts?: I5eDamagePart[] } }).damage;
      if (damage?.parts && damage.parts.length > 1) damage.parts = damage.parts.slice(0, 1);
    }
  }

}
