import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Invisible in Water (water weirds, the naiad, the poison weird's toxic brew): "The water weird is
 * invisible while fully immersed in water." Immersion cannot be detected, so the Invisible
 * condition is a disabled toggle the GM enables while the creature is immersed.
 */
export default class InvisibleInWater extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\b(?:is invisible|has the invisible condition) while fully immersed\b/i).test(this.text)) return [];
    return [
      {
        name: this.name,
        statuses: ["Invisible"],
        options: {
          transfer: true,
          disabled: true,
          description: `<p>Enable this effect while the creature is fully immersed.</p><p>${this.text}</p>`,
        },
      },
    ];
  }

}
