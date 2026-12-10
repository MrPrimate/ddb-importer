import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The feast's save reaches creatures of the hag's choice around her: an emanation, where the
 * parser places a sphere at the 5 ft reach of the corpse she feeds on.
 */
export default class MaddeningFeast extends _MonsterFeatureSupport {

  get radius(): string | null {
    return (/\bchoice that is within (\d+) feet of (?:her|him|it)\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const radius = this.radius;
    if (!radius) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature", choice: true }, { type: "radius", size: radius });
    if ((/\bable to see (?:her|him|it)\b/i).test(this.text)) {
      target.affects = { ...target.affects, special: "Able to see the hag" };
    }
    return { rangeSelf: true, overrideTarget: true, data: { target } };
  }

}
