import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * D&D Beyond Drops Shadow Trapper. Dangerous Shroud: with AC5e, Advantage on attack rolls against a
 * creature within 5 feet while your Shroud of Shadows (Shadow Pact) effect is on you. Sorrowful
 * Embrace is DDB's action, fixed by its own enricher. Extends Generic so DDB's action-matched
 * activities still build on the feat.
 */
export default class ShadowTrapper extends Generic {

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Dangerous Shroud",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "distance <= 5 && rollingActor.effects.some((effect) => effect.name === 'Shroud of Shadows')",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You have Advantage on attack rolls against creatures within the Emanation of your Shroud of Shadows.",
        },
      },
    ];
  }

}
