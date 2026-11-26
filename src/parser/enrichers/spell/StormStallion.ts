import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * DDB built the charge as a melee spell attack beside a save. Each creature in the stallion's
 * 60-foot path makes a Dexterity save for 6d8 bludgeoning (+1d8 per slot level above 4th), half on
 * a success. A Medium or smaller creature in the space where it appears saves (Carry Save,
 * slot-free, no damage) or is carried along instead.
 */
export default class StormStallion extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Charge",
      data: {
        save: { ability: ["dex"], dc: { calculation: "spellcasting", formula: "" } },
        damage: {
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 6, denomination: 8, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "line", size: "60", width: "5", height: "", units: "ft" },
        },
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Carry Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "A Medium or smaller creature where the stallion appears; it can choose to fail" },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["dex"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: false,
        },
      }),
    ];
  }

}
