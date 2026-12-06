import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Death Throes: an area save when the creature dies. The activation is Special with the death as
 * its condition: a lingering effect's "at the start of each of its turns" otherwise makes the
 * parser read a turn-start trigger.
 */
export default class DeathThroes extends _MonsterFeatureSupport {

  get trigger(): string {
    const clause = this.text.match(/^(?:death throes\.\s*)?((?:when|if)\b[^,]+),/i)?.[1]
      // "The balor explodes when it dies", "explodes when reduced to 0 Hit Points"
      ?? this.text.match(/\b(when (?:it )?(?:dies|is reduced to 0 hit points|reduced to 0 hit points))\b/i)?.[1];
    return clause ? `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.` : "When the creature dies.";
  }

  override get activity(): IDDBActivityData | null {
    if (!this.parser.isSave) return null;
    return {
      activationType: "special",
      activationCondition: this.trigger,
    };
  }

}
