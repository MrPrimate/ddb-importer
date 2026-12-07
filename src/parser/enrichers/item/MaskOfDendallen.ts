import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemFeature, itemProperty, setItemCastDetails } from "./_ItemActivities";

const MASK_CAST = "Advantage on Constitution saves to maintain Concentration on it (the Mask Concentration toggle)";

/**
 * Mask of Dendallen (The Griffon's Saddlebag: Book One): 5 charges back at dusk (DDB's). A charge casts
 * bestow curse, fear, speak with dead or tongues (DC 16), with Advantage on Concentration saves for them
 * (a disabled toggle). Curse: first donning forces a DC 16 Intelligence save; on a failure you are cursed
 * and take 5d10 Psychic damage (Curse, DDB's save without its charge or second die). While cursed a 1 on
 * a D20 Test deals 1d10 Psychic damage (Curse: Rolled a 1), and removing the mask changes your voice
 * (Changed Voice, a 1d6 roll).
 */
export default class MaskOfDendallen extends DDBEnricherData {

  static CURSE = "Curse";

  static CASTS = ["Bestow Curse", "Fear", "Speak with Dead", "Tongues"].map((spell) => ({
    spell,
    charges: 1,
    dc: 16,
    condition: MASK_CAST,
  }));

  override get activity(): IDDBActivityData {
    return {
      name: MaskOfDendallen.CURSE,
      activationType: "special",
      activationCondition: "You place the mask over your face for the first time. On a success you know the curse and can remove the mask at once",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        damage: {
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 5, denomination: 10, type: "psychic" })],
        },
        duration: { value: "", units: "spec", special: "Until a Remove Curse spell or similar magic", override: true },
        visibility: { requireMagic: false },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the curse takes hold on first donning, before attunement
    const curse = [
      itemProperty("Curse: Rolled a 1", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "While cursed by the mask, you roll a 1 on a D20 Test",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "psychic" })],
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      itemFeature("Changed Voice", {
        condition: "You remove the mask after being cursed by it: roll on the item's voice table. Your face returns to normal over 1d4 days",
        roll: { formula: "1d6", name: "Change to Your Voice" },
      }),
    ];
    curse.forEach((activity) => foundry.utils.setProperty(activity, "overrides.data.visibility.requireMagic", false));
    return [...curse, ...castFallbacks(MaskOfDendallen.CASTS)];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mask of Dendallen: Cursed",
        activityMatch: MaskOfDendallen.CURSE,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Cursed: you can't remove the mask without a Remove Curse spell or similar magic. You can't smell or taste, automatically fail Wisdom (Perception) checks relying on either, and take 1d10 Psychic damage whenever you roll a 1 on a D20 Test.",
        },
      },
      {
        name: "Mask of Dendallen: Concentration",
        changes: [DDBEnricherData.ChangeHelper.concentrationRollModeChange(DDBEnricherData.ChangeHelper.ADVANTAGE)],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on Constitution saving throws to maintain Concentration on a spell cast from the mask. Enable this effect while concentrating on one.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(MaskOfDendallen.CASTS.map((cast) => [cast.spell, { dc: 16 }])));
    dropCastFallbacks(this, MaskOfDendallen.CASTS.map((cast) => cast.spell));
  }

}
