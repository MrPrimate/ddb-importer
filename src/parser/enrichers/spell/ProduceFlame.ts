import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

export default class ProduceFlame extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Light Effect",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          targetOverride: targetPatch({
            type: "",
            override: true,
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB gives the range as Self; the flame is hurled up to 30 feet (2014) or 60 feet (2024)
    return {
      data: {
        "system.range": {
          value: this.is2014 ? "30" : "60",
          units: "ft",
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    // bright light 10 feet and dim 10 more (2014), or 20 and 20 more (2024)
    const bright = this.is2014 ? 10 : 20;
    return [
      {
        activityMatch: "Light Effect",
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange(`${bright * 2}`, 20, "token.light.dim"),
          DDBEnricherData.ChangeHelper.upgradeChange(`${bright}`, 20, "token.light.bright"),
          DDBEnricherData.ChangeHelper.overrideChange("#ffffff", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
          DDBEnricherData.ChangeHelper.overrideChange("1", 20, "token.light.animation.intensity"),
          DDBEnricherData.ChangeHelper.overrideChange("pulse", 20, "token.light.animation.type"),
          DDBEnricherData.ChangeHelper.overrideChange("3", 20, "token.light.animation.speed"),
        ],
      },
    ];
  }

}
