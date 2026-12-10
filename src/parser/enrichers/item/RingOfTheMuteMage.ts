import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ring of the Mute Mage (The Griffon's Saddlebag: Book Two): once per dawn (DDB's use), a spell of 3rd
 * level or lower that requires only verbal components can be cast with somatic ones instead (Silent
 * Casting, DDB's utility renamed); not for a spell whose target must hear its verbal component.
 */
export default class RingOfTheMuteMage extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Silent Casting",
      activationType: "special",
      activationCondition: "When you cast a spell of 3rd level or lower that requires only verbal components: cast it using somatic components instead. No benefit for a spell that requires a target to hear its verbal component",
      overrideActivation: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
