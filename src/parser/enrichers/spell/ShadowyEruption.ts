import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch } from "../data/ActivityShapes";

/**
 * DDB put both options' damage on one Dexterity save. Each option is its own cast in the 20-foot
 * sphere: The Darkness Hides Terrors (Dexterity, 4d8 Psychic, a failed save spends its Reaction
 * fleeing) and Tomb of Shadows (Constitution, 4d8 Necrotic, a failed save reduces its Speed by 20
 * feet). Both deal half on a success and 1d8 more per slot level above 3rd. The spell gives the
 * Speed reduction no duration, so the effect is removed by hand.
 */
export default class ShadowyEruption extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "The Darkness Hides Terrors",
      data: {
        sort: 1,
        save: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "psychic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Tomb of Shadows", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2 } },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shadowy Eruption: Tomb of Shadows",
        activityMatch: "Tomb of Shadows",
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("-20"),
        ],
        options: {
          durationSeconds: null,
          description: "Your Speed is reduced by 20 feet.",
        },
      },
    ];
  }

}
