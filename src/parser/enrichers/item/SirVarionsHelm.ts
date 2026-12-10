import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Sir Varion's Helm (The Griffon's Saddlebag: Book Two): you can hold your breath three times as long
 * (by hand). Once per dawn (DDB's use), when you make a saving throw against being frightened, you add
 * a d6 to it (Fearless).
 */
export default class SirVarionsHelm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fearless",
      activationType: "special",
      activationCondition: "You make a saving throw against being frightened: add the roll to the save",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d6", name: "Bonus to the Save" },
      } as Partial<I5eActivity>,
    };
  }

}
