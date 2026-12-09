import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import GrappleInstead from "./GrappleInstead";

/**
 * Only the simple on-hit grapple wording is shared safely by otherwise unrelated Claws/Grab attacks.
 * A Claws that grapples "instead of dealing damage" (Vampire Spawn) gets the Grapple Instead use.
 */
export default class GrappleConditions extends _MonsterFeatureSupport {
  get simpleGrapple(): boolean {
    return (
      (/If the target is a (?:Medium|Large|Huge|Small)(?: or smaller)? creature, it has the Grappled condition/i).test(
        this.text,
      ) && !(/saving throw|Poisoned|Stunned|Paralyzed|Prone|Frightened|Blinded/i).test(this.text)
    );
  }

  /**
   * A limb option that grapples on its Limbs attack's hit, "When the horror hits a creature with
   * this limb, the creature is also grappled (escape DC 16)": no action of its own, so a utility
   * used on that hit carries the Grappled beside the parser's escape check.
   */
  get limbGrapple(): boolean {
    return (/\bhits a creature with this limb, the creature is also grappled\b/i).test(this.text);
  }

  override get type(): IDDBActivityType | null {
    return this.limbGrapple ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.limbGrapple) return null;
    return {
      activationType: "special",
      activationCondition: "When it hits a creature with this limb",
      noTemplate: true,
    };
  }

  override get clearAutoEffects(): boolean {
    return this.simpleGrapple || this.limbGrapple;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return GrappleInstead.insteadActivities(this);
  }

  override get effects(): IDDBEffectHint[] {
    return [...this.#grappleEffects(), ...GrappleInstead.insteadEffects(this)];
  }

  #grappleEffects(): IDDBEffectHint[] {
    if (this.limbGrapple) {
      return [
        {
          name: "Grappled",
          activityTypesMatch: ["utility"],
          statuses: ["Grappled"],
          options: { expiry: null, durationSeconds: null },
        },
      ];
    }
    if (!this.simpleGrapple) return [];
    // "it has the Restrained condition until the grapple ends", "While Grappled the target has the Restrained condition"
    const restrained = (/Restrained condition until the grapple ends|While Grappled,? the target has the Restrained condition/i).test(this.text);
    return [
      {
        name: "Grapple Conditions",
        activityTypesMatch: ["attack"],
        statuses: restrained ? ["Grappled", "Restrained"] : ["Grappled"],
        options: { expiry: null, durationSeconds: null, description: this.text },
      },
    ];
  }
}
