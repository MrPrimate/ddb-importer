import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";

/**
 * DDB rolled the exhaled line as the cast. The cast swallows the oil (a marker effect on the caster
 * for the 8 hours); Exhale is a slot-free bonus action Dexterity save in a 30 by 5 foot line for
 * 2d10 fire, half on a success, after which the spell ends.
 */
export default class EmberBelly extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Swallow Oil",
      removeDamageParts: true,
      noTemplate: true,
      data: {
        save: { ability: [] },
        range: SELF_RANGE,
        target: SELF_TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Exhale",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: { type: "bonus", value: 1, condition: "Once before the spell ends; the spell then ends" },
        target: {
          override: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "line", size: "30", width: "5", height: "", units: "ft" },
        },
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          generateSave: true,
          saveOverride: { ability: ["dex"], dc: { calculation: "spellcasting", formula: "" } },
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "fire", scalingMode: "none", scalingNumber: null }),
          ],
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
        name: "Ember Belly",
        activityMatch: "Swallow Oil",
        options: {
          description: "You have swallowed burning oil: once before the spell ends, you can exhale it as a bonus action (Exhale).",
        },
      },
    ];
  }

}
