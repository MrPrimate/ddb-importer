import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * A reaction that lessens the damage of the hit that triggered it by a roll ("reducing the damage it
 * takes by 11 (2d10)", "reduces the damage by 11 (2d10)", "reduces the damage it takes from the attack
 * by 11 (2d6 + 4)"). dnd5e cannot lower damage already
 * applied, so the reaction rolls the reduction for the GM to take off the hit.
 */
export default class DamageReduction extends _MonsterFeatureSupport {

  get formula(): string | null {
    return (/\breduc(?:es|ing) the damage(?: it takes)?(?: from (?:the|that) attack)? by \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\)/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const formula = this.formula;
    if (!formula) return null;
    return {
      data: {
        roll: activityRoll({ formula, name: "Damage Reduction" }),
      },
    };
  }

}
