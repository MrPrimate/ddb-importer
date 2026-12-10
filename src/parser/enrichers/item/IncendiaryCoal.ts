import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Incendiary Coal (Northlands Worldbook): breathe on it and throw it up to 30 feet (Ignite, spending
 * the dawn use), where it blooms into a 5-foot Sphere of fire. A creature that ends its turn in or
 * next to it makes a DC 15 Dexterity save (Burning Sphere), 1d6 Fire on a failure and half on a
 * success. At the end of each of your turns the sphere grows 5 feet and the damage 1d6, to 30 feet
 * and 6d6, then shrinks the same way to nothing: pick the current dice with the save's scaling.
 */
export default class IncendiaryCoal extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ignite",
      activationType: "action",
      overrideActivation: true,
      data: {
        range: { value: "30", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "5", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "spec", special: "Until the fire grows to 30 feet and shrinks back to nothing", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Burning Sphere", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        onSave: "half",
        condition: "A creature ends its turn within or adjacent to the fire: 1d6 per 5 feet of the fire's current size (scale it up one step per 5 feet beyond the first)",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "fire", scalingMode: "whole", scalingNumber: 1 })],
        targetCount: "",
        range: { value: null, units: "spec", special: "Creatures within or adjacent to the fire" },
        noeffect: true,
        data: {
          // the scaling dialog picks the fire's current size, 1d6 to 6d6
          consumption: { scaling: { allowed: true, max: "6" } },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

}
