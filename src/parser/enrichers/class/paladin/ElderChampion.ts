import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation } from "../../data/ActivityShapes";

export default class ElderChampion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Activate Elder Champion",
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      addItemConsume: true,
      activationType: "bonus",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Regain HP",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "10", type: "healing" }),
        },
        overrides: {
          targetType: "self",
          activationType: "turnStart",
          activationCondition: "Start of your turn",
          noConsumeTargets: true,
        },
      },
      {
        init: {
          name: "Spend Spell Slot to Restore Use",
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
          consumptionOverride: {
            targets: [
              {
                type: "itemUses",
                target: "",
                value: -1,
                scaling: { mode: "", formula: "" },
              },
              {
                type: "spellSlots",
                value: "1",
                target: "5",
                scaling: { allowed: false, max: "" },
              },
            ],
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const uses = this._getUsesWithSpent({ type: "class", name: "Imbue Aura of Protection", max: "1", period: "lr" });
    return {
      uses,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Diminish Defiance",
      options: {
        description: "Enemies in the aura have Disadvantage on saving throws against your spells and Channel Divinity options.",
      },
      activitiesMatch: ["Activate Elder Champion"],
    }];
  }

}
