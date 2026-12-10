import DDBEnricherData from "../../data/DDBEnricherData";
import type DDBClassFeatureEnricher from "../../DDBClassFeatureEnricher";
import { durationPatch } from "../../data/ActivityShapes";

export default class TakeMartialForm extends DDBEnricherData<DDBClassFeatureEnricher> {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Take Martial Form",
      targetType: "self",
      activationType: "special",
      activationCondition: "At the start of your turn",
      addItemConsume: true,
      itemConsumeTargetName: this.ddbEnricher.isClass2014("Monk") ? "Ki" : "Monk's Focus",
      data: {
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Martial Form",
        ignoreTransfer: true,
        activitiesMatch: ["Take Martial Form"],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: 600,
          description: "Your martial form is manifested. It lasts for 10 minutes, until you use this feature again, or until you have the Incapacitated condition.",
        },
      },
    ];
  }

}
