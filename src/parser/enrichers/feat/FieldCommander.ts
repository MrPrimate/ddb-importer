import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Valda's Spire Field Commander. Tight Formation stops enemies having Advantage on attacks against
 * you while two or more allies are within 5 feet; AC5e's checkNearby already leaves out
 * Incapacitated (and dead) tokens. It cannot tell an enemy attacker from any other, so it applies
 * to every attack against you. Command and the Tight Formation reminder are DDB's actions.
 */
export default class FieldCommander extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tight Formation",
        ac5eOnly: true,
        ac5eChanges: [
          // grants: the attacker is the rolling token, the Field Commander is the opponent
          DDBEnricherData.ChangeHelper.ac5eChange(
            "checkNearby(opponentId, 'ally', 5, {count: 2})",
            20,
            "flags.automated-conditions-5e.grants.attack.noAdvantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are within 5 feet of two or more allies that don't have the Incapacitated condition, enemies can't have Advantage on attack rolls against you.",
        },
      },
    ];
  }

}
