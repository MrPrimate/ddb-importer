import SRDSummonItem from "./SRDSummonItem";
import { itemUses } from "./_ItemActivities";

/**
 * Conspirator's Coat (The Griffon's Saddlebag: Book Two): Advantage on Deception checks (DDB's). 5
 * charges regaining 1d4 + 1 at dusk: a bonus action and a charge make you disappear, releasing up to
 * three ravens under your control (the SRD summon table's entry, which this extends: the SRD Raven's
 * AC 12 and 1 hit point match the text; the coat's ravens fly 40 feet as part of the bonus action).
 * At the start of your next turn they vanish and you reappear in one raven's space; if all drop to
 * 0 hit points you reappear early in the last one's space, excess damage carrying over.
 */
export default class ConspiratorsCoat extends SRDSummonItem {

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dusk", type: "formula", formula: "1d4 + 1" }]);
  }

}
