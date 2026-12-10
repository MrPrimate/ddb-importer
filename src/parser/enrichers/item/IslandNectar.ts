import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Island Nectar (Obojima: Tales from the Tall Grass): you regain 100 Hit Points, and as part of the
 * same Bonus Action you can make a melee weapon attack, cast a spell that targets only one creature
 * or object, or move up to your speed (by hand). The parse's formula was "+ 100".
 */
export default class IslandNectar extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "As part of the same Bonus Action: a melee weapon attack, a spell targeting only one creature or object, or a move up to your speed",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ bonus: "100", types: ["healing"] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
