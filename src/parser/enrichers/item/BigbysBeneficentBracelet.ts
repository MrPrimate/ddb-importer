import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts, setItemCastDetails } from "./_ItemActivities";

/**
 * Bigby's Beneficent Bracelet (Bigby Presents: Glory of the Giants), an artifact; its random
 * properties stay in the description. Dexterous Fingers: mage hand at will. Force Sculpture: 1
 * minute of focus makes a spectral copy of a Large or smaller nonmagical object within 10 feet for 8
 * hours, three times per dawn (the activity's own uses). Helpful Hand: Bigby's hand as a 9th-level
 * spell with a +13 spell attack bonus and no concentration, once per dawn. A "Cast" utility per
 * spell stands in when the spell is not in the compendium.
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
    return [
      ...ownUseCastFallbacks(BigbysBeneficentBracelet.CASTS),
      // the hand's cast is DDB's item spell or the one read from the description
      ...ownUseCasts(this, BigbysBeneficentBracelet.CASTS.filter((cast) => cast.spell !== BigbysBeneficentBracelet.HAND)),
    ];
  }

  /** The hand's +13 spell attack bonus. */
  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, BigbysBeneficentBracelet.CASTS);
    dropOwnUseCastFallbacks(this, BigbysBeneficentBracelet.CASTS);
    setItemCastDetails(this.data, { [BigbysBeneficentBracelet.HAND]: { attack: 13 } });
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
