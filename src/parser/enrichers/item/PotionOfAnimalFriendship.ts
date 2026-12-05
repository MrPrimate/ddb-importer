import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemSpellCasts } from "./_ItemActivities";

/**
 * Potion of Animal Friendship (2014): drinking it lets you cast animal friendship at will for an
 * hour. The official item's shape: one Drink applying an hour-long reminder, and no cast on the
 * potion, which drinking the last one would delete (DDB's shipped spell is removed too). The 2024 potion is the spell itself, a cast the
 * parser reads from the description.
 */
export default class PotionOfAnimalFriendship extends DDBEnricherData {

  override get noDescriptionSpells(): boolean {
    return this.is2014;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) return null;
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      data: { duration: { value: "1", units: "hour", special: "", override: true } },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.is2014) return [];
    return [
      {
        name: "Animal Friend",
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "For the duration, you can cast the Animal Friendship spell (save DC 13) at will.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    if (this.is2014) removeItemSpellCasts(this);
  }

}
