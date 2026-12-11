import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The horror attaches to one helm within 5 feet: an object target, not an area. Attaching is its
 * action; the bonus action in the text is the detach.
 */
export default class SpelljammingHelmInterface extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return { activationType: "action", noTemplate: true, targetType: "object", targetCount: "1" };
  }

}
