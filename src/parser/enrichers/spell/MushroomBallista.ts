import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, savePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB rolled the ammunition's hit as the cast. The cast imbues one to three pieces of ammunition (a
 * utility). When one hits, Mushroom Hit is the extra 1d6 poison (slot-free, and it doubles on a
 * critical hit as it rides the weapon hit), and Push Save the Dexterity save against being pushed
 * back up to 15 feet.
 */
export default class MushroomBallista extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Imbue Ammunition",
      removeDamageParts: true,
      data: {
        save: savePatch({ ability: [] }),
        target: targetPatch({
          type: "object",
          count: "3",
          choice: false,
          special: "One to three pieces of ammunition",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Mushroom Hit",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A ranged weapon attack with the ammunition hits",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "poison", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { allowCritical: true },
      }),
      slotFreeActivity({
        name: "Push Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "After the poison damage; a failure pushes the creature back the damage taken (to the nearest 5 feet, up to 15)",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: false,
        },
      }),
    ];
  }

}
