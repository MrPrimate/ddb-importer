import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The reaction makes the triggering attack fail, which is left to the table. The attacker's weapon
 * stays jammed until a creature takes the Utilize action to fix it, so the cast marks the attacker
 * with an effect that has no duration, removed by hand when the weapon is fixed.
 */
export default class JamWeapon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature attacking with a Ranged weapon",
          override: true,
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Jam Weapon: Malfunctioning Weapon",
        activityMatch: "Cast",
        options: {
          durationSeconds: null,
          description: "The attack with your Ranged weapon fails, and the weapon can't be used to make an attack until a creature takes the Utilize action to fix the malfunction. Remove this effect when it is fixed.",
        },
      },
    ];
  }

}
