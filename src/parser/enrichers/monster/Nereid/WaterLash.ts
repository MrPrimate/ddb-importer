import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The shaped water strikes one creature beside it: a single-target save, not an area over the
 * water's cube, with both distances in a special range. The cube's placement is the GM's.
 */
export default class WaterLash extends _MonsterFeatureSupport {

  get range(): number | null {
    const match = (/\bcube of water within (\d+) feet\b[^.]*?\bstrike one target\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  override get activity(): IDDBActivityData | null {
    const range = this.range;
    if (range === null) return null;
    return {
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
      // the range is to the water, and the target stands within 5 feet of the water
      rangeType: "spec",
      rangeValue: null,
      rangeSpecial: `A target within 5 feet of a cube of water within ${range} feet`,
    };
  }

}
