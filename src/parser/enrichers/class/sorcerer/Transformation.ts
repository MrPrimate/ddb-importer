import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget } from "../../data/ActivityShapes";

export default class Transformation extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return !this.isAction;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return !this.isAction;
  }

  /** "unless you spend 5 sorcery points to use it again" */
  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Spend Sorcery Points to Restore Use",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateActivation: true,
          generateUtility: true,
          noeffect: true,
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget("-1"), itemUsesTarget("5", "feat:sorcery-points")],
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Transformation",
        includesName: true,
        max: "1",
        period: "lr",
      }),
    };
  }

}
