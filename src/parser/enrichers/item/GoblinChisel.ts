import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Goblin Chisel (Tales from the Shadows): while you use it, your proficiency bonus is doubled for
 * ability checks using your proficiency with mason's or woodcarver's tools. A multiply on the tool's
 * proficiency rather than an upgrade to expertise: dnd5e creates a missing tool at 0, so a character
 * without the proficiency gains nothing, as the text requires (its sheet does show the two tools,
 * created with dnd5e's default ability, at no proficiency).
 */
export default class GoblinChisel extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Goblin Chisel: Grick-Beak Craft",
        changes: ["mason", "woodcarver"].map((tool) => DDBEnricherData.ChangeHelper.multiplyChange("2", 20, `system.tools.${tool}.value`)),
        options: {
          transfer: true,
          durationSeconds: null,
          description: "While using the chisel, your proficiency bonus is doubled for ability checks that use your proficiency with mason's tools or woodcarver's tools.",
        },
      },
    ];
  }

}
