import DDBEnricherData from "../../data/DDBEnricherData";
import { activationPatch, activityActivation } from "../../data/ActivityShapes";

export default class PactOfTheChain extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }


  override get activity(): IDDBActivityData {
    return {
      name: "Summon",
      data: this.is2014
        ? {
          activation: activationPatch({
            type: "hour",
            value: 1,
          }),
        }
        : { },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Find Familiar (Expanded Options)",
          type: DDBEnricherData.ACTIVITY_TYPES.SUMMON,
        },
        build: this.is2014
          ? {
            activationOverride: activityActivation({
              type: "hour",
              value: 1,
            }),
          }
          : {},
        overrides: {
          noTemplate: true,
          func: async ({ activity }) => {
            await this.ddbParser.ddbCompanionFactory?.addCRSummoning(activity);
          },
        },
      },
    ];
  }

}
