import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieCastActivities } from "./_HitDiceSpell";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, descriptionPatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: two Hit Point Dice are spent with the slot (not rolled), one cast per die
 * size, and the caster has Half Cover while the shield lasts. Temporary Hit Points is the 5 for each
 * creature within 30 feet below its Hit Point maximum, the caster included; the card says how to add
 * the rest up to the cap.
 */
export default class SanguineShield extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 2, target: SELF_TARGET }),
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "special", value: 1, condition: "Part of the casting" }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "5", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          data: {
            sort: 10,
            description: descriptionPatch({ chatFlavor: "5 for each creature within 30 feet below its Hit Point maximum, you included: add 5 as a situational bonus for each after the first, to at most 15 (5 more for each two slot levels above 2nd)." }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sanguine Shield",
        statuses: ["coverHalf"],
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "You have Half Cover while you have Temporary Hit Points from the spell; they are lost when it ends.",
        },
      },
    ];
  }

}
