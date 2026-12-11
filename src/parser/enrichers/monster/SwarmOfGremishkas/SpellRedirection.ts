import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The reaction sends a missed spell attack on to one other creature within 30 feet: no area. */
export default class SpellRedirection extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
    };
  }

}
