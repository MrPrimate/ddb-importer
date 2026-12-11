import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The web wraps one ship within range: an object target, not an area of the range's size. */
export default class SnareShip extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { noTemplate: true, targetType: "object", targetCount: "1" };
  }

}
