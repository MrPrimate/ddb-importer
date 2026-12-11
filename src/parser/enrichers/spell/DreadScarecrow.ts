import DDBEnricherData from "../data/DDBEnricherData";
import { repeatSave } from "./_SlotFreeActivity";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * A creature of the caster's choice that fails the Wisdom save is Frightened for the duration, and
 * while it is its Speed is 0 and it is Prone, one effect carrying all three (DDB split Frightened
 * and Prone). After taking damage it repeats the save at the end of its next turn (Repeat Save). A
 * creature immune to the Frightened condition must not get the Speed 0 and Prone either: an
 * effect-level condition on its condition immunities suppresses the whole effect.
 */
export default class DreadScarecrow extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({
          type: "creature",
          choice: true,
          special: "Creatures of your choice",
          template: templatePatch({ type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      repeatSave("wis", "At the end of the creature's next turn after it takes damage; a success ends the effect on it"),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dread Scarecrow: Frightened",
        activityMatch: "Cast",
        statuses: ["Frightened", "Prone"],
        options: {
          description: "You are Frightened, your Speed is 0 and you are Prone, your legs giving out under fear. If you take damage, repeat the Wisdom save at the end of your next turn, ending the effect on a success. A creature immune to the Frightened condition is unaffected.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0"),
        ],
        data: {
          system: {
            conditions: DDBEnricherData.ChangeHelper.conditions({ o: "NOT", v: { k: "traits.ci.value", o: "has", v: "frightened" } }),
          },
        },
      },
    ];
  }

}
