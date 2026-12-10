import DDBDescriptions from "../../../lib/DDBDescriptions";
import _SaveAdvantageVsCondition from "../Generic/_SaveAdvantageVsCondition";

/**
 * Advantage on Wisdom (Perception) checks, and on saving throws against a list of conditions, in
 * one sentence: the save half is read after the Perception clause, which the shared condition
 * reader does not reach past.
 */
export default class Deformed extends _SaveAdvantageVsCondition {

  get perception(): boolean {
    return (/\bhas advantage on Wisdom \(Perception\) checks\b/i).test(this.ddbParser?.strippedHtml ?? "");
  }

  override get saveAdvantageStatuses(): string[] {
    const text = this.ddbParser?.strippedHtml ?? "";
    const clause = (/\band on (saving throws against [^.]+)/i).exec(text)?.[1];
    if (!clause) return [];
    return DDBDescriptions.saveAdvantageConditions(`It has advantage on ${clause}`).statuses;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.perception) return super.effects;
    return [
      ...super.effects,
      {
        name: `${this.name}: Perception`,
        options: { transfer: true, description: "Advantage on Wisdom (Perception) checks." },
        changes: [_SaveAdvantageVsCondition.ChangeHelper.advantageSkillChange("prc")],
      },
    ];
  }

}
