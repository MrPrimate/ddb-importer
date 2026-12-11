import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast sets the invisible trap at a point (DDB made the explosion the cast). The first time a
 * creature comes within 5 feet it explodes, ending the spell: the slot-free Explosion is a
 * Dexterity save in a 20-foot-radius Sphere, 8d6 Fire and a 20-foot push (Huge or smaller, text) on
 * a failure and nothing on a success (DDB halved it).
 */
export default class ExplosiveTrap extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "A point on the ground",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Explosion",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time a creature comes within 5 feet of the trap; the spell then ends",
        }),
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "",
          template: templatePatch({ type: "sphere", size: "20", units: "ft" }),
          override: true,
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "none",
          damageParts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, type: "fire", scalingMode: "none", scalingNumber: null })],
          generateRange: true,
          rangeOverride: rangePatch({ units: "spec", special: "Centred on the trap", override: true }),
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
