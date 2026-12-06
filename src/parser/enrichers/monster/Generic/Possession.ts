import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Possession: one creature within reach is possessed, so "one humanoid that the ghost can see
 * within 5 feet of it" is a range, not an area. (The parser keeps the Action activation of an
 * Actions-section Possession that ends "as a Bonus Action".)
 */
export default class Possession extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!this.parser.isSave) return null;
    return {
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
    };
  }

}
