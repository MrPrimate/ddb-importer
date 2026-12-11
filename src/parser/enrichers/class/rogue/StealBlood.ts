import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, itemUsesTarget, specialActivation } from "../../data/ActivityShapes";

export default class StealBlood extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Restore Sangromancy Die",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          noeffect: true,
          generateConsumption: true,
          generateTarget: false,
          generateRange: false,
          generateActivation: true,
          generateUtility: true,
          activationOverride: specialActivation("Dealing Sneak Attack damage"),
          consumptionOverride: activityConsumption({ targets: [itemUsesTarget(), itemUsesTarget(-1, "Stolen Power")] }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
    };
  }

}
