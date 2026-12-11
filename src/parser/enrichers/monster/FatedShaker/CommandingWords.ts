import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * One Wisdom save against the effect the shaker picks (or rolls for): Grovel's damage and Prone, or
 * Cower's smaller damage and Frightened until the end of the target's next turn. The parser puts
 * both damage rolls and only Grovel's condition on one save, so each option becomes its own copy of
 * the save. Dropping what the target holds is left in the description.
 */
export default class CommandingWords extends _MonsterFeatureSupport {

  static OPTIONS = [
    { label: "Grovel", id: "" },
    { label: "Cower", id: "ddbCommandCower1" },
  ];

  get options(): { label: string; id: string; text: string; parts: I5eDamagePart[] }[] {
    if (!this.save()) return [];
    const labels = CommandingWords.OPTIONS.map((option) => option.label);
    const options = CommandingWords.OPTIONS.map((option) => {
      // the stat block runs "...condition.3–4: Cower.", so the next option's roll range trails this one
      const text = (this.optionText(option.label, labels) ?? "").replace(/\s*\d+[–-]\d+:\s*$/, "");
      return { ...option, text, parts: this.damageTokens(text).map((token) => token.part) };
    });
    return options.every((option) => option.parts.length > 0) ? options : [];
  }

  override get clearAutoEffects(): boolean {
    return this.options.length > 0;
  }

  override get activity(): IDDBActivityData | null {
    const first = this.options[0];
    if (!first) return null;
    return { name: first.label, removeDamageParts: true, damageParts: first.parts };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.options.slice(1).map((option) => ({
      duplicate: true,
      id: option.id,
      overrides: { name: option.label, removeDamageParts: true, damageParts: option.parts },
    }));
  }

  override get effects(): IDDBEffectHint[] {
    return this.options.flatMap((option) => {
      const status = (/\bhas the (prone|frightened) condition\b/i).exec(option.text)?.[1];
      if (!status) return [];
      const untilNextTurn = (/\buntil the end of its next turn\b/i).test(option.text);
      return [{
        name: `${option.label}: ${status.charAt(0).toUpperCase()}${status.slice(1)}`,
        statuses: [status.charAt(0).toUpperCase() + status.slice(1)],
        activityMatch: option.label,
        options: {
          expiry: untilNextTurn ? "targetEnd" as const : null,
          description: `<p>${option.text}</p>`,
        },
      }];
    });
  }

}
