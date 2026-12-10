import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Sleepytime Sheep Stuffy (The Griffon's Saddlebag: Book Two): a willing creature holding it can use
 * an action and the command word to fall asleep at once (unconscious until woken). It can't be used
 * again for 8 hours, a wait dnd5e has no recovery period for, so its one use is restored by hand. DDB's
 * 8-hour duration was the wait.
 */
export default class SleepytimeSheepStuffy extends DDBEnricherData {

  static SLEEP = "Fall Asleep";

  override get activity(): IDDBActivityData {
    return {
      name: SleepytimeSheepStuffy.SLEEP,
      activationType: "action",
      activationCondition: "A willing creature holding the stuffy speaks its command word. Restore the use by hand after 8 hours",
      targetType: "self",
      noTemplate: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [] },
        range: selfRange(),
        duration: { value: "", units: "spec", special: "Until woken", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sleepytime Sheep Stuffy: Asleep",
      activityMatch: SleepytimeSheepStuffy.SLEEP,
      statuses: ["Unconscious"],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Asleep until woken." },
    }];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
