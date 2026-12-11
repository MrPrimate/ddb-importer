import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The cast is a self utility: +15 feet of walking speed for the duration. The melee spell attack
 * (6d6 fire, +1d6 per slot level above 5th) is the slot-free Burning Touch, made as part of the
 * casting and then as an action on each later turn, and the 2d6 temporary hit points at the start
 * of each of the caster's turns are a slot-free turn-start heal.
 */
export default class Feverskin extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: SELF_TARGET,
        range: SELF_RANGE,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Burning Touch",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("As part of the casting, then as an action on each later turn"),
        build: {
          noeffect: true,
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "fire", scalingMode: "whole", scalingNumber: 1 }),
          ],
          generateRange: true,
          rangeOverride: rangePatch({ units: "touch", override: true }),
        },
        overrides: {
          data: {
            sort: 2,
            attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
          },
        },
      }),
      slotFreeActivity({
        name: "Turn Start Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: activityActivation({ type: "turnStart", value: 1 }),
        target: SELF_TARGET,
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Feverskin",
        activityMatch: "Cast",
        options: {
          description: "Your walking speed increases by 15 feet and you gain 2d6 temporary hit points at the start of each of your turns. As an action on each of your turns you can make the burning melee spell attack again.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("15", 20, "system.attributes.movement.speeds.walk"),
        ],
      },
    ];
  }

}
