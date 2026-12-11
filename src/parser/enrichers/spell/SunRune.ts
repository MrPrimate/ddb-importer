import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast etches the rune into a stone (DDB made the blast the cast). Once while the spell lasts,
 * the creature holding it throws it up to 60 feet as an action and the rune triggers, the slot-free
 * Rune Triggers: a 30-foot-radius Sphere, Constitution save, 4d6 Fire and 4d6 Radiant, half on a
 * success. The burning objects and the fog from vaporised snow are text.
 */
export default class SunRune extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({ type: "object", count: "1", choice: false, special: "The rune stone", override: true }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Rune Triggers",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: actionActivation("The creature holding the stone throws it; once while the spell lasts"),
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "",
          template: templatePatch({ type: "sphere", size: "30", units: "ft" }),
          override: true,
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["con"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "fire", scalingMode: "none", scalingNumber: null }),
            DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, type: "radiant", scalingMode: "none", scalingNumber: null }),
          ],
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "60", override: true }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
