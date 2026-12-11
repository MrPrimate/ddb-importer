import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * The curse has no initial save. Each time the target takes the Attack or Magic action it makes the
 * slot-free Action Save (Wisdom) or wastes the action; the spell ends after its third success,
 * counted by hand.
 */
export default class IntrusiveDespair extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Curse",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Action Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target takes the Attack or Magic action: a failure wastes the action",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["wis"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Intrusive Despair: Cursed",
        activityMatch: "Curse",
        options: {
          description: "When you take the Attack or Magic action, succeed on a Wisdom saving throw or waste the action. The spell ends once you succeed on three of these saves.",
        },
      },
    ];
  }

}
