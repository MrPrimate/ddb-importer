import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A trait giving the monster Advantage on the saving throws of the abilities it names ("The kalashtar
 * has advantage on Wisdom saving throws"), as a passive effect. A sentence limiting them ("against
 * being charmed", "to maintain concentration") keeps the parser's output.
 */
export default class AbilitySaveAdvantage extends _MonsterFeatureSupport {

  get abilities(): string[] {
    const names = DDBDescriptions.SAVE_ABILITY_NAMES;
    const listed = `(?:(?:${names})(?:,? (?:and|or) |, )?)+`;
    const match = new RegExp(`\\bhas advantage on (${listed}) saving throws\\.`, "i").exec(this.text);
    if (!match) return [];
    return DDBDescriptions.saveAbilityKeys(...(match[1].match(new RegExp(names, "gi")) ?? []));
  }

  override get effects(): IDDBEffectHint[] {
    const abilities = this.abilities;
    if (abilities.length === 0) return [];
    return [
      {
        name: this.key,
        options: { transfer: true },
        changes: abilities.map((ability) => _MonsterFeatureSupport.ChangeHelper.advantageAbilitySaveChange(ability)),
      },
    ];
  }

}
