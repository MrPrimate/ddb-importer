import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Hallucinatory Terrain: the 150-foot cube illusion plus the Study check a creature makes to see through it.
 */
export default class HallucinatoryTerrain extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          template: { count: "", type: "cube", size: "150", units: "ft" },
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Study",
          type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        },
        build: {
          generateCheck: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          checkOverride: {
            ability: "",
            associated: ["inv"],
            dc: { calculation: "spellcasting", formula: "" },
          },
          activationOverride: {
            type: "special",
            value: null,
            condition: "A creature takes the Study action to examine the illusion",
          },
          rangeOverride: rangePatch({ units: "any" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
      },
    ];
  }

}
