import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Rampage (trait): a Bonus Action move and attack after downing a creature (2014) or damaging a
 * Bloodied one (2024), built as the SRD Gnoll's is, a Bonus Action utility with the trigger as its
 * condition. Legendary and mythic Rampage actions keep the parser's activity.
 */
export default class Rampage extends _MonsterFeatureSupport {

  get trigger(): string | null {
    const activation = this.parser.actionData?.activation?.type ?? this.parser.type;
    if (["legendary", "mythic", "lair"].includes(activation ?? "")) return null;
    if (this.parser.isSave || this.parser.isAttack) return null;
    const clause = this.text.match(/^((?:when|after|immediately after)\b[^,]+),/i)?.[1];
    return clause ? `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.` : null;
  }

  override get type(): IDDBActivityType | null {
    return this.trigger ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    const trigger = this.trigger;
    if (!trigger) return null;
    return {
      name: this.key,
      activationType: "bonus",
      activationCondition: trigger,
      targetSelf: true,
      noTemplate: true,
    };
  }

}
