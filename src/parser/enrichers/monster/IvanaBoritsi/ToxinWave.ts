import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Failure: The target has the Poisoned condition until the end of its next turn. While Poisoned,
 * the target subtracts 1d6 from its damage rolls": one effect carrying the condition and the damage
 * penalty, in place of the parser's plain Poisoned.
 */
export default class ToxinWave extends _MonsterFeatureSupport {

  get penaltyDie(): string | null {
    return this.text.match(/\bWhile Poisoned, the target subtracts (\d*d\d+) from its damage rolls\b/i)?.[1] ?? null;
  }

  override get clearAutoEffects(): boolean {
    return this.penaltyDie !== null;
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.penaltyDie;
    if (!die) return [];
    return [
      {
        name: `${this.key}: Poisoned`,
        statuses: ["Poisoned"],
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetEnd",
          description: `Poisoned, and subtracts ${die} from its damage rolls, until the end of its next turn.`,
        },
        changes: [_MonsterFeatureSupport.ChangeHelper.ruleBonusChange("damage", `-${die}`)],
      },
    ];
  }

}
