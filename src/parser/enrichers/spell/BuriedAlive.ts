import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave } from "../data/ActivityShapes";

/**
 * DDB made this a utility with no save. A failed Strength save buries the target (Restrained and
 * Blinded, Total Cover, unable to breathe) until it digs out with the slot-free Dig Out check
 * (DC 15 Athletics, 5 feet per success). A success leaves it Prone with a Speed of 0 until the end
 * of its next turn. The automatic success on stone, metal or wood is left to the table.
 */
export default class BuriedAlive extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        save: activitySave({
          ability: ["str"],
          calculation: "spellcasting",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Dig Out",
        type: DDBEnricherData.ACTIVITY_TYPES.CHECK,
        activation: { type: "action", value: 1, condition: "The buried creature digs 5 feet closer to the surface (all the way on a success by 5 or more)" },
        build: {
          noeffect: true,
          generateCheck: true,
          checkOverride: { ability: "str", associated: ["ath"], dc: { calculation: "", formula: "15" } },
        },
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
        name: "Buried Alive: Buried",
        activityMatch: "Cast",
        statuses: ["Restrained", "Blinded"],
        options: {
          durationSeconds: null,
          expiry: null,
          description: "Buried up to 10 feet deep: Total Cover, and you can't breathe. As an action, make a DC 15 Strength (Athletics) check to dig 5 feet closer to the surface, reaching it on a success by 5 or more. You leave the ground Prone.",
        },
      },
      {
        name: "Buried Alive: Prone",
        activityMatch: "Cast",
        onSave: true,
        statuses: ["Prone"],
        options: {
          durationSeconds: null,
          expiry: null,
        },
      },
      {
        name: "Buried Alive: Stuck",
        activityMatch: "Cast",
        onSave: true,
        options: {
          durationSeconds: null,
          expiry: "targetEnd",
          description: "On a successful save: your Speed is 0 until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 50),
        ],
      },
    ];
  }

}
