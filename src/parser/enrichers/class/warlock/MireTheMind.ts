import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, attributeTarget, itemUsesTarget } from "../../data/ActivityShapes";

export default class MireTheMind extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Slow",
      data: {
        spell: {
          spellbook: true,
        },
        consumption: activityConsumption({
          targets: [itemUsesTarget(), attributeTarget("spells.pact.value")],
          scaling: "9",
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getSpellUsesWithSpent({
        name: "Mire the Mind",
        type: "class",
      }),
    };
  }
}
