import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Exertion (Obojima: Tales from the Tall Grass): you can take another action this round, at
 * initiative count 1. Drinking is self and instantaneous, the extra action named in its condition
 * (the parse targeted a touched creature for a round with no count).
 */
export default class PotionOfExertion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      activationCondition: "Take another action this round, at initiative count 1",
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
