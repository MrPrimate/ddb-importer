import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Deadly Archery: as a bonus action before moving, advantage on your next ranged weapon attack
 * this turn, after which your speed is 0 for the turn. Built like the rogue's Steady Aim.
 */
export default class DeadlyArchery extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityDeaArfNe0",
      name: "Deadly Archery",
      activationType: "bonus",
      activationCondition: "You haven't moved this turn",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Deadly Archery: Advantage",
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", {
            conditions: DDBEnricherData.ChangeHelper.RANGED_WEAPON_ATTACK_FILTER,
          }),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; actionType.rwak", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        // DAE and AC5e each end the effect after the one attack; the native expiry is the ceiling
        daeSpecialDurations: ["1Attack:rwak"],
        daeStackable: "noneName",
        options: {
          expiry: "turnEnd",
          description: "Advantage on your next ranged weapon attack roll this turn. Without DAE or AC5e it lasts for every ranged weapon attack until the end of the turn.",
        },
      },
      {
        name: "Deadly Archery: Speed 0",
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 100),
        ],
        daeStackable: "noneName",
        options: {
          expiry: "turnEnd",
        },
      },
    ];
  }

}
