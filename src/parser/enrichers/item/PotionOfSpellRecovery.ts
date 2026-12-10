import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Spell Recovery (The Griffon's Saddlebag: Book One): drinking it recovers expended spell
 * slots of levels 1 to 5 with a combined level up to 1d3 + 3 (Drink: a roll for the total, the slots
 * restored by hand).
 */
export default class PotionOfSpellRecovery extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Recover expended spell slots of your choice of levels 1-5 whose combined level is no more than the roll",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        roll: { prompt: false, visible: true, formula: "1d3 + 3", name: "Combined Spell Slot Levels" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
