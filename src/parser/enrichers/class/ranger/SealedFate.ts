import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, activityConsumption, itemUsesTarget, spellSlotTarget, usesPatch } from "../../data/ActivityShapes";

export default class SealedFate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Marked for Death",
      activationType: "special",
      activationCondition: "Use Omen of Doom and choose to mark the target",
      addItemConsume: true,
      targetType: "creature",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Marked for Death",
        statuses: ["Marked"],
        options: {
          durationSeconds: 60,
          description: "Vulnerable to damage dealt by the grim and to the extra damage you deal with Omen of Doom.",
        },
        changes: [
          // DDBEnricherData.ChangeHelper.damageVulnerabilityChange("vulnerable"),
        ],
      },
    ];
  }


  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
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
          consumptionOverride: activityConsumption({
            targets: [itemUsesTarget(-1), spellSlotTarget("4", "1", { scalingMode: "level" })],
            scaling: "6",
          }),
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({
        max: "1",
        recovery: [{
          period: "lr",
          type: "recoverAll",
        }],
      }),
    };
  }

}
