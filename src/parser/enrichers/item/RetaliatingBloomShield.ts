import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Retaliating Bloom Shield (The Griffon's Saddlebag: Book One): once per dusk (DDB's use), when a Large
 * or smaller creature you can see within 5 feet misses you, a Reaction fires toxic pollen: DC 15
 * Constitution save, 3d10 Poison damage and Poisoned for 1 minute on a failure, half damage only on a
 * success (Release the Pollen, DDB's save with half damage on a success and its Poisoned effect for the
 * failure only).
 */
export default class RetaliatingBloomShield extends DDBEnricherData {

  static POLLEN = "Release the Pollen";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RetaliatingBloomShield.POLLEN,
      activationType: "reaction",
      activationCondition: "A Large or smaller creature you can see within 5 feet of you misses you with an attack roll while the shield's plates are collapsed. Apply Poisoned only on a failure",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: "5", units: "ft", special: "", override: true },
        damage: { onSave: "half" },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Retaliating Bloom Shield: Poisoned",
      activityMatch: RetaliatingBloomShield.POLLEN,
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Poisoned for 1 minute by the shield's toxic pollen.",
      },
    }];
  }

}
