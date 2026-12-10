import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Gloves of Healing (The Griffon's Saddlebag: Book Two): when you cast a spell of 1st level or higher
 * that restores hit points, or use a healer's kit to stabilize or restore hit points, one target
 * regains extra hit points equal to your proficiency bonus (a heal in place of DDB's utility). A
 * creature can regain these extra hit points only once per short or long rest (tracked by hand).
 */
export default class GlovesOfHealing extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Extra Healing",
      activationType: "special",
      activationCondition: "You cast a spell of 1st level or higher that restores hit points, or use a healer's kit to stabilize or restore hit points: one target regains these extra hit points. A creature can't do so again until it finishes a short or long rest",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        range: { value: null, units: "spec", special: "A target of the spell or healer's kit", override: true },
        duration: instantDuration(),
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@prof", types: ["healing"] }),
      },
    };
  }

}
