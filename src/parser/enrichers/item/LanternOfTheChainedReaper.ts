import DDBEnricherData from "../data/DDBEnricherData";
import SRDSummonItem from "./SRDSummonItem";
import { itemFeature, removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { isRelicRoot, relicBonus, relicRootNote } from "./_CrookedMoonRelic";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Lantern of the Chained Reaper (The Crooked Moon Part One), a relic hooded lantern.
 *
 * - Ghostly Flame (all): the light, 30 feet bright and 30 more dim, snuffed or lit as a Bonus
 *   Action. The Investigation and Perception bonus DDB's records carry as a passive effect applies
 *   only while the lantern is lit, so it moves into the light's effect. Revealing Flame is
 *   described.
 * - Mystic Sight and Summon Spirit (Very Rare+): DDB's Detect Magic cast at will; a Ghost for a
 *   minute, the summon table's entry (no other property but the light while it lasts).
 * - Balefire (Legendary): DDB's Scorching Ray cast at level 5 and +11 to hit, three times a dusk.
 *   Warding Light is described.
 */
export default class LanternOfTheChainedReaper extends SRDSummonItem {

  static FLAME = "Ghostly Flame";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(LanternOfTheChainedReaper.FLAME, {
        activationType: "bonus",
        condition: "Snuff or ignite the lantern's light while you are within 30 feet of it; it needs no fuel",
        duration: { value: "", units: "spec", special: "Until snuffed" },
        effects: true,
      }),
      ...(super.additionalActivities ?? []),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const bonus = relicBonus(this);
    return [
      {
        name: LanternOfTheChainedReaper.FLAME,
        activityMatch: LanternOfTheChainedReaper.FLAME,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `Blue-green light: Bright Light in a 30-foot radius and Dim Light for an additional 30 feet. Creatures in the Border Ethereal within the Bright Light are visible. While you hold the lit lantern, +${bonus} to Intelligence (Investigation) and Wisdom (Perception) checks.`,
        },
        changes: [
          helper.unsignedAddChange(`${bonus}`, 20, "system.skills.inv.roll.bonus"),
          helper.unsignedAddChange(`${bonus}`, 20, "system.skills.prc.roll.bonus"),
          helper.upgradeChange("60", 20, "token.light.dim"),
          helper.upgradeChange("30", 20, "token.light.bright"),
          helper.overrideChange("#4fd6c2", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
          helper.overrideChange("ghost", 20, "token.light.animation.type"),
          helper.overrideChange("2", 20, "token.light.animation.speed"),
          helper.overrideChange("2", 20, "token.light.animation.intensity"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    const descriptionSuffix = relicRootNote(this, "ddbLanternOfTheChainedReaper");
    return { retainActivityUseSpent: true, ...(descriptionSuffix ? { descriptionSuffix } : {}) };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    // the root carries every rarity's casts but builds at Rare
    if (isRelicRoot(this)) removeItemCasts(this.data, ["Detect Magic", "Scorching Ray"]);
    setItemCastUses(this.data, { limited: ["Scorching Ray"], period: "dusk", max: "3", unlimited: ["Detect Magic"] });
    setItemCastDetails(this.data, {
      "Scorching Ray": { level: 5, attack: 11 },
      "Detect Magic": { activation: actionActivation("Ends early if you extinguish the light or stop holding the lantern") },
    });
  }

}
