import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange } from "../data/ActivityShapes";

/**
 * Ring of the Fowl Sentinel (The Griffon's Saddlebag: Book One): a Magic action taps the ring to the
 * beak of a chicken or rooster that isn't Hostile, charming it for 8 hours as a sentry (Tap the Beak,
 * DDB's utility with a Charmed effect). Its sentry statistics and cry are text. One at a time.
 */
export default class RingOfTheFowlSentinel extends DDBEnricherData {

  static TAP = "Tap the Beak";

  override get activity(): IDDBActivityData {
    return {
      name: RingOfTheFowlSentinel.TAP,
      activationCondition: "A chicken or rooster that isn't Hostile toward you. Only one creature can be charmed by the ring at a time; tapping it again ends the condition without a cry",
      overrideActivation: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ring of the Fowl Sentinel: Sentinel",
      activityMatch: RingOfTheFowlSentinel.TAP,
      statuses: ["Charmed"],
      changes: [
        DDBEnricherData.ChangeHelper.movementMultiplierChange(0),
        DDBEnricherData.ChangeHelper.addChange("3", 20, "system.skills.prc.roll.bonus"),
      ],
      options: {
        transfer: false,
        durationSeconds: 28800,
        description: "Charmed for 8 hours: AC 10, HP 1, Speed 0, a +3 bonus to Wisdom (Perception) checks, and quiet. Ends early if it sees another Small or larger creature it hasn't seen before, when it lets out a cry heard up to 150 feet away.",
      },
    }];
  }

}
