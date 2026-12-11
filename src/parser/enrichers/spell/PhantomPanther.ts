import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation } from "../data/ActivityShapes";

/**
 * DDB rolled both damage parts on the save and scaled the 8d6 by "1d6 + 3". The save deals 8d6 Force
 * (1d6 more per slot level above 3rd), half on a success, which ends the spell; a failure Restrains
 * the target until the spell ends. The restrained target takes 2d6 Force at the start of each of its
 * turns (Start of Turn Damage), and it or a creature within its reach can use an action for a
 * Strength (Athletics) check against the spell save DC to end the spell (Escape Check).
 */
export default class PhantomPanther extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, type: "force", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Start of Turn Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The restrained target starts its turn",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "force", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { allowCritical: false, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Escape Check",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("The target, or a creature within its reach, tries to end the spell"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "str", associated: ["ath"], dc: { calculation: "spellcasting", formula: "" } },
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
        name: "Phantom Panther: Restrained",
        activityMatch: "Cast",
        statuses: ["Restrained"],
        options: {
          description: "A spectral panther pins you. You take 2d6 Force damage at the start of each of your turns. You, or a creature within your reach, can take an action to make a Strength (Athletics) check against the caster's spell save DC, ending the spell on a success.",
        },
      },
    ];
  }

}
