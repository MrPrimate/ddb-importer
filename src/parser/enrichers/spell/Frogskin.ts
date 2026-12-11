import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, activitySave, attackPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The cast is a self utility applying Slimy (advantage against being grappled or restrained and
 * disadvantage on the caster's own grapples, a reminder: no flag is limited to those checks). The
 * melee spell attack (3d10 poison, poisoned until the end of the caster's next turn) is the
 * slot-free Frog Touch, made as part of the casting and as an action on later turns. Slime Save is
 * the Constitution save each grappling or grappled creature makes at the start of its turns (3d10
 * poison, half on a success). Both damages grow by 1d10 per slot level above 4th.
 */
export default class Frogskin extends DDBEnricherData {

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
        name: "Frog Touch",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("As part of the casting, then as an action on each later turn"),
        build: {
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "poison", scalingMode: "whole", scalingNumber: 1 }),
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
        name: "Slime Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of each turn of a creature grappling you or that you are grappling",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateRange: true,
          rangeOverride: rangePatch({ units: "touch", override: true }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "poison", scalingMode: "whole", scalingNumber: 1 }),
          ],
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
        name: "Frogskin: Slimy",
        activityMatch: "Cast",
        options: {
          // the spell's own duration, not the turn edge in the spell text
          expiry: null,
          description: "Advantage on checks and saving throws to avoid being grappled or restrained, and disadvantage on your attempts to grapple. Each creature grappling you, or that you are grappling, makes a Constitution saving throw at the start of each of its turns, taking poison damage on a failure or half on a success. As an action on each of your turns you can make the poisonous melee spell attack again.",
        },
      },
      {
        name: "Frogskin: Poisoned",
        activityMatch: "Frog Touch",
        statuses: ["Poisoned"],
        options: {
          expiry: "sourceEnd",
          description: "Poisoned until the end of the caster's next turn.",
        },
      },
    ];
  }

}
