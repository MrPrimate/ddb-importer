import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "has advantage on Constitution saving throws made to maintain concentration on spells": dnd5e
 * rolls concentration apart from the Constitution save, so the passive effect sets that roll's mode.
 * Anything else the trait adds ("cannot lose concentration because of turbulent weather") is left
 * to the description.
 */
export default class ConcentrationAdvantage extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on Constitution saving throws (?:made )?to maintain (?:its |their |his |her )?concentration\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: this.key,
        options: { transfer: true },
        changes: [C.concentrationRollModeChange(C.ADVANTAGE)],
      },
    ];
  }

}
