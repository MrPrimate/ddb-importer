import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange } from "../data/ActivityShapes";

/**
 * Servitude Choker (The Griffon's Saddlebag: Book One): a Magic action drapes the necklace on a Small
 * or smaller nonmagical object under 50 pounds, animating it as a mindless servant (AC 10, Speed 20)
 * for up to 8 hours or until it takes damage (Animate Servant, in place of DDB's 60-foot utility). A
 * Bonus Action commands it within 60 feet (Command the Servant). Afterward the necklace rests 1d8 hours
 * (Animate Servant's roll).
 */
export default class ServitudeChoker extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Animate Servant",
      activationCondition: "Drape the necklace around a Small or smaller nonmagical object weighing under 50 pounds that isn't attached to or carried by anything. It can't attack, activate magic items or carry more than 10 pounds. Afterward the necklace can't be used again for the rolled number of hours: restore its use by hand",
      overrideActivation: true,
      addActivityConsume: true,
      noConsumeTargets: false,
      targetType: "object",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "8" }),
        roll: { prompt: false, visible: true, formula: "1d8", name: "Hours Before Reuse" },
        uses: { spent: 0, max: "1", recovery: [] },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Command the Servant", {
        activationType: "bonus",
        condition: "The servant is within 60 feet: it performs a simple task a Human servant could do until done, then waits. It does nothing if the task would endanger it or take it more than 60 feet away",
        range: { value: "60", units: "ft" },
        targetCreature: true,
      }),
    ];
  }

  // the use is restored by hand, so a re-import keeps it spent
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
