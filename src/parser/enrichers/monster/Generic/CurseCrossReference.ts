import DDBDescriptions from "../../../lib/DDBDescriptions";
import utils from "../../../../lib/Utils";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A weapon whose curse is spelled out by another trait: the hit leaves the target "cursed ... (see
 * Horned King's Curse)", and that trait reads "Creatures that are cursed by Breggan (see Pact Saber)
 * have Disadvantage on Charisma saving throws". The save modes go on this weapon's Cursed effect,
 * which carries the curse's duration; the trait itself builds none (see
 * `DDBDescriptions.saveDisadvantage`).
 */
export default class CurseCrossReference extends _MonsterFeatureSupport {

  /** The abilities the trait naming this feature gives Disadvantage on. */
  get curseSaves(): string[] {
    // the source's own sections: the factory fills its per-section html only as it reaches each one
    const source = this.parser.ddbMonster?.source;
    if (!source) return [];
    const html = [
      source.specialTraitsDescription, source.actionsDescription, source.bonusActionsDescription,
      source.reactionsDescription, source.legendaryActionsDescription, source.mythicActionsDescription,
    ].join(" ");
    const text = utils.stripHtml(html).replace(/[’‘]/g, "'").replace(/\s+/g, " ");
    const abilities = DDBDescriptions.SAVE_ABILITY_NAMES;
    const listed = `(?:(?:${abilities})(?:,? (?:and|or) |, )?)+`;
    const match = new RegExp(`\\bcursed by [^.()]*\\(see ${utils.escapeRegExp(this.key)}\\) have Disadvantage on (${listed}) saving throws\\b`, "i").exec(text);
    return match ? DDBDescriptions.saveAbilityKeys(...(match[1].match(new RegExp(abilities, "gi")) ?? [])) : [];
  }

  override async cleanup(): Promise<void> {
    const saves = this.curseSaves;
    if (saves.length === 0) return;
    const C = _MonsterFeatureSupport.ChangeHelper;
    for (const effect of (this.document.effects ?? []) as I5eEffectData[]) {
      if (!(effect.statuses ?? []).includes("cursed")) continue;
      effect.system ??= {};
      (effect.system.changes ??= []).push(...saves.map((ability) => C.disadvantageAbilitySaveChange(ability)));
    }
  }

}
