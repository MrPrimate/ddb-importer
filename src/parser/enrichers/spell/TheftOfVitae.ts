import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: two Hit Point Dice are spent with the slot and rolled as Necrotic damage.
 * The caster's Temporary Hit Points (the triggering damage plus this damage, at most 15, 10 more per
 * slot level above 2nd) are entered by hand in Temporary Hit Points, since the activity knows
 * neither amount.
 */
export default class TheftOfVitae extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({ name: "Necrotic Damage", count: 2, type: "necrotic" }),
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition: "After the Necrotic damage" }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "0", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          data: {
            sort: 10,
            description: descriptionPatch({ chatFlavor: "Enter the triggering damage plus the Necrotic damage dealt as a situational bonus, to at most 15 (10 more per slot level above 2nd)." }),
          },
        },
      }),
    ];
  }

}
