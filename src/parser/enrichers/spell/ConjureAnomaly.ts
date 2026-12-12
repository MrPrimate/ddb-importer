import DDBEnricherData from "../data/DDBEnricherData";
import { activitySummon, summonProfile } from "../data/ActivityShapes";

/**
 * An aberration of challenge rating 5 or lower (the GM's choice), plus 1 per slot level above 5th,
 * as an open challenge-rating summon the creature is picked for when cast. Losing control of it when
 * the concentration breaks is left to the table.
 */
export default class ConjureAnomaly extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Summon",
      type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
      noTemplate: true,
      data: {
        summon: activitySummon({ mode: "cr" }),
        profiles: [
          summonProfile({ count: "1", cr: "@item.level", name: "Aberration", types: ["aberration"] }),
        ],
      },
    };
  }

}
