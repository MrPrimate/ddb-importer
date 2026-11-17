import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Friendly and Familiar: Insight expertise comes from DDB. Advantage on the first Persuasion
 * check with a Dwarf, Elf, Hobbit or Man is restricted on DDB and emits nothing, so with AC5e it
 * is a Persuasion opt-in; which check is the first one is left to the player.
 */
export default class FriendlyAndFamiliar extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Friendly and Familiar",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Friendly and Familiar: First Meeting; description=Advantage on your first Persuasion check with a Dwarf, Elf, Hobbit or Man (not Dúnedain).; skill.per",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
