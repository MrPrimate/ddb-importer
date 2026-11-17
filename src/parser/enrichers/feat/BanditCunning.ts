import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Humblewood Bandit Cunning. DDB's actions arrive as the Sense for Danger reaction (1 use per long
 * rest) and the Size Up Opponent action; both are kept. With AC5e, Sense for Danger is also an
 * opt-in on the saving throw itself that adds the Intelligence modifier and spends the use.
 */
export default class BanditCunning extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sense for Danger",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=@abilities.int.mod; optin; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; name=Sense for Danger`,
            20,
            "flags.automated-conditions-5e.save.bonus",
          ),
        ],
      },
    ];
  }

}
