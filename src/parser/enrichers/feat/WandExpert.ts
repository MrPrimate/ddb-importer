import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Frontiers of Eberron feat. Wand Mastery's Advantage against a target that hasn't taken a turn
 * is an AC5e opt-in on spell attacks, as only the player knows a Wand was the focus. In round 1
 * the target hasn't taken a turn while the current turn index is still before its own; comparing
 * the caster's initiative slot instead would wrongly pass a readied spell released after the
 * target acted. Unshakeable Casting and Arcane Quickdraw stay in the
 * description.
 */
export default class WandExpert extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wand Mastery",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; isSpell && combat.round === 1 && combat.turn < opponentActor.combatTurn",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
      },
    ];
  }

}
