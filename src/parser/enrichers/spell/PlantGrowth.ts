import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Plant Growth: the overgrowth option covers a 100-foot radius; the enrichment option is an 8-hour casting with no area.
 */
export default class PlantGrowth extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Overgrowth",
      data: {
        target: targetPatch({
          template: templatePatch({ count: "", type: "sphere", size: "100", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Enrichment",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "hour",
            condition: "Cast over 8 hours to enrich the land within half a mile for a year",
          }),
        },
        overrides: {
          noTemplate: true,
        },
      },
    ];
  }

}
