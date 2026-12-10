import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

export default class TransmutedAnatomy extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Resilient Anatomy",
      targetType: "self",
      activationType: "reaction",
      activationCondition: "When you fail a Constitution saving throw",
      addItemConsume: true,
      data: {
        roll: activityRoll({ formula: "1d4", name: "Save Bonus" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Lengthened Stride",
        options: { transfer: true },
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange("5", 20)],
      },
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "feat",
        name: "Resilient Anatomy",
        max: "@prof",
        period: "lr",
      }),
    };
  }

}
