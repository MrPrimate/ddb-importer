import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch } from "../../data/ActivityShapes";

export default class PowerOfTheWilds extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      name: "Falcon",
      activationType: "special",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Lion",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "special",
          },
          targetOverride: targetPatch({
            type: "creature",
          }),
        },
      },
      {
        init: {
          name: "Ram",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "special",
          },
          targetOverride: targetPatch({
            type: "creature",
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Falcoln",
        activityMatch: "Falcoln",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
      {
        name: "Lion",
        activityMatch: "Lion",
      },
      {
        name: "Ram",
        activityMatch: "Ram",
      },
      {
        name: "Prone",
        activityMatch: "Ram",
        statuses: ["Prone"],
      },
    ];
  }

}
