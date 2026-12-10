import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "Sul Khatesh has advantage on Constitution saving throws to maintain concentration." */
export default class MasterOfMagic extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on Constitution saving throws to maintain concentration\b/i).test(this.text)) return [];
    return [
      {
        name: "Master of Magic",
        options: { transfer: true, description: "Advantage on saving throws to maintain concentration." },
        changes: [_MonsterFeatureSupport.ChangeHelper.concentrationRollModeChange(1)],
      },
    ];
  }

}
