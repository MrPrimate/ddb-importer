import SoulbinderItem from "./_SoulbinderItem";
import { itemUses, setItemCastCharges } from "./_ItemActivities";

/**
 * Pathfinder's Boots, a Soulbinder's item (Flee, Mortals!): +2 AC and +10 feet of walking speed
 * (DDB's), 7 charges regaining 1d6 + 1 at dawn (DDB's), a charge casts feather fall, jump or
 * shield (DDB's item spells or the ones read from the description), and the Soulbinder curse.
 */
export default class PathfindersBoots extends SoulbinderItem {

  static CASTS: { spell: string; charges: number; activationType: TActivationCost }[] = [
    { spell: "Feather Fall", charges: 1, activationType: "reaction" },
    { spell: "Jump", charges: 1, activationType: "action" },
    { spell: "Shield", charges: 1, activationType: "reaction" },
  ];

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, PathfindersBoots.CASTS);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }
}
