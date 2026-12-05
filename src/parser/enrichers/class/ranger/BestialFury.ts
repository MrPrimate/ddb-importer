import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Bestial Fury. The beast's extra attack is its own, and the 2024 extra Force damage on Hunter's
 * Mark targets is the beast's damage, so Primal Companion's Beast Benefits enchantment gives the
 * beast that damage as an activity. The 2024 feature is its description; the 2014 one keeps DDB's
 * description-only action, as Generic would.
 */
export default class BestialFury extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.is2014 ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return this.is2014;
  }

  override get override(): IDDBOverrideData | null {
    if (this.is2014) return null;
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbBestialFury">
<p><strong>Implementation Details</strong></p>
<p>The extra Force damage is added to your beast as its own Bestial Fury activity by the Beast Benefits enchantment on Primal Companion.</p>
</section>`,
    };
  }

}
