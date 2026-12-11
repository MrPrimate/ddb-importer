import DDBEnricherData from "../data/DDBEnricherData";
import { optinSkillAdvantage, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { rarityAtLeast } from "./_RarityTier";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Coat of Many Eyes (Exploring Eberron), every rarity record. DDB's 120-foot darkvision and the Rare
 * and Very Rare coats' +1 to AC stand. Eyes Everywhere's Advantage on Perception checks that rely on
 * sight is an AC5e opt-in (a disabled transfer effect without AC5e). The Rare and Very Rare coats see
 * Invisible creatures and objects within 120 feet, a token detection mode (DDB's invisible-sight made
 * no effect). Only the Very Rare coat casts arcane eye, once per Long Rest from the item's use; DDB
 * also gave the cast and the use to the unsuffixed record, which reads as Uncommon.
 */
export default class CoatOfManyEyes extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  // DDB's default action is the arcane eye cast's, an empty utility here
  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const result = optinSkillAdvantage(
      "Coat of Many Eyes: Eyes Everywhere",
      "prc",
      "A Perception check that relies on sight",
      "Advantage on Wisdom (Perception) checks that rely on sight.",
    );
    if (rarityAtLeast(this.recordName, "rare", "uncommon")) {
      result.push({
        name: "Coat of Many Eyes: See Invisibility",
        tokenChanges: DDBEnricherData.ChangeHelper.detectionModeChanges("seeInvisibility", 120),
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You can see Invisible creatures and objects within 120 feet of you.",
        },
      });
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) return {};
    return {
      uses: limitedUses({ max: "" }),
      func: ({ enricher }) => {
        // DDB's unsuffixed record carries the Rare coat's +1 AC; only Rare and Very Rare have it
        if (!rarityAtLeast(this.recordName, "rare", "uncommon")) foundry.utils.setProperty(enricher.data, "system.armor.magicalBonus", null);
        removeItemCasts(enricher.data, ["Arcane Eye"]);
        removeItemSpellListEntries(enricher, ["Arcane Eye"]);
      },
    };
  }

}
