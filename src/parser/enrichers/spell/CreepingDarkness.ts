import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, activityTarget, activityTemplate, savePatch, spellcastingCheck, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The mass fills up to three 10-foot cubes of difficult terrain. Nothing is rolled as it appears:
 * a creature the darkness moves into, or one in the area at the start of its turn, saves (Turn Save,
 * slot-free) against 6d6 necrotic and Restrained, or half and free on a success. The Turn Save
 * joins the concentration so the restraint ends with the spell, and a restrained creature can use
 * its action on a Strength check against the spell save DC (Escape). The dim light and the mass's
 * movement are left to the table.
 */
export default class CreepingDarkness extends DDBEnricherData {

  static necrotic(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, type: "necrotic", scalingMode: "none", scalingNumber: null });
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        save: savePatch({ ability: [] }),
        behaviors: [DDBEnricherData.BehaviorHelper.difficultTerrain()],
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ count: "3", contiguous: true, type: "cube", size: "10" }),
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature in the area at the start of its turn, or one the darkness moves into",
        }),
        target: targetPatch({ type: "creature", count: "", choice: false, special: "", template: templatePatch(), override: true }),
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [CreepingDarkness.necrotic()],
        },
        overrides: {
          data: { flags: { ddbimporter: { joinConcentration: true } } },
        },
      }),
      slotFreeActivity({
        name: "Escape",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A restrained creature uses its action to free itself",
        }),
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: spellcastingCheck("str"),
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Creeping Darkness: Restrained",
        activityMatch: "Turn Save",
        statuses: ["Restrained"],
        options: {
          description: "Restrained and dragged along with the darkness while a cube of it occupies your space. Use your action on a Strength check against the spell save DC to free yourself.",
        },
      },
    ];
  }

}
