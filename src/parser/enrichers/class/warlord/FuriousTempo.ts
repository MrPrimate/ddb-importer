import Generic from "../Generic";
import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Dancer's Presence level 11. The Charisma modifier is added to the damage of the warlord's own
 * attacks (a passive effect); for attacks granted through Battlefield Presence it is added by hand,
 * as the DDB copy routed to the Battlefield Presence enricher notes.
 */
export default class FuriousTempo extends Generic {

  override get effects(): IDDBEffectHint[] {
    // the feature and DDB's action copy both resolve enrichers; the passive effect lives on the feature
    if (this.isAction) return [];
    return [
      {
        name: "Furious Tempo",
        options: {
          transfer: true,
          description: "Add your Charisma modifier to the damage of attacks you make.",
        },
        changes: ["mwak", "rwak", "msak", "rsak"].map((type) =>
          DDBEnricherData.ChangeHelper.signedAddChange("@abilities.cha.mod", 20, `system.rolls.damage.${type}.bonus`),
        ),
      },
    ];
  }

}
