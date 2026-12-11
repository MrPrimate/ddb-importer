import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Cast is DDB's Constitution save against each other creature within 5 feet (an emanation around
 * the caster), 1d4 poison on a failure. Only a creature that fails by 5 or more is Poisoned until
 * the end of its next turn, which neither dnd5e nor midi can tell, so Poisoned sits on the
 * slot-free Failed by 5 or More.
 */
export default class SporeCloud extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "Each creature within 5 feet of you, other than you",
          template: templatePatch({ type: "radius", size: "5", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Failed by 5 or More",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature failed the save by 5 or more",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spore Cloud: Poisoned",
        activityMatch: "Failed by 5 or More",
        statuses: ["Poisoned"],
        options: {
          expiry: "targetEnd",
          description: "You are Poisoned until the end of your next turn.",
        },
      },
    ];
  }

}
