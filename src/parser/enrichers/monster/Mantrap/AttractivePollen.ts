import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The pollen spreads around the mantrap and only beasts and humanoids in it save: a self emanation
 * with the creature types as the special target.
 */
export default class AttractivePollen extends _MonsterFeatureSupport {

  get #match(): RegExpExecArray | null {
    return (/\breleases pollen out to a radius of (\d+) feet\. Any ([^.]+?) within the area must\b/i).exec(this.text);
  }

  override get activity(): IDDBActivityData | null {
    const match = this.#match;
    if (!match) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: match[1] });
    target.affects = { ...target.affects, special: match[2].charAt(0).toUpperCase() + match[2].slice(1) };
    return { rangeSelf: true, overrideTarget: true, data: { target } };
  }

}
