import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The touched creature's +3 AC. When it moves, the bonus drops to +1 until the start of its next
 * turn, which stays in the description.
 */
export default class TortoiseShell extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tortoise Shell",
        activityMatch: "Cast",
        options: {
          durationSeconds: 60,
          description: "+3 AC while the creature stays in place; if it moves (by action, Bonus Action, Reaction or movement), the bonus is +1 instead until the start of its next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("3", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
