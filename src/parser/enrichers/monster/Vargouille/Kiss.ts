import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The kiss picks one creature within reach, described by the text (an incapacitated one): a
 * single-target save, not an area around the vargouille.
 */
export default class Kiss extends _MonsterFeatureSupport {

  get #match(): RegExpExecArray | null {
    return (/\bkisses one ([^.]*?) within (\d+) feet of it\b/i).exec(this.text);
  }

  override get activity(): IDDBActivityData | null {
    const match = this.#match;
    if (!match) return null;
    const target = _MonsterFeatureSupport.targetWith({ type: "creature", count: "1" });
    target.affects = { ...target.affects, special: match[1].charAt(0).toUpperCase() + match[1].slice(1) };
    return {
      noTemplate: true,
      overrideTarget: true,
      rangeType: "ft",
      rangeValue: Number(match[2]),
      data: { target },
    };
  }

}
