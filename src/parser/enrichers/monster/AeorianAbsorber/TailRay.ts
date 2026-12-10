import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If the spellcaster is within 60 feet of the absorber, the absorber can force the caster to make a
 * DC 16 Dexterity saving throw": the save is the one caster's, within that range, not a 60 foot
 * area. Halving the spell's damage to the absorber is by hand.
 */
export default class TailRay extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const range = (/\bspellcaster is within (\d+) feet of\b/i).exec(this.text);
    if (!range) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeValue: Number(range[1]),
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
