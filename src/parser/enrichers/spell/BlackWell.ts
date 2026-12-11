import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, activityTarget, activityTemplate, savePatch } from "../data/ActivityShapes";

/**
 * DDB rolls the 6d8 on a Strength save with both conditions as the cast. The cast only places the
 * well; the saves come later, so each is a slot-free activity:
 * - Pull Save (Strength): a creature that starts its turn within 90 feet, pulled 50 feet (+5 per
 *   slot level above 6th) toward the well on a failure.
 * - Enter Well (Constitution): 6d8 necrotic (+1d8 per slot level above 6th), Stunned, or half and
 *   Incapacitated on a success.
 * - Inside Save (Constitution): a creature that starts its turn inside, Stunned or Incapacitated.
 * The conditions last until the creature's next turn starts, when it saves again if still inside,
 * and end with the spell.
 */
export default class BlackWell extends DDBEnricherData {

  static ANY_TARGET: I5eActivityTarget = { override: true, affects: { count: "", type: "creature", choice: false, special: "" }, template: {} };

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        save: savePatch({ ability: [] }),
        // the well is 5 feet in diameter, and a sphere template's size is its radius
        target: activityTarget({
          type: "",
          template: activityTemplate({ type: "sphere", size: "2.5" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const conSave = { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } };
    return [
      slotFreeActivity({
        name: "Pull Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature other than you starts its turn within 90 feet of the well; pulled 50 feet toward it on a failure (+5 feet per slot level above 6th)",
        }),
        target: BlackWell.ANY_TARGET,
        build: {
          noeffect: true,
          generateSave: true,
          generateDamage: false,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
        },
      }),
      slotFreeActivity({
        name: "Enter Well",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature is pulled into the well (again after leaving it)",
        }),
        target: BlackWell.ANY_TARGET,
        build: {
          generateSave: true,
          saveOverride: conSave,
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
      slotFreeActivity({
        name: "Inside Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature starts its turn inside the well",
        }),
        target: BlackWell.ANY_TARGET,
        build: {
          generateSave: true,
          generateDamage: false,
          saveOverride: conSave,
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const options: IDDBEffectOptions = { expiry: "targetStart" };
    return [
      {
        name: "Black Well: Stunned",
        activitiesMatch: ["Enter Well", "Inside Save"],
        statuses: ["Stunned"],
        options: {
          ...options,
          description: "Stunned inside the well until the start of your next turn, when you save again if still inside.",
        },
      },
      {
        name: "Black Well: Incapacitated",
        activitiesMatch: ["Enter Well", "Inside Save"],
        statuses: ["Incapacitated"],
        onSave: true,
        options: {
          ...options,
          description: "Incapacitated inside the well until the start of your next turn; it ends at once if you leave the well.",
        },
      },
    ];
  }

}
