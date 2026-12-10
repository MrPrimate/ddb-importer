import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The rays are options of Gemstone Eyes, which picks the ray's target within 90 feet; the rays' own
 * text names only the area around that target, so the parser left the range at that area or empty.
 * Only the save takes it: the ignite's later-turn damage stays the parser's own activity.
 */
export default class EyeOfFear extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bsaving throw\b/i).test(this.text)) return null;
    return { primaryOnly: true, rangeValue: 90, rangeType: "ft", overrideRange: true };
  }

}
