import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * A target that fails the save by 5 or more has disadvantage on its next attack roll before the end
 * of its next turn. Neither dnd5e nor midi can tell the margin, and midi applies a save's effects
 * on any failure, so the effect sits on the slot-free Lost Control activity, used for such a
 * target. With AC5e it is a `once` disadvantage; natively it is an attack roll mode that DAE
 * removes after one attack under midi, and otherwise by hand.
 */
export default class PinsNeedles extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Lost Control",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target failed the saving throw by 5 or more",
        }),
        build: { generateDamage: false },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const description = "You failed the saving throw by 5 or more: you have disadvantage on the next attack roll you make before the end of your next turn.";
    return [
      {
        name: "Pins & Needles: Lost Control (native)",
        activityMatch: "Lost Control",
        ac5eNever: true,
        options: {
          expiry: "targetEnd",
          description: `${description} Remove this after that attack.`,
        },
        changes: [
          DDBEnricherData.ChangeHelper.disadvantageAttackChange(),
        ],
        daeSpecialDurations: ["1Attack"],
      },
      {
        name: "Pins & Needles: Lost Control (AC5e)",
        activityMatch: "Lost Control",
        ac5eOnly: true,
        options: {
          expiry: "targetEnd",
          description,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
