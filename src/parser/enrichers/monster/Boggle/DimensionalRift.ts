import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The rift fills an opening near the boggle, so the reach to that opening is the range and no area
 * is placed (the parser read "within 5 feet of it" as a 5 ft sphere).
 */
export default class DimensionalRift extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bcreates? an? [^.]*?rift within an opening\b/i).test(this.text)) return null;
    return { noTemplate: true };
  }

}
