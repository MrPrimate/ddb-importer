import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Inspector's Silverware (The Griffon's Saddlebag: Book Two): a knife, a spoon and a fork of 1
 * charge each, so 3 for the set. A piece touching poisoned food or drink loses its charge and
 * tarnishes: DDB's utility, made the 1-charge spend. A charge comes back only when a creature holding
 * the piece is targeted by lesser restoration or similar magic (one piece per spell), so the pool has
 * no recovery period.
 */
export default class InspectorsSilverware extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Detect Poison",
      activationType: "special",
      activationCondition: "A charged piece touches poisonous food or drink (natural or magical): it loses its charge and tarnishes. A piece regains its charge when a creature holding it is targeted by a lesser restoration spell or similar magic (one piece per spell)",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
