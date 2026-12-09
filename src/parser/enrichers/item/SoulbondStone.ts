import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, usedUpItemUses } from "./_ItemActivities";

/**
 * Soulbond Stone (Grim Hollow Campaign Guide): three charges, each casting Speak with Dead (DDB's
 * cast spends one). It shatters when the last is expended, so it is a consumable gone with its last
 * charge.
 */
export default class SoulbondStone extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  // beside the Speak with Dead cast, the parser's bare "Use" activity does nothing
  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "3");
  }

}
