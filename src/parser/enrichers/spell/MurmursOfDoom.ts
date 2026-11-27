import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The dirge's aura is a 30-foot emanation; when it starts, and at the start of each of the caster's
 * turns, one creature in it makes a Constitution save, taking 3d8 Necrotic on a failure and
 * nothing on a success (DDB halved it). Cast is the first save, Turn Start Dirge the later ones.
 */
export default class MurmursOfDoom extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        damage: { onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null })] },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "One creature in the aura" }, template: {} },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Turn Start Dirge",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "At the start of each of your turns, one creature in the aura" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "One creature in the aura" }, template: {} },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: true,
          onSave: "none",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "necrotic", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
