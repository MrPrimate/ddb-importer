import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Rocborne Rod (The Griffon's Saddlebag: Book One): 5 charges, 1d4 + 1 back at dawn (DDB's). A Magic
 * action and a charge raise a 20-foot-radius, 60-foot-high Cylinder of wind on a point within 5 feet:
 * Large and smaller creatures make a DC 15 Strength save or are launched 30 feet up (Updraft, DDB's
 * save given its Cylinder). A Reaction while falling, or a Magic action, and a charge summon wings that
 * slow your fall to 10 feet per round (20 over 200 pounds) with a 40-foot Fly Speed for horizontal or
 * downward movement and no fall damage (Roc Wings).
 */
export default class RocborneRod extends DDBEnricherData {

  static WINGS = "Roc Wings";

  override get activity(): IDDBActivityData {
    return {
      name: "Updraft",
      activationCondition: "Hold the rod aloft. Creatures that fail are launched 30 feet upward before crashing to the ground, as are objects under 200 pounds. You can choose to succeed or fail; failing with the wings summoned launches you 60 feet",
      overrideActivation: true,
      data: {
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "Large or smaller creatures" },
          template: { count: "", contiguous: false, type: "cylinder", size: "20", width: "", height: "60", units: "ft" },
        },
        range: { value: "5", units: "ft", special: "", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(RocborneRod.WINGS, {
        activationType: "reaction",
        condition: "You are falling (or take a Magic action instead): handles extend from the rod and wings appear above it. They vanish at the end of the fall, or of your next fall if summoned as a Magic action",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until the end of the fall" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Rocborne Rod: Roc Wings",
      activityMatch: RocborneRod.WINGS,
      changes: [DDBEnricherData.ChangeHelper.upgradeChange("40", 20, "system.attributes.movement.speeds.fly")],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "You descend 10 feet per round (20 if you weigh more than 200 pounds) and can move horizontally or downward with a Fly Speed of 40 feet, but not upward without a strong updraft. You take no damage when you land.",
      },
    }];
  }

}
