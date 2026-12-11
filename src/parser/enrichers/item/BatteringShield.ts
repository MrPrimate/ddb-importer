import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Battering Shield (Explorer's Guide to Wildemount): +1 AC on top of the shield's own (DDB's), and 3
 * charges, 1d3 back at dawn (DDB's uses). After shoving a creature within reach at least 5 feet, 1
 * charge pushes it 10 feet farther, knocks it prone, or both.
 */
export default class BatteringShield extends DDBEnricherData {

  static PUSH = "Battering Push";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(BatteringShield.PUSH, {
        condition: "While holding the shield you push a creature within your reach at least 5 feet: push it an additional 10 feet, knock it prone, or both",
        charges: "1",
        targetCreature: true,
        range: feetRange("5"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Battering Shield: Prone",
        activityMatch: BatteringShield.PUSH,
        statuses: ["Prone"],
        options: {
          transfer: false,
          durationSeconds: null,
        },
      },
    ];
  }

}
