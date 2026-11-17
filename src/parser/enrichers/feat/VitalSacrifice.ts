import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Tal'Dorei Reborn Vital Sacrifice. Boons stack with no stated limit and dnd5e refreshes a
 * reapplied effect rather than adding a second one, so the feat's uses count the boons held: the
 * Blood Boon action adds one, each benefit spends one. Uses need a maximum, so 10 stands in for
 * "no limit". A boon lasts 1 hour, so a rest loses any left; within the hour expiry is manual.
 * With AC5e the attack roll and necrotic damage benefits are opt-ins that spend a boon.
 */
export default class VitalSacrifice extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      // DDB has no record of the boons, so a re-import keeps the count held in Foundry
      retainUseSpent: true,
      uses: {
        max: "10",
        // no boons until the first sacrifice
        spent: 10,
        recovery: [{ period: "sr", type: "loseAll", formula: undefined }],
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const boon = `usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}`;
    // the boon's own necrotic damage activity already rolls its dice and spends the boon
    const notOwnDamage = "!['Blood Boon', 'Blood Boon: Necrotic Damage'].includes(activity.name)";
    return [
      {
        name: "Blood Boon",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=1d6; optin; ${boon}; name=Blood Boon: Attack Roll`,
            20,
            "flags.automated-conditions-5e.attack.bonus",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=2d6[necrotic]; optin; ${boon}; name=Blood Boon: Necrotic Damage; ${notOwnDamage}`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
