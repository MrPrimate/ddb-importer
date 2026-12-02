import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemCastSpellName, ownUseCasts } from "./_ItemActivities";

/**
 * Bigby's Beneficent Bracelet (Bigby Presents: Glory of the Giants), an artifact; its random
 * properties stay in the description. Dexterous Fingers: mage hand at will. Force Sculpture: 1
 * minute of focus makes a spectral copy of a Large or smaller nonmagical object within 10 feet for 8
 * hours, three times per dawn (the activity's own uses). Helpful Hand: Bigby's hand as a 9th-level
 * spell with a +13 spell attack bonus and no concentration, once per dawn.
 */
export default class BigbysBeneficentBracelet extends DDBEnricherData {

  static HAND = "Bigby's Hand";

  static CASTS = [
    { spell: "Mage Hand", atWill: true },
    { spell: BigbysBeneficentBracelet.HAND, level: 9, ignoreProperties: ["concentration"] },
  ];

  override get activity(): IDDBActivityData {
    return {
      name: "Force Sculpture",
      activationType: "minute",
      activationValue: 1,
      activationCondition: "A spectral copy of a Large or smaller nonmagical object appears within 10 feet; dismiss it as an action",
      noConsumeTargets: true,
      addActivityConsume: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        uses: { spent: 0, max: "3", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        range: { value: "10", units: "ft", special: "", override: true },
        duration: { value: "8", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, BigbysBeneficentBracelet.CASTS);
  }

  /** The hand's +13 spell attack bonus, on a built or shipped cast. */
  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, BigbysBeneficentBracelet.CASTS);
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== BigbysBeneficentBracelet.HAND) continue;
      const save = foundry.utils.getProperty(activity, "spell.challenge.save") as string | null | undefined;
      foundry.utils.setProperty(activity, "spell.challenge", { attack: "13", save: save ?? null, override: true });
    }
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
