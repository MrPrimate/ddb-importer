import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";

/**
 * Grim Hollow blood magic: three Hit Point Dice (one more per slot level above 3rd) are spent with the
 * slot, and their roll is the pounds of iron drawn from the caster's blood, one cast per die size.
 */
export default class ExtractIron extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieCastActivities({ count: 3, perLevel: true, roll: { name: "Pounds of Iron" }, target: SELF_TARGET });
  }

}
