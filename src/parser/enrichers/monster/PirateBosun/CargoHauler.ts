import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** "The bosun has advantage on Strength checks." */
export default class CargoHauler extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on Strength checks\b/i).test(this.text)) return [];
    return [
      {
        name: "Cargo Hauler",
        options: { transfer: true, description: "Advantage on Strength checks." },
        changes: [_MonsterFeatureSupport.ChangeHelper.advantageAbilityCheckChange("str")],
      },
    ];
  }

}
