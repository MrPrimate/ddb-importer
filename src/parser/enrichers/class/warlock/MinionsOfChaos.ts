import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, attributeTarget, castSpellPatch, itemUsesTarget } from "../../data/ActivityShapes";

export default class MinionsOfChaos extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Conjure Elemental",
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
        name: "Minions of Chaos",
        type: "class",
      }),
    };
  }
}
