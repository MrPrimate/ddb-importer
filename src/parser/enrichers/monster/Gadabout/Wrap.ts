import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The gadabout wraps one willing creature within 5 feet: a target, not an area. */
export default class Wrap extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { primaryOnly: true, noTemplate: true, targetType: "creature", targetCount: "1" };
  }

}
