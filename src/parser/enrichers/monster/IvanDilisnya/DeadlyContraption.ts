import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { damagePatch, specialRange } from "../../data/ActivityShapes";

/**
 * "Failure: 13 (3d8) Slashing damage. Failure or Success: A flailing clockwork contraption attaches
 * to the target ... If the target willingly moves 5 feet or more before then, the target takes 4
 * (1d8) Slashing damage": the parser put both rolls on the save. The save keeps the first, and the
 * second is its own roll for a target that moves while the contraption is attached.
 */
export default class DeadlyContraption extends _MonsterFeatureSupport {

  get moveDamage(): { formula: string; type: string } | null {
    const match = this.text.match(/\bwillingly moves \d+ feet or more before then, the target takes \d+ \((\d+d\d+)\) (\w+) damage\b/i);
    return match ? { formula: match[1], type: match[2].toLowerCase() } : null;
  }

  get saveDamage(): { formula: string; type: string } | null {
    const match = this.text.match(/\bFailure: \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) (\w+) damage\b/i);
    return match ? { formula: match[1], type: match[2].toLowerCase() } : null;
  }

  override get activity(): IDDBActivityData | null {
    const save = this.saveDamage;
    if (!save || !this.moveDamage) return null;
    return { data: { damage: damagePatch({ parts: [this.damage(save.formula, save.type)] }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const move = this.moveDamage;
    if (!move || !this.saveDamage) return [];
    return [
      {
        init: { name: "Moves While Attached", type: "damage" },
        overrides: {
          type: "damage",
          activationType: "special",
          activationCondition: "The target willingly moves 5 feet or more before the start of Ivan's next turn",
          noeffect: true,
          noConsumeTargets: true,
          data: {
            // the contraption rides on the target, wherever it has moved to
            range: specialRange("The target the contraption is attached to"),
            damage: damagePatch({ parts: [this.damage(move.formula, move.type)] }),
          },
        },
      },
    ];
  }

}
