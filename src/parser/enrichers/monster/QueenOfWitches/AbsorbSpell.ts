import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Absorb Spell: the reaction counters a spell cast within 30 feet, and the Queen regains 5 hit points
 * for each level of a spell she counters. The counter stays the reaction's utility; the heal is her
 * own, rolled once per level of the countered spell.
 */
export default class AbsorbSpell extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      this.extra("Regain Hit Points", "ddbAbsorbSpellHl", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        generateHealing: true,
        healingPart: this.damage("5", "healing"),
        activationOverride: specialActivation("The Queen successfully counters a spell: 5 hit points for each level of the spell"),
        targetOverride: selfTarget(),
        rangeOverride: selfRange(),
      }),
    ];
  }

}
