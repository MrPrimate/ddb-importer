import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Reduced Threat: a weakened stat block takes a flat penalty "on all ability checks and saving
 * throws". The listed save bonuses do not include it, so it is a passive rule penalty on every
 * check and save.
 */
export default class ReducedThreat extends _MonsterFeatureSupport {

  get penalty(): string | null {
    return (/\bhas (?:a )?-(\d+) penalty on all ability checks and saving throws\b/i).exec(this.text)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const penalty = this.penalty;
    if (!penalty) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: this.key,
        changes: [C.ruleBonusChange("check", `-${penalty}`), C.ruleBonusChange("save", `-${penalty}`)],
        options: { transfer: true, description: `-${penalty} to all ability checks and saving throws.` },
      },
    ];
  }

}
