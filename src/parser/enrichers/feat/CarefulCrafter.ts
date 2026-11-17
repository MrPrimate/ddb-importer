import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Careful Crafter (Lairs of Etharis).
 * dnd5e has no crafting roll type, so DDB's "for crafting" advantage modifier is offered as an
 * AC5e opt-in on ability checks, which AC5e also applies to skill and tool checks. Advantage for
 * helpers and the halved time on a failure stay manual.
 */
export default class CarefulCrafter extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Careful Crafter",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; name=Careful Crafter: Crafting Check; description=Roll with advantage when this check is made to craft an item.",
            20,
            "flags.automated-conditions-5e.check.advantage",
          ),
        ],
      },
    ];
  }

}
