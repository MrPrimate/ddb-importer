export type TItemRarityTier = "common" | "uncommon" | "rare" | "very rare" | "legendary";

const TIERS: TItemRarityTier[] = ["common", "uncommon", "rare", "very rare", "legendary"];

/**
 * The rarity a tiered record names: "Shard Crown (Very Rare)", "Breastplank (Rare Plate)",
 * "Haemstrike Club (Uncommon)". Null for DDB's unsuffixed catalogue record.
 */
export function recordRarity(name: string): TItemRarityTier | null {
  const match = (/\((Legendary|Very Rare|Rare|Uncommon|Common)\b/i).exec(name);
  return match ? match[1].toLowerCase() as TItemRarityTier : null;
}

/**
 * A tiered item's value for the record's rarity. DDB's unsuffixed catalogue record ("Varies") prints
 * "determined by rarity" in place of the numbers, so it reads as the lowest tier the item has, or as
 * `root` when its text describes another tier as the base item and the others as variants.
 */
export function rarityValue<T>(name: string, values: Partial<Record<TItemRarityTier, T>>, root?: TItemRarityTier): T {
  const rarity = recordRarity(name) ?? root;
  if (rarity && values[rarity] !== undefined) return values[rarity];
  const lowest = TIERS.find((tier) => values[tier] !== undefined);
  return values[lowest!] as T;
}

/** Whether the record is at least the given tier; the unsuffixed record counts as the lowest. */
export function rarityAtLeast(name: string, tier: TItemRarityTier, lowest: TItemRarityTier): boolean {
  return TIERS.indexOf(recordRarity(name) ?? lowest) >= TIERS.indexOf(tier);
}
