import DDBEnricherData from "../../data/DDBEnricherData";
import { activityUsesTarget, castSpellPatch, consumptionPatch } from "../../data/ActivityShapes";

export default class SpiritualManifestation extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.CAST;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Spirit Guardians",
      addSpellUuid: "Spirit Guardians",
      data: {
        spell: castSpellPatch({ spellbook: true }),
        consumption: consumptionPatch({ targets: [activityUsesTarget()] }),
        uses: this._getSpellUsesWithSpent({
          name: "Empowered Channeling",
          type: "class",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spiritual Manifestation - Cover",
        statuses: ["CoverHalf"],
        activityMatch: "Spirit Guardians",
      },
    ];
  }

}
