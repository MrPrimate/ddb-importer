import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The musk reaches every creature of the named kind around the creeper: a self emanation with the
 * kind as the special target, not a single creature within range.
 */
export default class YellowMusk extends _MonsterFeatureSupport {

  get #match(): RegExpExecArray | null {
    return (/\btargets all (\w+) within (\d+) feet of it\b/i).exec(this.text);
  }

  override get activity(): IDDBActivityData | null {
    const match = this.#match;
    if (!match) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature" }, { type: "radius", size: match[2] });
    target.affects = { ...target.affects, special: match[1].charAt(0).toUpperCase() + match[1].slice(1) };
    return { rangeSelf: true, overrideTarget: true, data: { target } };
  }

}
