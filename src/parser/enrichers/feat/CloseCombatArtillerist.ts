import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Close Combat Artillerist. Firing in Melee drops the nearby-enemy disadvantage for
 * ranged weapon attacks (a midi-qol flag, or an AC5e range toggle). DDB's Point Blank damage bonus
 * is restricted and emits nothing; with AC5e it applies to a ranged attack against a target within
 * 5 feet, which needs a targeted token for the distance.
 */
export default class CloseCombatArtillerist extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    const options = {
      transfer: true,
      durationSeconds: null,
      expiry: null,
    };
    return [
      {
        name: "Firing in Melee",
        midiOnly: true,
        options,
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.ignoreNearbyFoes"),
        ],
      },
      {
        name: "Close Combat Artillerist",
        ac5eOnly: true,
        options: {
          ...options,
          description: "No Disadvantage on Ranged weapon attacks for being within 5 feet of an enemy, and +2 damage when you hit a creature within 5 feet with a ranged attack.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("noNearbyFoeDisadvantage; actionType.rwak", 20, "flags.automated-conditions-5e.range"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=2; (actionType.rwak || actionType.rsak) && distance <= 5",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
