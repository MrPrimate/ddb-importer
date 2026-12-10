import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "Antigonos has disadvantage on his attack rolls": a passive Disadvantage on every attack roll. */
export default class DecrepitState extends _MonsterFeatureSupport {

  get disadvantaged(): boolean {
    return (/\bhas disadvantage on (?:his|her|its|their) attack rolls\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.disadvantaged) return [];
    return [
      {
        name: this.key,
        changes: [_MonsterFeatureSupport.ChangeHelper.disadvantageAttackChange()],
        options: { transfer: true },
      },
    ];
  }

}
