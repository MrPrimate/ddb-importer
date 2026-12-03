import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemFeature, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Thayan Sword (Arcana Unleashed: Deadfall), the root and its greatsword, longsword and scimitar
 * records: a +1 weapon (DDB's) with 4 charges, 1d4 back at dawn (DDB's, kept spent across a
 * re-import). Knight of the Arcane casts searing, thunderous or wrathful smite (save DC 15) for 1
 * charge, which DDB ships no item spells for, with "Cast <Spell>" utilities when a spell is missing
 * from the compendium. Resurgent Warrior (drop to 1 Hit Point instead of 0) is once per dawn on its
 * own use; the Hit Points are set by hand.
 */
export default class ThayanSword extends DDBEnricherData {

  static CASTS = [
    { spell: "Searing Smite", charges: 1, dc: 15 },
    { spell: "Thunderous Smite", charges: 1, dc: 15 },
    { spell: "Wrathful Smite", charges: 1, dc: 15 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      itemFeature("Resurgent Warrior", {
        condition: "You are reduced to 0 Hit Points but not killed outright while holding the sword: you drop to 1 Hit Point instead",
        period: "dawn",
      }),
      ...castFallbacks(ThayanSword.CASTS.map((cast) => ({ ...cast, activationType: "bonus" as const, condition: "While holding the sword" }))),
      ...ThayanSword.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges, dc: cast.dc })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ThayanSword.CASTS);
    dropCastFallbacks(this, ThayanSword.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]),
      // Resurgent Warrior's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }

}
