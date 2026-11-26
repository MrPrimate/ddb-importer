import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Heroic Inspiration when the spell is cast and at the start of each of the caster's turns. An
 * effect cannot grant it (an override would keep it set after it is spent), so the self marker
 * reminds the player to take it.
 */
export default class AncestralCommunion extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ancestral Communion",
        options: {
          description: "When you cast the spell, and at the start of each of your turns while it lasts, you gain Heroic Inspiration if you don't already have it.",
        },
      },
    ];
  }

}
