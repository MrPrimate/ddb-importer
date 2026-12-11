import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * After the line's save the caster teleports to an unoccupied space within it, so the teleport
 * reaches the line's 60 feet. The level of contamination the caster gains is recorded by hand.
 */
export default class RideTheRifts extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Teleport",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "As part of casting the spell, after the line's saving throws",
        }),
        target: targetPatch({
          type: "self",
          count: "1",
          template: templatePatch(),
          prompt: false,
        }),
        build: {
          generateAttack: false,
          generateDamage: false,
          generateRange: true,
          generateSave: false,
          rangeOverride: rangePatch({ units: "ft", value: "60", special: "An unoccupied space you can see within the line's area" }),
        },
        overrides: {
          noeffect: true,
        },
      }),
    ];
  }

}
