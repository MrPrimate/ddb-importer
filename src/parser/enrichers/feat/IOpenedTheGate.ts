import DDBEnricherData from "../data/DDBEnricherData";
import { specialActivation } from "../data/ActivityShapes";

/**
 * Cthulhu by Torchlight I Opened the Gate. Foul Arcana's Paralyzed half is its own activity, used
 * after the boosted spell is cast (see FoulArcana for why the two are split); it spends nothing,
 * since the DDB action's use already paid for the benefit. Languages come from DDB.
 */
export default class IOpenedTheGate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          id: "ddbIOtGFoulPara1",
          name: "Foul Arcana: Paralyzed",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: specialActivation("After you cast the spell boosted by Foul Arcana"),
        },
        overrides: {
          targetType: "self",
          rangeSelf: true,
          noConsumeTargets: true,
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Foul Arcana: Paralyzed",
        activityMatch: "Foul Arcana: Paralyzed",
        statuses: ["paralyzed"],
        options: {
          expiry: "sourceStart",
          description: "You have the Paralyzed condition until the start of your next turn.",
        },
      },
    ];
  }

}
