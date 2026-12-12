import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A reaction that lessens the damage of the hit that triggered it by a roll ("reducing the damage it
 * takes by 11 (2d10)", "reduces the damage by 11 (2d10)"). dnd5e cannot lower damage already
 * applied, so the reaction rolls the reduction for the GM to take off the hit.
 */
export default class DamageReduction extends _MonsterFeatureSupport {

  get formula(): string | null {
    return (/\breduc(?:es|ing) the damage(?: it takes)? by \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\)/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const formula = this.formula;
    if (!formula) return null;
    return {
      data: {
        roll: { formula, name: "Damage Reduction", visible: true, prompt: false },
      },
    };
  }

}
