import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, rangePatch } from "../data/ActivityShapes";

/**
 * DDB rolled a claw and the Temporary Hit Points as the cast, the heal with a duration that would
 * start a second concentration. Cast grows the claws; Claw is the slot-free Unarmed Strike (1d6
 * Slashing, with the spellcasting modifier the spell says to use) and Temporary Hit Points the
 * spellcasting modifier gained each time it deals damage.
 */
export default class VampiricClaws extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: SELF_TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Claw",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("An Unarmed Strike while the spell lasts"),
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "5", override: true }),
          generateAttack: true,
          attackData: { ability: "spellcasting", type: "melee", classification: "weapon" },
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", type: "slashing", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Your Unarmed Strike deals damage; they are lost when the spell ends",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateDamage: false,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@mod", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

}
