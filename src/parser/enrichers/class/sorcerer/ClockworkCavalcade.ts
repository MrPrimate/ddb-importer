import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ClockworkCavalcade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Use",
      noConsumeTargets: true,
      // default scrape picks up the 5 sorcery point recharge effect
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          template: templatePatch({ contiguous: false, type: "cube", size: "30", units: "ft" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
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
          activationOverride: activityActivation({
            type: "none",
          }),
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget(-1), itemUsesTarget("7", "feat:sorcery-points")],
          }),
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
