import _MonsterTemporaryHP from "../Generic/_MonsterTemporaryHP";

/**
 * "gains 20 Temporary Hit Points and has the Unconscious condition until it takes damage or the end
 * of its next turn. The giant has Advantage on ability checks and saving throws for 1 minute": the
 * Temporary Hit Points on the giant, its Unconscious ending at the end of its next turn (or on
 * damage, with DAE and midi-qol) in place of the parser's minute, and the minute's Advantage.
 */
export default class NameSleep extends _MonsterTemporaryHP {

  protected override get selfTarget(): boolean {
    return true;
  }

  get sleeps(): boolean {
    return (/\bhas the Unconscious condition until it takes damage or the end of its next turn\b/i).test(this.text);
  }

  get advantageSeconds(): number | null {
    const minutes = this.text.match(/\bhas Advantage on ability checks and saving throws for (\d+) minutes?\b/i)?.[1];
    return minutes ? Number(minutes) * 60 : null;
  }

  override get clearAutoEffects(): boolean {
    return this.sleeps;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.sleeps) return [];
    const C = _MonsterTemporaryHP.ChangeHelper;
    const seconds = this.advantageSeconds;
    return [
      {
        name: `${this.key}: Unconscious`,
        statuses: ["Unconscious"],
        activityTypesMatch: ["heal"],
        options: {
          expiry: "targetEnd",
          durationSeconds: null,
          description: "Unconscious until this creature takes damage or the end of its next turn. Without DAE and midi-qol, remove the effect by hand when it takes damage.",
        },
        daeSpecialDurations: ["isDamaged"],
      },
      ...(seconds
        ? [{
          name: `${this.key}: Advantage`,
          activityTypesMatch: ["heal" as const],
          options: {
            expiry: null,
            durationSeconds: seconds,
            description: "Advantage on ability checks and saving throws.",
          },
          changes: [C.ruleAdvantageChange("check"), C.ruleAdvantageChange("save")],
        }]
        : []),
    ];
  }

}
