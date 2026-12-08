import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A monster's sorcery point pool, "The sporeslinger has 7 sorcery points. It regains all its spent
 * sorcery points when it finishes a long rest": the points become the feature's uses, so the
 * options printed after it ("Quickened Spell", "Twinned Spell", see MetamagicOption) can spend them
 * through the lead-option pass.
 */
export default class SorceryPoints extends _MonsterFeatureSupport {

  get points(): string | null {
    return (/\bhas (\d+) sorcery points\b/i).exec(this.text)?.[1] ?? null;
  }

  override get override(): IDDBOverrideData | null {
    const points = this.points;
    if (!points) return null;
    const longRest = (/\bregains all (?:its )?(?:spent |expended )?sorcery points when it finishes a long rest\b/i).test(this.text);
    return {
      uses: {
        spent: 0,
        max: points,
        recovery: longRest ? [{ period: "lr", type: "recoverAll" }] : [],
      },
    };
  }

}
