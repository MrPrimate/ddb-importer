import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, shippedItemSpellNames, usedUpItemUses } from "./_ItemActivities";

/**
 * Chime of Opening: ten uses, after which it cracks and becomes useless, so it is a consumable gone
 * with its last use. The 2024 record ships a Knock cast that spends one; the 2014 record's own
 * utility does.
 */
export default class ChimeOfOpening extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  // beside the Knock cast, the parser's bare "Use" activity does nothing
  override get stopDefaultActivity(): boolean {
    return shippedItemSpellNames(this).includes("Knock");
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "10");
  }

}
