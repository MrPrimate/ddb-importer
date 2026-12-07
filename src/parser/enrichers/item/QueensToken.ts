import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Queen's Token (Grim Hollow Campaign Guide): while holding the acorn you can cast Wish, after which
 * it teleports back to the queen who gave it: one use, spent by the cast, with no recovery. A wish
 * the queen sees as a threat fails and turns the caster into an oak tree (by hand).
 */
export default class QueensToken extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: "Wish", charges: 1 }]);
  }

}
