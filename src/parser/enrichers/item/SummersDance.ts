import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, itemCast, itemFeature, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Summer's Dance (Tal'Dorei Campaign Setting Reborn): a +1 scimitar (DDB's) with 3 charges, regaining 1
 * at dawn (DDB's, kept spent across a re-import). While wielding it, 1 charge casts misty step as a
 * bonus action. A Cast Misty Step utility spends the charge when the spell does not resolve (seen
 * live: DDB ships the spell, and with it missing from the compendium the item had no activity for it).
 */
export default class SummersDance extends DDBEnricherData {

  static SPELL = "Misty Step";

  static FALLBACK = "Cast Misty Step";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(SummersDance.FALLBACK, {
        activationType: "bonus",
        condition: "While wielding the scimitar: teleport up to 30 feet to an unoccupied space you can see",
        charges: "1",
        type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        range: { value: "30", units: "ft" },
      }),
      ...(shippedItemSpellNames(this).includes(SummersDance.SPELL) ? [] : [itemCast(SummersDance.SPELL, { charges: 1 })]),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: SummersDance.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, {
      [SummersDance.SPELL]: { activation: { type: "bonus", value: 1, condition: "While wielding the scimitar" } },
    });
    dropCastFallback(this, SummersDance.SPELL, SummersDance.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1" }]);
  }

}
