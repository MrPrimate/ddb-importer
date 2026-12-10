import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Liaoningocladus boii Pseudofruit (Dr Dhrolin's Dictionary of Dinosaurs): the tree yields 1d20
 * fruits, each eaten restoring 1 hit point. A creature that swallows a seed makes a DC 12
 * Constitution save or is Poisoned for 24 hours and falls asleep for 1 minute, waking if it takes
 * damage. DDB's save applied the Poisoned condition only.
 */
export default class LiaoningocladusBoiiPseudofruit extends DDBEnricherData {

  static SEED = "Swallow a Seed";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: LiaoningocladusBoiiPseudofruit.SEED,
      activationCondition: "A creature swallows one of the fruit's large central seeds",
      overrideActivation: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Eat a Fruit", DDBEnricherData.basicDamagePart({ customFormula: "1", type: "healing" }), {
        activationType: "action",
        condition: "Eat one of the tree's red pseudofruits (it yields 1d20)",
        targetCount: "1",
        range: { value: null, units: "touch" },
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Anaesthetic: Poisoned",
        activityMatch: LiaoningocladusBoiiPseudofruit.SEED,
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 86400, description: "Poisoned for 24 hours." },
      },
      {
        name: "Anaesthetic: Asleep",
        activityMatch: LiaoningocladusBoiiPseudofruit.SEED,
        statuses: ["Unconscious"],
        options: { transfer: false, durationSeconds: 60, description: "Asleep for 1 minute. It awakens if it takes damage." },
      },
    ];
  }

}
