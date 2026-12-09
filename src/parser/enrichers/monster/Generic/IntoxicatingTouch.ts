import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * The 2014 lamia's Intoxicating Touch: "Hit: The target is magically cursed for 1 hour. Until the
 * curse ends, the target has disadvantage on Wisdom saving throws and all ability checks." The hit
 * deals no damage, so the parser builds a bare attack; the curse is an effect applied by it, with
 * the named save's and every ability check's Disadvantage.
 */
export default class IntoxicatingTouch extends _MonsterFeatureSupport {

  /** The curse sentence, the saving throw abilities it names and its length in hours. */
  get curse(): { sentence: string; saves: string[]; hours: number } | null {
    const hours = (/\bis (?:magically )?cursed for (\d+) hours?\b/i).exec(this.text)?.[1];
    const sentence = this.sentences(this.text)
      .find((part) => (/\bdisadvantage on [A-Za-z ]+? saving throws and all ability checks\b/i).test(part));
    if (!hours || !sentence) return null;
    const names = (/\bdisadvantage on ([A-Za-z ]+?) saving throws\b/i).exec(sentence)?.[1] ?? "";
    return { sentence, saves: DDBDescriptions.saveAbilityKeys(...names.split(/\s+and\s+/)), hours: Number(hours) };
  }

  override get effects(): IDDBEffectHint[] {
    const curse = this.curse;
    if (!curse) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: `${this.key}: Cursed`,
        activityTypesMatch: ["attack"],
        statuses: ["Cursed"],
        changes: [
          ...curse.saves.map((ability) => C.disadvantageAbilitySaveChange(ability)),
          // per-ability keys: the actor-level check mode is lost on actors without stored roll data
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilityCheckChange(ability.value)),
        ],
        options: {
          transfer: false,
          durationSeconds: curse.hours * 3600,
          description: `<p>${curse.sentence}</p>`,
        },
      },
    ];
  }

}
