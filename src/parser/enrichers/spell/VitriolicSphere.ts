import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activationPatch, damagePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class VitriolicSphere extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        name: "Save",
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 10,
              denomination: 4,
              type: "acid",
              scalingMode: "whole",
              scalingNumber: 2,
            }),
          ],
        }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "radius", size: "20", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Secondary Acid Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activationPatch({ type: "special", condition: "End of next turn" }),
        target: null,
        build: {
          generateDamage: true,
          generateAttack: false,
          onsave: false,
          noeffect: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 5,
              denomination: 4,
              type: "acid",
            }),
          ],
        },
      }),
    ];
  }
}
