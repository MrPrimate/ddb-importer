import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The death burst reaches every creature within the printed distance of the orc: an emanation,
 * where the parser reads "the creature takes" in the save's outcome as a single target.
 */
export default class CorruptedCarrier extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bexplodes, and any creature within (\d+) feet of it must make\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius) return null;
    return {
      rangeSelf: true,
      overrideTarget: true,
      data: { target: _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: radius }) },
    };
  }

}
