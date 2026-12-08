import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A metamagic option printed after a monster's sorcery point pool, "Quickened Spell. When the
 * sporeslinger casts a spell that has a casting time of 1 action, it can spend 2 sorcery points
 * to ...": a utility used as it casts. The lead-option pass makes it spend the points it names from
 * the pool (SorceryPoints), and one with a limit of its own ("Quickened Spell (3/Day)") spends that
 * too. An option that spends no points is left as the parser builds it.
 */
export default class MetamagicOption extends _MonsterFeatureSupport {

  get spendsPoints(): boolean {
    return (/\bspend [\w ]{1,20}? sorcery points?\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.spendsPoints ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.spendsPoints) return null;
    const when = (/^(When [^,]+),/i).exec(this.text)?.[1];
    return {
      activationType: "special",
      activationCondition: when ?? "",
      noTemplate: true,
      // an option with a limit of its own ("Quickened Spell (3/Day)") still spends it
      noConsumeTargets: !this.data.system?.uses?.max,
    };
  }

}
