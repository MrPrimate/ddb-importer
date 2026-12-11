import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class Dawn extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenTurnEnd"],
            activityId: "ddbDawnSpZoneSa1",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: "ddbDawnSpZoneSa1",
        overrides: {
          name: "Ongoing Save",
          activationType: "special",
          activationCondition: "Ends its turn in the cylinder",
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          noTemplate: true,
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            range: rangePatch({ units: "spec", override: true }),
            target: targetPatch({
              override: true,
            }),
            behaviors: [],
          },
        },
      },
    ];
  }

}
