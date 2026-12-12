import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch } from "../../data/ActivityShapes";

/**
 * Thunder damage to each creature within a radius of the monster: the radius is centred on him. The
 * audible range printed before it would give the parser a 30 foot range and a placed area.
 */
export default class PealOfThunder extends _MonsterFeatureSupport {

  get feet(): string | null {
    return (/\bEach creature within (\d+) feet of [^.]+? takes\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const feet = this.feet;
    if (!feet) return null;
    return {
      data: {
        target: _MonsterFeatureSupport.targetWith({ type: "creature", count: "" }, { type: "radius", size: feet }),
        range: rangePatch({ units: "self", value: null }),
      },
    };
  }

}
