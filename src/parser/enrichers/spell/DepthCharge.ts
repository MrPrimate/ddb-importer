import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * DDB rolled the submerged damage with the normal damage. The cast is 7d6 thunder (+1d6 per slot
 * level above 3rd); creatures in the sphere that are submerged in a liquid take 9d6 instead, rolled
 * by the slot-free Submerged Targets save against them.
 */
export default class DepthCharge extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 7, denomination: 6, type: "thunder", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Submerged Targets",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "Creatures in the sphere submerged in a liquid, instead of the cast's damage" },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "Each creature in the sphere submerged in a liquid" },
          template: {},
        },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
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
