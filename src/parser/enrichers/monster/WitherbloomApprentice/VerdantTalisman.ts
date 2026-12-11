import _MonsterTemporaryHP from "../Generic/_MonsterTemporaryHP";

/**
 * At the end of a 10-minute ritual one willing creature it touches (itself included) gains the
 * temporary hit points and adds 1d6 to its initiative rolls for 1 hour. The ritual is the activity's
 * activation, and the initiative bonus is the effect it applies.
 */
export default class VerdantTalisman extends _MonsterTemporaryHP {

  get initiativeDice(): string | null {
    return this.text.match(/\badd (\d+d\d+) to its initiative rolls\b/i)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const base = super.activity;
    if (!base) return null;
    return {
      ...base,
      name: "Bestow Talisman",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "At the end of the ritual",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeType: "touch",
      overrideRange: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const dice = this.initiativeDice;
    if (!dice) return [];
    return [
      {
        name: "Verdant Talisman",
        options: {
          durationSeconds: this.seconds(this.text),
          description: `Adds ${dice} to initiative rolls while wearing the talisman. Ends after 1 hour, or when the bestower conducts another ritual.`,
        },
        changes: [_MonsterTemporaryHP.ChangeHelper.addChange(dice, 20, "system.attributes.init.bonus")],
      },
    ];
  }

}
