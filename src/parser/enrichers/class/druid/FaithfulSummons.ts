import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySummon, durationPatch, rangePatch, summonProfile } from "../../data/ActivityShapes";

export default class FaithfulSummons extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      activationType: "special",
      noTemplate: true,
      data: {
        duration: durationPatch({ units: "hour", value: "1" }),
        profiles: [
          summonProfile({
            count: "4",
            cr: "2",
            types: [
              "beast",
            ],
          }),
        ],
        summon: activitySummon({ mode: "cr" }),
        range: rangePatch({ units: "ft", value: "20" }),
        target: {
          affects: {
            "count": "4",
            "type": "space",
          },
        },
      },
    };
  }

  override get override(): IDDBOverrideData {
    const uses = this._getSpellUsesWithSpent({
      type: "class",
      name: "Faithful Summons",
    });
    return {
      uses,
      data: {
        flags: {
          ddbimporter: {
            disposition: {
              match: true,
            },
          },
        },
      },
    };
  }
}
