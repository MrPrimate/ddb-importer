import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Steinhardt's Guide Cannoneer, the "Cannon Proficiency" DDB action: reloading a Cannon as a Bonus
 * Action, only if you haven't moved this turn. Below character level 11 your Speed is then 0 until
 * the end of the turn; from level 11 it is not (and an Attack action attack can be swapped for the
 * reload). The Speed 0 effect's level band stops at 10; with no visibility identifier the activity
 * reads the band against `details.level`, so from level 11 the reload applies nothing.
 */
export default class CannonProficiency extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Reload Cannon",
      activationType: "bonus",
      activationCondition: "You haven't moved during your turn (from level 11, you can also replace one Attack action attack with the reload)",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reloading Cannon: Speed 0",
        activityMatch: "Reload Cannon",
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 20)],
        // applied on your own turn, so core turnEnd (the combatant active when applied) ends it with the turn
        options: { durationSeconds: null, expiry: "turnEnd", description: "Speed 0 until the end of your turn after reloading a Cannon (below character level 11)." },
        data: {
          flags: { ddbimporter: { effectIdLevel: { min: null, max: 10 } } },
        },
      },
    ];
  }

}
