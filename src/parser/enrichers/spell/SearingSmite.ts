import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, durationPatch, specialActivation } from "../data/ActivityShapes";

export default class SearingSmite extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Initial Damage",
      allowCritical: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              types: ["fire"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Save vs Ongoing Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateSave: true,
          saveOverride: activitySave({
            ability: ["con"],
            calculation: "spellcasting",
          }),
          generateDamage: true,
          // 2014: only the hit's damage grows with the slot; 2024: all of it does
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              type: "fire",
              scalingMode: this.is2014 ? "none" : "whole",
              scalingNumber: 1,
            }),
          ],
          noeffect: true,
          noSpellslot: true,
          activationOverride: specialActivation("Start of the creatures turn"),
        },
        overrides: {
          data: {
            // 2024 burns before the save; 2014 burns only on a failed one
            damage: damagePatch({ onSave: this.is2014 ? "none" : "full" }),
            save: activitySave({
              ability: ["con"],
              calculation: "spellcasting",
            }),
          },
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "On fire from Searing Smite",
      },
    ];
  }
}
