import { CONDITIONS } from "../../../../config/dictionary/actor/conditions";
import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * "The shoggoth has Disadvantage on saving throws to avoid or end the Charmed condition": the
 * holder's own saves against the named conditions, through AC5e on the initial save. Repeat saves
 * to end a condition already on it are by hand. An aura imposing it on others ("Creatures other
 * than the dragon ... have Disadvantage") is not read.
 */
export default class ConditionSaveDisadvantage extends _SaveAdvantageVsCondition {

  // the holder itself, not "The target" or "It" of an attack or aura that imposes it on another
  static readonly SELF = /^(?!(?:The (?:target|creature)|It)\b)(?:The [\w' -]+?|[A-Z][\w'’-]+) has Disadvantage on saving throws (?:made )?to (?:avoid or end|avoid|end) the ([\w, ]+?) conditions?\b/i;

  /** dnd5e status ids of the conditions a holder's own saves have Disadvantage against. */
  static statuses(text: string): string[] {
    const listed = text.split(/(?<=\.)\s+/)
      .map((sentence) => ConditionSaveDisadvantage.SELF.exec(sentence)?.[1])
      .find((conditions) => conditions);
    if (!listed) return [];
    return CONDITIONS
      .filter((condition) => condition.levelId === null && new RegExp(`\\b${condition.label}\\b`, "i").test(listed))
      .map((condition) => condition.foundry);
  }

  static matches(text: string): boolean {
    return ConditionSaveDisadvantage.statuses(text).length > 0;
  }

  override get saveDisadvantage(): boolean {
    return true;
  }

  override get saveAdvantageStatuses(): string[] {
    return ConditionSaveDisadvantage.statuses((this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim());
  }

}
