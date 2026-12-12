import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, attackPatch, damagePatch } from "../data/ActivityShapes";

/**
 * DDB sends a utility; the spell is a ranged spell attack whose hit pushes the target 5 feet in a
 * random direction (1d8 for the direction) and drops its speed to 0 until the end of its next
 * turn. The attack can be repeated as an action on each turn while the spell lasts, a slot-free
 * activity.
 */
export default class ElfShot extends DDBEnricherData {

  static ATTACK: I5eActivityAttack = attackPatch({ ability: "spellcasting", type: "ranged", classification: "spell" });

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        attack: ElfShot.ATTACK,
        damage: damagePatch({ parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("On each of your later turns while the spell lasts"),
        build: {
          generateAttack: true,
          attackOverride: ElfShot.ATTACK,
          generateDamage: false,
          generateRange: true,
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
        name: "Elf Shot",
        activitiesMatch: ["Cast", "Repeat Attack"],
        options: {
          expiry: "targetEnd",
          description: "Pushed 5 feet in a random direction (roll a d8), and your speed is 0 until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20),
        ],
      },
    ];
  }

}
