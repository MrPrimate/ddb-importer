import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, itemUsesTarget } from "../../data/ActivityShapes";

export default class TrickstersEscape extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Freedom of Movement",
      data: {
        spell: {
          spellbook: true,
        },
        consumption: consumptionPatch({ targets: [itemUsesTarget()] }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getSpellUsesWithSpent({
        name: "Trickster's Escape",
        type: "class",
      }),
    };
  }
}
