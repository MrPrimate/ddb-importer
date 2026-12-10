import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The save is made by the creature already caught on the filament, as an action: the parser took
 * the follow-up claw's bonus action as the activation and the 5 feet the target is pulled to as the
 * range.
 */
export default class Filament extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bone creature grappled by [^.]*?\bfilament\b/i).test(this.text)) return null;
    return {
      activationType: "action",
      targetType: "creature",
      targetCount: "1",
      rangeType: "spec",
      rangeValue: null,
      rangeSpecial: "The creature grappled by the filament",
    };
  }

}
