import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class TranceOfOrder extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enter Trance",
      activationType: "bonus",
      noConsumeTargets: true,
      // default scrape picks up the 5 sorcery point recharge effect
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "1" }),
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
          activationOverride: {
            type: "none",
            value: null,
            condition: "",
          },
          consumptionOverride: {
            targets: [
              {
                type: "itemUses",
                target: "",
                value: -1,
                scaling: { mode: "", formula: "" },
              },
              {
                type: "itemUses",
                value: "5",
                target: "feat:sorcery-points",
                scaling: { allowed: false, max: "" },
              },
            ],
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      replaceActivityUses: true,
      retainOriginalConsumption: true,
      retainUseSpent: true,
      uses: {
        spent: null,
        max: "1",
        recovery: [
          {
            period: "lr",
            type: "recoverAll",
            formula: "",
          },
        ],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Trance of Order",
      options: {
        description: "attack rolls against you can't benefit from Advantage, treat D20 Test rolls of 9 or lower on the d20 as a 10.",
        durationSeconds: 60,
      },
    }];
  }

}
