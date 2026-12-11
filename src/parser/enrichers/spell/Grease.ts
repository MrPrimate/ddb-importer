import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

export default class Grease extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      id: "ddbGreaseSpellSa",
      data: {
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain(),
          DDBEnricherData.BehaviorHelper.activity({
            events: ["tokenEnter", "tokenTurnEnd"],
            activityId: "ddbGreaseZoneSa1",
            // neither ruleset limits Grease to one save per turn
            oncePerTurn: false,
          }),
        ],
      },
    };
  }


  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        id: "ddbGreaseZoneSa1",
        overrides: {
          name: "Ongoing Save",
          activationType: "special",
          activationCondition: "Enters the area or ends its turn there",
          removeSpellSlotConsume: true,
          noConsumeTargets: true,
          noTemplate: true,
          data: {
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

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        statuses: ["Prone"],
      },
    ];
  }

}
