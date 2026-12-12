import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieDamageActivities } from "./_HitDiceSpell";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: four Hit Point Dice are spent with the slot, and each creature in the
 * Cylinder makes a Constitution save against those dice plus the spellcasting modifier as Necrotic
 * damage, one save per die size. Temporary Hit Points is the caster's 10 for each failed save; the
 * card says how to add the rest.
 */
export default class CircleOfScarlet extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({ name: "Cast Spell", count: 4, type: "necrotic", bonus: "@mod", save: "con" }),
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Creatures fail the saving throw against the spell",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "10", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          data: {
            sort: 10,
            description: descriptionPatch({ chatFlavor: "10 Temporary Hit Points for each creature that failed the save: add 10 as a situational bonus for each failure after the first." }),
          },
        },
      }),
    ];
  }

}
