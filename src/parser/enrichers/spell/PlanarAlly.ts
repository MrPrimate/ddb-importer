import DDBEnricherData from "../data/DDBEnricherData";
import { activitySummon, summonProfile } from "../data/ActivityShapes";

/**
 * The 2014 spell brings a celestial, elemental or fiend of the patron's choosing. The dnd5e SRD
 * pack offers it as an open challenge-rating summon, so the player picks the creature from the
 * compendium browser when casting. The 2024 pack has no summon and is left alone.
 */
export default class PlanarAlly extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? DDBEnricherData.ACTIVITY_TYPES.SUMMON : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) return null;
    return {
      name: "Summon",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      data: {
        summon: activitySummon({ mode: "cr" }),
        profiles: [
          summonProfile({ count: "", cr: "30", name: "Planar Ally", types: ["celestial", "elemental", "fiend"] }),
        ],
      },
    };
  }

}
