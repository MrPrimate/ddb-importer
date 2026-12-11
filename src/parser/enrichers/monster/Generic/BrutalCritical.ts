import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "rolls 3 additional weapon damage dice" on a critical hit: dnd5e's `meleeCriticalDamageDice`
 * flag adds that many dice to the critical damage of melee weapon attacks, as the barbarian
 * feature does.
 */
export default class BrutalCritical extends _MonsterFeatureSupport {

  get dice(): string | null {
    const word = (/\brolls? (\w+) additional weapon damage dic?e\b/i).exec(this.text)?.[1]?.toLowerCase();
    if (!word) return null;
    if ((/^\d+$/).test(word)) return word;
    const num = NUMBER_MATRIX.find((entry) => entry.natural === word)?.num;
    return num ? `${num}` : null;
  }

  override get effects(): IDDBEffectHint[] {
    const dice = this.dice;
    if (!dice) return [];
    return [
      {
        name: this.key,
        options: { transfer: true },
        changes: [_MonsterFeatureSupport.ChangeHelper.addChange(dice, 20, "flags.dnd5e.meleeCriticalDamageDice")],
      },
    ];
  }

}
