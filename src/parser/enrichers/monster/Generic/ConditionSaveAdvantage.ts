import DDBDescriptions from "../../../lib/DDBDescriptions";
import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * A shared trait name whose wording varies by monster, where one carrier grants save Advantage
 * against conditions (the Gug's Alien Mind: "Advantage on saving throws to avoid or end the
 * Charmed or Frightened conditions") and the others do something else entirely. The statuses come
 * from the text; a version naming none keeps the parser's output.
 */
export default class ConditionSaveAdvantage extends _SaveAdvantageVsCondition {

  override get saveAdvantageStatuses(): string[] {
    return DDBDescriptions.saveAdvantageConditions(this.ddbParser?.strippedHtml ?? "").statuses;
  }

}
