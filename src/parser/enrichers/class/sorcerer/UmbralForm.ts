import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class UmbralForm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: this.is2014 ? "bonus" : "special",
      noConsumeTargets: this.is2024,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return this.is2014
      ? []
      : [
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
                  value: "6",
                  target: "feat:sorcery-points",
                  scaling: { allowed: false, max: "" },
                },
              ],
            },
          },
        },
      ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Umbral Form",
        statuses: ["Transformed"],
        changes: DDBEnricherData.allDamageTypes(["force", "radiant"]).map((t) => {
          return DDBEnricherData.ChangeHelper.damageResistanceChange(t);
        }),
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // the Xanathar's text only costs sorcery points; DDB still attaches its once-per-long-rest use
    if (this.is2014) return { uses: limitedUses({ max: "", spent: null }) };
    return {
      uses: this._getUsesWithSpent({
        type: "class",
        name: "Umbral Form",
        includesName: true,
        max: "1",
        period: "lr",
      }),
    };
  }

}
