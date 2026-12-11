import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The save is made by the one creature the filament grapples, anywhere along it; "within 5 feet of
 * the cave fisher" is where a failed save pulls it, not an area or a range.
 */
export default class RetractFilament extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
      rangeType: "spec",
      rangeValue: null,
      rangeSpecial: "The creature grappled by the filament",
    };
  }

}
