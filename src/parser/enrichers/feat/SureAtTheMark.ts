import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Sure at the Mark: as a bonus action, if you have taken no reaction this turn, advantage on
 * your next ranged attack this turn, after which you cannot take reactions until the start of your
 * next turn. Improvised weapon proficiency and the Strength-or-Dexterity choice for improvised ranged
 * attacks have no dnd5e equivalent and are left to the player.
 */
export default class SureAtTheMark extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilitySuATMfNe0",
      name: "Sure at the Mark",
      activationType: "bonus",
      activationCondition: "You haven't taken a reaction this turn",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sure at the Mark: Advantage",
        changes: [
          DDBEnricherData.ChangeHelper.ruleAdvantageChange("attack", {
            conditions: DDBEnricherData.ChangeHelper.RANGED_ATTACK_FILTER,
          }),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; actionType.rwak || actionType.rsak", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        // only a ranged attack spends it, so a melee attack first keeps the advantage under midi-qol
        daeSpecialDurations: ["1Attack:rwak", "1Attack:rsak"],
        daeStackable: "noneName",
        options: {
          expiry: "turnEnd",
          description: "Advantage on your next ranged attack roll this turn. Without DAE or AC5e it lasts for every ranged attack until the end of the turn.",
        },
      },
      {
        name: "Sure at the Mark: No Reactions",
        midiChanges: [
          DDBEnricherData.ChangeHelper.midiNoReactionsChange(),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eNoReactionsChange(),
        ],
        daeStackable: "noneName",
        options: {
          expiry: "turnStart",
          description: "You can't take reactions until the start of your next turn.",
        },
      },
    ];
  }

}
