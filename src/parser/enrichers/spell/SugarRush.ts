import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * Each willing target (one more per slot level above 2nd) gets +15 feet of speed and +1 AC, and can
 * Dash, Disengage, Hide or Use an Object as a Bonus Action. DDB poisoned it at the cast: the
 * stomach ache comes when the spell ends, or when it ends a turn without moving its walking speed,
 * from the slot-free Stomach Ache (Poisoned to the end of its next turn).
 */
export default class SugarRush extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "@item.level - 1", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Stomach Ache",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The spell ends, or the creature ends its turn without moving up to its walking speed",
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
        name: "Sugar Rush: Energized",
        activityMatch: "Cast",
        options: {
          // the spell's own duration, not the turn edge in the spell text
          expiry: null,
          description: "Your speed increases by 15 feet and you have a +1 bonus to AC. As a Bonus Action on each of your turns you can take the Dash, Disengage, Hide or Use an Object action. If you end your turn without moving up to your walking speed, or when the spell ends, you are Poisoned until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("15"),
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
      },
      {
        name: "Sugar Rush: Stomach Ache",
        activityMatch: "Stomach Ache",
        statuses: ["Poisoned"],
        options: {
          expiry: "targetEnd",
          description: "You have a stomach ache and are Poisoned until the end of your next turn.",
        },
      },
    ];
  }

}
