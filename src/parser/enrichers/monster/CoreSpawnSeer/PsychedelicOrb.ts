import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "hurls a glimmering orb at one creature it can see within 120 of it": the printed range drops its
 * unit, so the parser read none. The random condition (a d6 for blinded, frightened or stunned) is
 * by hand.
 */
export default class PsychedelicOrb extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const range = (/\bat one creature it can see within (\d+)(?: feet)? of it\b/i).exec(this.text);
    if (!range) return null;
    return { targetType: "creature", targetCount: "1", rangeValue: Number(range[1]), rangeType: "ft", overrideRange: true };
  }

}
