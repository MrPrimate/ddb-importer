import DDBEnricherData from "../../data/DDBEnricherData";
import { activationPatch, castSpellPatch } from "../../data/ActivityShapes";

export default class CircleOfMortality extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      addSpellUuid: "Spare the Dying",
      activationType: "bonus",
      data: {
        activation: activationPatch({
          override: true,
        }),
        spell: castSpellPatch({ spellbook: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // Pull of Death is the 2024 feature's; the 2014 (XGtE) Circle of Mortality has no such action
    if (this.is2014) return [];
    return [
      {
        action: {
          name: "Pull of Death",
          type: "class",
        },
      },
    ];
  }
}
