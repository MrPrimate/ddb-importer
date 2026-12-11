import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Only one of the cantrip's three uses changes the map: turning a 5-foot cube of ground into
 * difficult terrain for 1 hour. It gets its own activity so the other two place no region.
 */
export default class MoldEarth extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Difficult Terrain", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          generateConsumption: false,
          generateTarget: true,
          generateRange: true,
          generateDuration: true,
          noSpellslot: true,
          durationOverride: durationPatch({ units: "hour", value: "1", override: true }),
          targetOverride: targetPatch({
            type: "creature",
            template: templatePatch({ count: "1", contiguous: false, type: "cube", size: "5", units: "ft" }),
            override: true,
          }),
        },
        overrides: {
          data: {
            behaviors: [
              DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["rocks"] }),
            ],
          },
        },
      },
    ];
  }

}
