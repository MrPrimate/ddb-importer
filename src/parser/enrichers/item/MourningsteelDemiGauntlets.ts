import DDBEnricherData from "../data/DDBEnricherData";
import {
  chillTouchAttackEffect, itemCantripAttack, removeItemCasts, removeItemSpellListEntries, setItemCastDetails,
} from "./_ItemActivities";

/**
 * Mourningsteel Demi-Gauntlets: damage from the spells cast from them ignores Resistance to
 * Necrotic damage. Those casts roll as their own cached spell items, so the rule matches the two
 * leveled spells only when their `sourceItem` is the gauntlets (castFromSelfFilter), not another
 * item. Chill touch costs no charges, or 1 at 5th level, with the gauntlets' +8 attack bonus; a cast
 * cantrip scales with whoever wears them, so it is two fixed ranged spell attacks rolled by the
 * gauntlets themselves (1d8 necrotic free, 2d8 for a charge), which a rule on the gauntlets' own
 * rolls covers. Inflict wounds and vampiric touch take the same +8.
 */
export default class MourningsteelDemiGauntlets extends DDBEnricherData {

  static SPELLS = ["inflict-wounds", "vampiric-touch"];

  static CHILL_TOUCH = "Chill Touch";

  static CHILL_TOUCH_5TH = "Chill Touch (5th Level)";

  // every property is a cast or an attack: the parse's own activity would only spend a charge
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const touch = { denomination: 8, damageType: "necrotic", range: "120", bonus: 8 };
    return [
      itemCantripAttack(MourningsteelDemiGauntlets.CHILL_TOUCH, { ...touch, dice: 1 }),
      itemCantripAttack(MourningsteelDemiGauntlets.CHILL_TOUCH_5TH, { ...touch, dice: 2, charges: 1 }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...DDBEnricherData.ignoreDamageReductionEffect("Mourningsteel Demi-Gauntlets: Necrotic Spells", "necrotic", {
        immunity: false,
        conditions: [
          { k: "item.identifier", o: "in", v: MourningsteelDemiGauntlets.SPELLS },
          this.castFromSelfFilter,
        ],
      }),
      ...DDBEnricherData.ignoreDamageReductionEffect("Mourningsteel Demi-Gauntlets: Chill Touch", "necrotic", {
        immunity: false,
        conditions: [this.selfIdentifierFilter],
      }),
      chillTouchAttackEffect([MourningsteelDemiGauntlets.CHILL_TOUCH, MourningsteelDemiGauntlets.CHILL_TOUCH_5TH]),
    ];
  }

  // the fixed attacks replace the chill touch cast
  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, { "Inflict Wounds": { attack: 8 }, "Vampiric Touch": { attack: 8 } });
    removeItemCasts(this.data, [MourningsteelDemiGauntlets.CHILL_TOUCH]);
    removeItemSpellListEntries(this, [MourningsteelDemiGauntlets.CHILL_TOUCH]);
  }

}
