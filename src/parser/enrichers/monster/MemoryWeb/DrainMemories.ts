import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "becomes memory drained until it finishes a long rest ... While memory drained, the target must
 * roll a d4 each time it makes an ability check or attack roll, subtracting the d4 roll from it":
 * the failed save applies the penalty until a long rest. The parser read the Unconscious that only
 * follows a fully grown die as the save's own condition, so it is dropped. The web's destruction,
 * the Greater Restoration or Heal cure, growing the die on a repeat drain, that Unconscious, and
 * the creature types that succeed automatically are by hand.
 */
export default class DrainMemories extends _MonsterFeatureSupport {

  get die(): string | null {
    return (/\bmust roll an? (d\d+) each time it makes an ability check or attack roll, subtracting\b/i).exec(this.text)?.[1] ?? null;
  }

  override get clearAutoEffects(): boolean {
    return this.die !== null;
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.die;
    if (!die) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Memory Drained",
        activityTypesMatch: ["save"],
        changes: [C.ruleBonusChange("attack", `-1${die}`), C.ruleBonusChange("check", `-1${die}`)],
        options: {
          expiry: "longRest",
          durationSeconds: null,
          description: `Subtract ${die} from ability checks and attack rolls until a long rest (or by hand when the memory web is destroyed, or the target receives Greater Restoration or Heal). Each further drain grows the die (edit the changes); at a d20 the target falls Unconscious.`,
        },
      },
    ];
  }

}
