import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * DDB rolled the save and damage on the cast. The cast infects the target, which makes a
 * Constitution save at the start of each of its turns (Turn Start Save): 1d12 Necrotic on a failure,
 * half on a success, 1d12 more for every two slot levels above 1st. Three successes end the spell,
 * counted by hand. There is no midi OverTime: it could only roll the 1st-level 1d12, not the dice of a
 * higher slot, so the Turn Start Save is used each turn instead.
 */
export default class Infect extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A creature you can see" },
          template: {},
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
        name: "Turn Start Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "special", value: 1, condition: "The start of each of the infected creature's turns; three successes end the spell" },
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: { ability: ["con"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, type: "necrotic", scalingMode: "half", scalingNumber: 1 }),
          ],
        },
        overrides: { data: { sort: 2, damage: { onSave: "half" } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Infect: Infected",
        activityMatch: "Cast",
        options: {
          description: "At the start of each of your turns, make a Constitution save: 1d12 Necrotic damage on a failure, half on a success. Three successes end the spell, as does Lesser Restoration.",
        },
      },
    ];
  }

}
