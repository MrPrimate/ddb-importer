import DDBEnricherData from "../../data/DDBEnricherData";
import { targetPatch } from "../../data/ActivityShapes";

export default class RageOfTheWilds extends DDBEnricherData {

  // the options are modelled on this feature, so DDB's options are not built as documents
  override get noChoiceBuild(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      name: "Owl",
      activationType: "special",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ["Bear", "Eagle", "Wolf"].map((name) => {
      return {
        init: {
          name,
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: {
            type: "special",
          },
          targetOverride: targetPatch({
            type: "self",
          }),
        },
      };
    });
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bear",
        options: {
        },
        activityMatch: "Bear",
        changes: DDBEnricherData.allDamageTypes(["force", "necrotic", "psychic", "radiant"]).map((damage) => {
          return DDBEnricherData.ChangeHelper.damageResistanceChange(damage);
        }),
      },
      {
        name: "Eagle",
        options: {
        },
        activityMatch: "Eagle",
        changes: [
        ],
      },
      {
        name: "Wolf",
        options: {
          description: `Allies have Advantage on attack rolls against your enemies within 5 ft .`,
        },
        activityMatch: "Wolf",
        changes: [
        ],
      },
    ];
  }

}
