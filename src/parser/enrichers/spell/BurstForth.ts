import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic: seven Hit Point Dice (one more per slot level above 7th) are spent with the
 * slot, and the creature the caster bursts from makes a Constitution save against those dice plus
 * the spellcasting modifier as Necrotic damage, one save per die size. The teleport is by hand.
 */
export default class BurstForth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieDamageActivities({ name: "Cast Spell", count: 7, type: "necrotic", bonus: "@mod", perLevel: true, save: "con" });
  }

}
