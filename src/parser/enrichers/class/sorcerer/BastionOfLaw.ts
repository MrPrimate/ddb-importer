import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll } from "../../data/ActivityShapes";

export default class BastionOfLaw extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      addItemConsume: true,
      itemConsumeTargetName: "Sorcery Points",
      addScalingMode: "amount",
      addConsumptionScalingMax: "5",
      data: {
        roll: activityRoll({ formula: "1d8", name: "Roll Law Dice", visible: false }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Bastion of Law",
    }];
  }

}
