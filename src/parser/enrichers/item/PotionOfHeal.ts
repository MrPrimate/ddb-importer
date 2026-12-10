import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/** Potion of Heal (Grim Hollow Campaign Guide): you regain all your Hit Points. */
export default class PotionOfHeal extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@attributes.hp.max", types: ["healing"] }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
