import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Harm (Grim Hollow Campaign Guide): roll 1d4, which becomes your new Hit Point total (set
 * by hand). Given to a creature at 0 Hit Points, it instantly suffers a Death Saving Throw failure
 * and begins dying if it was Stable.
 */
export default class PotionOfHarm extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Your Hit Point total becomes the roll. A creature at 0 Hit Points instead suffers a Death Saving Throw failure and begins dying if it is Stable",
      data: {
        roll: { prompt: false, visible: true, formula: "1d4", name: "New Hit Point Total" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
