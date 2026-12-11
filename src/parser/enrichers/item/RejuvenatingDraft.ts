import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { recordRarity, type TItemRarityTier } from "./_RarityTier";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Rejuvenating Draft (The Griffon's Saddlebag: Book Two): one record per rarity and DDB's root (every
 * rarity). Drinking it restores spent Hit Dice: 1d3 + 1 (uncommon), 1d4 + 3 (rare), 1d6 + 4 (very
 * rare) or all of them (legendary, the character level is the most there are), as a negative Hit Dice
 * spend from your largest die. The legendary draft also takes 1d4 years off your age (a roll, to a
 * minimum of 1 year old). DDB's touch utility is replaced.
 */
export default class RejuvenatingDraft extends DDBEnricherData {

  static DICE: Partial<Record<TItemRarityTier, string>> = {
    "uncommon": "1d3 + 1",
    "rare": "1d4 + 3",
    "very rare": "1d6 + 4",
    "legendary": "@details.level",
  };

  get rarities(): TItemRarityTier[] {
    const rarity = recordRarity(this.ddbName);
    return rarity ? [rarity] : Object.keys(RejuvenatingDraft.DICE) as TItemRarityTier[];
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const rarities = this.rarities;
    return rarities.map((rarity) => {
      const legendary = rarity === "legendary";
      const label = rarity.replace(/\b\w/g, (letter) => letter.toUpperCase());
      const drink = itemFeature(rarities.length > 1 ? `Drink (${label})` : "Drink", {
        activationType: "action",
        condition: legendary
          ? "Regain all your spent Hit Dice, and your age is reduced by 1d4 years (to a minimum of 1 year old)"
          : `Regain ${RejuvenatingDraft.DICE[rarity]} spent Hit Dice`,
        charges: "1",
        ...(legendary ? { roll: activityRoll({ formula: "1d4", name: "Years Younger" }) } : {}),
      });
      foundry.utils.mergeObject(drink.overrides as object, {
        // a negative Hit Dice spend restores spent dice, largest first
        additionalConsumptionTargets: [{ type: "hitDice", target: "largest", value: `-(${RejuvenatingDraft.DICE[rarity]})`, scaling: { mode: "", formula: "" } }],
      });
      return drink;
    });
  }

}
