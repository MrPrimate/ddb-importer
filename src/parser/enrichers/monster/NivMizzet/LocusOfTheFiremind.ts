import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Advantage on saves to maintain concentration, which dnd5e rolls apart from Constitution saves.
 * Holding concentration on two spells at once has no dnd5e equivalent and is left to the GM.
 */
export default class LocusOfTheFiremind extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on saving throws to maintain concentration\b/i).test(this.text)) return [];
    return [
      {
        name: this.key,
        changes: [_MonsterFeatureSupport.ChangeHelper.concentrationRollModeChange(_MonsterFeatureSupport.ChangeHelper.ADVANTAGE)],
        options: { transfer: true },
      },
    ];
  }

}
