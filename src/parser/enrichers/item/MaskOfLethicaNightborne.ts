import DDBEnricherData from "../data/DDBEnricherData";
import CrookedMoonRelic from "./_CrookedMoonRelic";
import { itemFeature, itemHeal, itemProperty, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";

/**
 * Mask of Lethica Nightborne (The Crooked Moon Part One), a relic whose Wisdom and Charisma save
 * bonus DDB's records carry.
 *
 * - Gift of the Night Goddess and Soothing Darkness (all) are described.
 * - Whispers of Night (all): DDB's Darkness cast, twice a dusk (four times from Very Rare).
 * - Balm of Midnight (Very Rare+): at the start of your turn a Frightened creature within 60 feet
 *   makes a DC 15 Wisdom save, ending the condition on a success, and 2d10 Temporary Hit Points
 *   if it is in Darkness.
 * - Offering of Burdens and Surcease of Sorrows (Legendary): a Magic action touch taking a willing
 *   creature's Exhaustion, once per dusk; DDB's Modify Memory cast at DC 19, once per dusk.
 */
export default class MaskOfLethicaNightborne extends CrookedMoonRelic {

  get relicKey(): string {
    return "ddbMaskOfLethicaNightborne";
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    if (this.veryRare) {
      activities.push(
        itemProperty("Balm of Midnight", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
          save: { ability: ["wis"], formula: "15" },
          condition: "At the start of your turn, a Frightened creature of your choice within 60 feet; on a success its Frightened condition ends",
          range: { value: "60", units: "ft" },
          noeffect: true,
          data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
        }),
        itemHeal("Balm of Midnight: Temporary Hit Points", DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["temphp"] }), {
          condition: "The creature succeeded on the Balm of Midnight save while in an area of Darkness",
          range: { value: "60", units: "ft" },
          data: { duration: { value: "", units: "inst", special: "", override: true } } as Partial<I5eActivity>,
        }),
      );
    }
    if (this.legendary) {
      activities.push(itemFeature("Offering of Burdens", {
        activationType: "action",
        condition: "Touch a willing creature with Exhaustion levels: take any number of its levels, then remove up to two levels from yourself and regain one expended spell slot of level 5 or lower",
        targetCreature: true,
        range: { value: "", units: "touch" },
        period: "dusk",
      }));
    }
    return activities;
  }

  override get override(): IDDBOverrideData {
    return { ...this.rootOverride, retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    // the root carries every rarity's casts but builds at Rare
    if (this.isRoot) removeItemCasts(this.data, ["Modify Memory"]);
    setItemCastUses(this.data, { limited: ["Darkness"], period: "dusk", max: this.veryRare ? "4" : "2" });
    setItemCastUses(this.data, { limited: ["Modify Memory"], period: "dusk" });
    setItemCastDetails(this.data, {
      "Darkness": { activation: { type: "action", value: 1, condition: "Creatures of your choice in its area have Resistance to Psychic damage" } },
      "Modify Memory": {
        dc: 19,
        activation: { type: "action", value: 1, condition: "If the target voluntarily fails the save, you can choose a memory from any time in its lifespan" },
      },
    });
  }

}
