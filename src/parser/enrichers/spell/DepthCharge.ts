import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the submerged damage with the normal damage. The cast is 7d6 thunder (+1d6 per slot
 * level above 3rd); creatures in the sphere that are submerged in a liquid take 9d6 instead, rolled
 * by the slot-free Submerged Targets save against them.
 */
export default class DepthCharge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 7, denomination: 6, type: "thunder", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Submerged Targets",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Creatures in the sphere submerged in a liquid, instead of the cast's damage",
        }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature in the sphere submerged in a liquid",
          template: templatePatch(),
          override: true,
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 9, denomination: 6, type: "thunder", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      }),
    ];
  }

}
