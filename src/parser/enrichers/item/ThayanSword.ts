import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Thayan Sword (Arcana Unleashed: Deadfall), the root and its greatsword, longsword and scimitar
 * records: a +1 weapon (DDB's) with 4 charges, 1d4 back at dawn (DDB's, kept spent across a
 * re-import). Knight of the Arcane casts searing, thunderous or wrathful smite (save DC 15) for 1
 * charge, each cast DDB's item spell or the one read from the description.
 * Resurgent Warrior (drop to 1 Hit Point instead of 0) is once per dawn on its
 * own use; the Hit Points are set by hand.
 */
export default class ThayanSword extends DDBEnricherData {

  static CASTS = [
    { spell: "Searing Smite", charges: 1, dc: 15 },
    { spell: "Thunderous Smite", charges: 1, dc: 15 },
    { spell: "Wrathful Smite", charges: 1, dc: 15 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Resurgent Warrior", {
        condition: "You are reduced to 0 Hit Points but not killed outright while holding the sword: you drop to 1 Hit Point instead",
        period: "dawn",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, ThayanSword.CASTS);
  }

  override get override(): IDDBOverrideData {
    return {
      ...itemUses(this, "4", [{ period: "dawn", type: "formula", formula: "1d4" }]),
      // Resurgent Warrior's own dawn use survives a re-import
      retainActivityUseSpent: true,
    };
  }
}
