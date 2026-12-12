import DDBEnricherData from "../data/DDBEnricherData";
import { activitySummon, durationPatch, summonProfile, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Gate: the portal can be vertical or horizontal and 5 or 20 feet across; each is its own template.
 */
export default class Gate extends DDBEnricherData {

  /**
   * Speaking a creature's name pulls it through the portal. The dnd5e SRD pack offers that on the
   * 2014 spell as an open summon with one blank challenge-rating profile; the 2024 pack has none.
   */
  static SUMMON_CREATURE: IDDBAdditionalActivity = {
    init: {
      name: "Summon Creature",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
    },
    build: {
      generateDuration: true,
      durationOverride: durationPatch({ units: "inst", concentration: false }),
      generateSummon: true,
      noSpellslot: true,
    },
    overrides: {
      noTemplate: true,
      data: {
        summon: activitySummon({ mode: "cr" }),
        profiles: [
          summonProfile({ count: "1", name: "" }),
        ],
      },
    },
  };

  override get activity(): IDDBActivityData {
    return {
      name: "Small Vertical Portal",
      data: {
        target: targetPatch({
          template: templatePatch({ count: "", type: "wall", size: "5", width: "1", height: "", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: "gateLargeVert001",
        overrides: {
          name: "Large Vertical Portal",
          data: {
            target: targetPatch({
              template: templatePatch({ count: "", type: "wall", size: "20", width: "1", height: "", units: "ft" }),
            }),
          },
        },
      },
      {
        duplicate: true,
        id: "gateSmallHoriz01",
        overrides: {
          name: "Small Horizontal Portal",
          data: {
            target: targetPatch({
              template: templatePatch({ count: "", type: "circle", size: "5", width: "1", height: "", units: "ft" }),
            }),
          },
        },
      },
      {
        duplicate: true,
        id: "gateLargeHoriz01",
        overrides: {
          name: "Large Horizontal Portal",
          data: {
            target: targetPatch({
              template: templatePatch({ count: "", type: "circle", size: "20", width: "1", height: "", units: "ft" }),
            }),
          },
        },
      },
      Gate.SUMMON_CREATURE,
    ];
  }

}
