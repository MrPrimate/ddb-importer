import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";

/**
 * Psi Lenses (Where Evil Lives): touching one lens teleports you to the other on your plane, once per
 * dawn for the pair (DDB's item use on its parsed action, kept).
 */
export default class PsiLenses extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Teleport to the Other Lens",
      activationCondition: "Touch one lens while the other is on your plane: teleport to its space, or the closest unoccupied space",
    };
  }

  override get override(): IDDBOverrideData {
    // DDB sends the item no limited use, so on a character import these are its only uses
    return itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]);
  }

}
