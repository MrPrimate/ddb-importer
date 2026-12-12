import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, consumptionPatch, damagePatch, specialDuration } from "../data/ActivityShapes";

/**
 * Quickstone Boomstick (Frontiers of Eberron: Quickstone): when you cast a spell of 1st level or
 * higher through the rod you can release a burst: each creature within 5 feet, you included, makes
 * a Constitution save against your spell save DC or takes 1d4 Thunder damage per spell level (the
 * level picked as the scaling) and is Deafened until the end of its next turn. DDB's parse was
 * unsaved damage.
 */
export default class QuickstoneBoomstick extends DDBEnricherData {

  static BURST = "Thunderous Burst";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: QuickstoneBoomstick.BURST,
      activationType: "special",
      activationCondition: "You cast a spell of 1st level or higher using the rod as a focus: pick the spell's level as the scaling. You are affected too",
      overrideActivation: true,
      data: {
        save: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["thunder"], scalingMode: "whole", scalingNumber: 1 })],
        }),
        consumption: consumptionPatch({ targets: [], scaling: "9" }),
        duration: specialDuration("Until the end of its next turn"),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Boomstick: Deafened",
      activityMatch: QuickstoneBoomstick.BURST,
      statuses: ["Deafened"],
      options: { transfer: false, durationSeconds: null, expiry: "targetEnd", description: "Deafened until the end of its next turn." },
    }];
  }

}
