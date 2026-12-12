import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, attributeTarget, castSpellPatch, itemUsesTarget } from "../../data/ActivityShapes";

export default class SculptorOfFlesh extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Polymorph",
      data: {
        spell: castSpellPatch({ spellbook: true }),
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
        name: "Sculptor of Flesh",
        type: "class",
      }),
    };
  }
}
