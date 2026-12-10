import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Gunslinger Marksman's Luck, the "Marksman's Luck: Enhanced Critical" DDB action: a Critical Hit
 * with a Ranged weapon drops the target's Speed to 0 until the end of its next turn, applied from
 * the activity to the creature that was hit.
 */
export default class MarksmansLuckEnhancedCritical extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You score a Critical Hit with a Ranged weapon",
      targetType: "creature",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "The creature you hit", override: true }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Enhanced Critical: Speed 0",
        activityMatch: "Marksman's Luck: Enhanced Critical",
        // targetEnd is skipped on the turn it lands, so a hit on the target's own turn (a reaction)
        // still lasts through its next one, as the text reads
        options: {
          expiry: "targetEnd",
          description: "Speed is 0 until the end of this creature's next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 100),
        ],
        daeStackable: "noneName",
      },
    ];
  }

}
