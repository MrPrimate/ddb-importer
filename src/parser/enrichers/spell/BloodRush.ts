import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieHealActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";

/**
 * Grim Hollow blood magic: one Hit Point Die (one more per slot level above 1st) is spent with the
 * slot and rolled twice, healing the total plus the spellcasting modifier, one heal per die size.
 * dnd5e cannot make the extra dice optional, so a higher slot always spends them.
 */
export default class BloodRush extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieHealActivities({
      name: "Cast Spell",
      count: 1,
      bonus: "@mod",
      perLevel: true,
      rollsPerDie: 2,
      target: SELF_TARGET,
    });
  }

}
