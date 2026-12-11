import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, limitedUses } from "../data/ActivityShapes";

/**
 * Gnashing Key (The Griffon's Saddlebag: Book Two): placed in a lock, it destroys and forces the lock
 * over 1 minute, loud enough to hear 90 feet away. It isn't used up: only against a lock with a DC
 * above 15 can it break first, a percent chance of 5 times the difference (roll the d100: at or under
 * the chance, the key breaks, the lock jams shut and the key is destroyed). DDB gives it a single use.
 */
export default class GnashingKey extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Destroy a Lock",
      activationType: "action",
      activationCondition: "Place the key in a keyhole: at the end of the minute the lock is destroyed and forced open. Against a lock with a DC above 15, the key breaks first on a d100 roll at or under 5 times (DC - 15): the lock jams shut and the key is destroyed",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        roll: activityRoll({ formula: "1d100", name: "Break Chance" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: limitedUses({ max: "" }) };
  }

}
