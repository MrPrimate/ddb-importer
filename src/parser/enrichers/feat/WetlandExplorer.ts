import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Wetland Explorer. The two chosen creature types are not recorded anywhere an effect can
 * read, so with AC5e each bonus is an opt-in for when the roll involves a chosen type: proficiency
 * bonus to initiative, +5 to Stealth and Survival checks, and +2 to attack rolls.
 */
export default class WetlandExplorer extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wetland Explorer",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=@prof; optin; name=Wetland Explorer: Initiative; description=A hostile creature of a chosen type is in the combat.",
            20,
            "flags.automated-conditions-5e.initiative.bonus",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=5; optin; name=Wetland Explorer: Tracking; description=The check involves a creature of a chosen type.; skill.ste || skill.sur",
            20,
            "flags.automated-conditions-5e.check.bonus",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=2; optin; name=Wetland Explorer: Attack; description=The target is of a chosen creature type.",
            20,
            "flags.automated-conditions-5e.attack.bonus",
          ),
        ],
      },
    ];
  }

}
