import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class DefendThePack extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      targetType: "creature",
      activationCondition: "A creature attacks an ally within 30 feet of you",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    return [
      {
        name: "Prone",
        options: {
          description: "The target has the Prone condition.",
        },
        statuses: ["Prone"],
      },
    ];
  }

}
