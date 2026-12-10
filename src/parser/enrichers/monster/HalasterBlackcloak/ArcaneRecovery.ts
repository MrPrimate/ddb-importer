import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Spell slots recovered when a short rest finishes: a short rest activation, so the activity shows
 * on the rest chat card. The slots themselves are restored by hand.
 */
export default class ArcaneRecovery extends _MonsterFeatureSupport {

  get condition(): string | null {
    return (/\bWhen (?:he|she|it|they) finish(?:es)? a short rest, [^.]+\./i).exec(this.text)?.[0] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const condition = this.condition;
    if (!condition) return null;
    return { activationType: "shortRest", activationCondition: condition, targetSelf: true, noTemplate: true };
  }

}
