import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Up to four creatures on the ground make the Dexterity save: a failure takes 3d10 Piercing and is
 * impaled, Restrained aloft for the duration; a success takes nothing (DDB halved it and rolled the
 * ongoing 1d10 with it). The 1d10 at the start of each impaled creature's turn is the slot-free
 * Impaled Damage, and Break Free is its action's Strength (Athletics) check against the spell DC.
 * Both damages grow 1d10 per slot level above 3rd.
 */
export default class OsseousImpalement extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, type: "piercing", scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: {
        sort: 1,
        damage: { onSave: "none" },
        target: targetPatch({
          type: "creature",
          count: "4",
          choice: true,
          special: "Creatures on the ground you can see",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Impaled Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of an impaled creature's turns",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Break Free",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: actionActivation("An impaled creature; a success breaks the spike and frees it"),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { associated: ["ath"], ability: "str", dc: { calculation: "spellcasting", formula: "" } },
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
        name: "Osseous Impalement: Impaled",
        activityMatch: "Cast",
        statuses: ["Restrained"],
        options: {
          expiry: null,
          description: "A bone spike impales you and holds you Restrained 5 feet in the air for the duration, dealing Piercing damage at the start of each of your turns. As an action you can make a Strength (Athletics) check against the caster's spell save DC, breaking the spike and freeing yourself on a success.",
        },
      },
    ];
  }

}
