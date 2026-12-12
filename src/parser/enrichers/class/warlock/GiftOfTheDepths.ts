import DDBEnricherData from "../../data/DDBEnricherData";
import { castSpellPatch, consumptionPatch, itemUsesTarget } from "../../data/ActivityShapes";

export default class GiftOfTheDepths extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Water Breathing",
      data: {
        spell: castSpellPatch({ spellbook: true }),
        consumption: consumptionPatch({ targets: [itemUsesTarget()] }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getSpellUsesWithSpent({
        name: "Gift of the Depths",
        type: "class",
      }),
    };
  }
}
