import DDBEnricherData from "../data/DDBEnricherData";
import EyeAndHandOfVecna from "./EyeAndHandOfVecna";

/**
 * The Eye of Vecna on its own: its spells cost their printed charges at DC 18, which DDB's 2024 item
 * spells leave free. The powers that need both the Eye and the Hand attuned sit on the Eye (the Hand
 * carries none): Wish, a use of its own that only comes back after 30 days, the pair's free touch
 * power (2024 Necrotic Reduction, 2014 the bone-to-jelly touch) and Regeneration, each conditioned
 * on both being attuned. The pair's passives (2024 Initiative Advantage and Poison and Poisoned
 * immunity, 2014 poison and disease immunity) are a switched-off "Eye and Hand Together" effect,
 * for the bearer to switch on while attuned to both. The eye's own X-ray Vision is a utility, and
 * the 2014 eye's truesight, which DDB sends with no range, is added.
 */
export default class EyeOfVecna extends DDBEnricherData {

  static PAIRED = "While attuned to both the Eye and the Hand of Vecna";

  // the casts' own uses are not DDB's, so a spent one is kept across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return EyeAndHandOfVecna.pairTouchActivity(Boolean(this.is2014), EyeOfVecna.PAIRED);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      EyeAndHandOfVecna.xRayVision(Boolean(this.is2014), false),
      EyeAndHandOfVecna.regeneration(EyeOfVecna.PAIRED),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const together = EyeAndHandOfVecna.togetherEffect(Boolean(this.is2014), true);
    if (!this.is2014) return [together];
    return [
      together,
      {
        name: "Truesight",
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You have truesight (the 2014 printing gives no range; 120 feet is assumed).",
        },
        changes: [EyeAndHandOfVecna.truesight2014Change()],
      },
    ];
  }

  override async cleanup(): Promise<void> {
    EyeAndHandOfVecna.setVecnaCasts(this.data, EyeAndHandOfVecna.EYE_SPELLS,
      `${EyeOfVecna.PAIRED}; once used, not again until 30 days have passed`);
  }

}
