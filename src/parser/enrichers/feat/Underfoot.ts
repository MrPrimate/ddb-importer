import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Underfoot: you can end your move in the space of a creature two sizes larger. With
 * AC5e, while sharing its space your attacks against it and its attacks against you are opt-ins for
 * Advantage and Disadvantage (the importer cannot tell which creature shares your space). DDB's
 * description activity is kept.
 */
export default class Underfoot extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // the same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    const description = "Against the creature whose space you share";
    return [
      {
        name: "Underfoot",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`optin; name=Underfoot; description=${description}`, 20, "flags.automated-conditions-5e.attack.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(`optin; name=Underfoot; description=${description}`, 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you share the space of a creature two sizes larger, Advantage on your attacks against it and Disadvantage on its attacks against you.",
        },
      },
    ];
  }

}
