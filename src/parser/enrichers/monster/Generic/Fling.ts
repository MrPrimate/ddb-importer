import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Fling: one creature the monster holds is thrown. "Within 10 feet of it" says where that creature
 * is and "a space it can see within 60 feet of itself" where it lands, neither is an area.
 */
export default class Fling extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bthrows?\b|\bthrown\b|\bhurled?\b/i).test(this.text)) return null;
    return {
      noTemplate: true,
    };
  }

}
