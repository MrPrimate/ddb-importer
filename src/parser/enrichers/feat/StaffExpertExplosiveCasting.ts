import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Frontiers of Eberron Staff Expert, the "Explosive Casting" DDB action: knocks one creature the
 * spell hit, or that failed its save, Prone.
 */
export default class StaffExpertExplosiveCasting extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Explosive Casting",
      activationType: "special",
      activationCondition: "Every target of a spell you cast using a Staff as your Spellcasting Focus is more than half the spell's range away; one creature it hit or that failed its save",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "A target of your spell" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Explosive Casting: Prone",
        activityMatch: "Explosive Casting",
        statuses: ["Prone"],
      },
    ];
  }

}
