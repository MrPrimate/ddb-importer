import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class Whirlwind extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter"],
            activityId: "ddbWhirlwZoneSa1",
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: "ddbWhirlwZoneSa1",
        overrides: {
          name: "Ongoing Save",
          activationType: "special",
          activationCondition: "Enters the whirlwind for the first time on a turn",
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
