import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Paralyzing Bolt (Grim Hollow Campaign Guide): a creature that takes damage from the bolt makes a
 * DC 15 Constitution save or has the Paralyzed condition until the end of your next turn (DDB's
 * save), which follows the hit rather than being an action of its own. Once it hits, the bolt is no
 * longer magical.
 */
export default class ParalyzingBolt extends DDBEnricherData {

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Paralyzing Venom",
      activationType: "special",
      activationCondition: "A creature takes damage from this bolt",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "The creature hit", override: true },
        duration: specialDuration("Until the end of your next turn"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Paralyzing Bolt: Paralyzed",
      activityMatch: "Paralyzing Venom",
      statuses: ["Paralyzed"],
      options: { transfer: false, durationSeconds: 12, expiry: "sourceEnd" },
    }];
  }

}
