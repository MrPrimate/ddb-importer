import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemCast, itemFeature, itemProperty, noExtraAttackDamage, removeItemCasts, removeItemSpellListEntries } from "./_ItemActivities";
import { rarityAtLeast, rarityValue, recordRarity } from "./_RarityTier";

/**
 * Bonze's Bokken, Wind Ripper (Heliana's Guide to Monster Hunting: Part 2), every weapon record. DDB's
 * bludgeoning damage, magic bonus (+1 Very Rare, +2 Legendary) and Legendary Auran stand, and its 5
 * charges (1d4 + 1 at dawn). Wind Rip is a ranged spell attack replacing a weapon attack, 30/60 feet
 * with the sword's ability modifier, for 1d8 to 2d8 thunder by rarity, not added to the sword's hits as
 * DDB's thunder modifier was. Gale is the 15-foot cube of wind; Gust Rider (Rare and up) spends a charge
 * for a 40 to 60 foot flying speed until the end of the turn; Legendary casts fly on yourself for 2
 * charges (DDB attached the spell to the unsuffixed record only). The text's base item is the Rare
 * one, so DDB's unsuffixed record reads as Rare.
 */
export default class BonzesBokkenWindRipper extends WeaponProperties {

  static GUST = "Gust Rider";

  tier<T>(values: { uncommon: T; rare: T; "very rare": T; legendary: T }): T {
    return rarityValue(this.recordName, values, "rare");
  }

  // the Wind Rip's "ranged spell attack" wording makes the parser classify the sword's own swing
  // as a spell attack
  override get activity(): IDDBActivityData {
    const base = noExtraAttackDamage();
    return {
      ...super.activity,
      ...base,
      data: { ...base.data, attack: { type: { value: "melee", classification: "weapon" } } } as Partial<I5eActivity>,
    };
  }

  /**
   * Wind Rip uses the sword's ability modifier. A spell-classified attack with no ability set rolls
   * with the caster's spellcasting ability, so it is named: Dexterity for the finesse swords (rapier,
   * scimitar, shortsword), Strength otherwise. dnd5e adds the sword's magic bonus to the attack roll
   * only, as for any attack made with a magic item.
   */
  get windRipAbility(): string {
    return (/\b(?:Rapier|Scimitar|Shortsword)\b/).test(this.recordName) ? "dex" : "str";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dice = this.tier({ uncommon: [1, 8], rare: [1, 10], "very rare": [1, 12], legendary: [2, 8] });
    const result: IDDBAdditionalActivity[] = [
      itemProperty("Wind Rip", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: dice[0], denomination: dice[1], types: ["thunder"] })],
        condition: `Replace an attack of your Attack action with the sword: 30 feet, or 60 with Disadvantage. On a critical hit against a creature, it is Deafened until the end of its next turn; the wind rip can be heard 100 feet away${this.windRipAbility === "dex" ? ". A finesse sword: set the attack's ability to Strength if you use Strength with the sword" : ""}`,
        range: { value: "60", units: "ft", special: "" },
        noeffect: true,
        data: {
          attack: { ability: this.windRipAbility, type: { value: "ranged", classification: "spell" } },
          visibility: { requireMagic: true },
          duration: { value: "", units: "inst", special: "", override: true },
        } as Partial<I5eActivity>,
      }),
      itemFeature("Gale", {
        activationType: "action",
        condition: "While holding the sword: strong winds swirl in a cube up to 15 feet on a side originating from you, dispersing gases; the cube does not move with you",
        duration: { value: "1", units: "round", special: "Until the end of your next turn" },
      }),
    ];
    if (rarityAtLeast(this.recordName, "rare", "rare")) {
      result.push(itemFeature(BonzesBokkenWindRipper.GUST, {
        activationType: "bonus",
        condition: "While holding the sword",
        charges: "1",
        duration: { value: "", units: "spec", special: "Until the end of your turn" },
        effects: true,
      }));
    }
    // DDB attaches the fly spell only to the unsuffixed record
    if (recordRarity(this.recordName) === "legendary") {
      const fly = itemCast("Fly", { charges: 2 });
      // the sword casts it on yourself only
      foundry.utils.setProperty(fly, "overrides.data.range", { value: null, units: "self", special: "", override: true });
      foundry.utils.setProperty(fly, "overrides.data.target", {
        override: true,
        affects: { type: "self", count: "", choice: false, special: "" },
        template: { type: "", size: "", units: "ft", count: "", contiguous: false },
      });
      result.push(fly);
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    if (!rarityAtLeast(this.recordName, "rare", "rare")) return [];
    const speed = this.tier({ uncommon: "40", rare: "40", "very rare": "50", legendary: "60" });
    return [{
      name: BonzesBokkenWindRipper.GUST,
      activityMatch: BonzesBokkenWindRipper.GUST,
      options: { transfer: false, durationSeconds: null, expiry: "turnEnd", description: `A sustained gust lifts you: a flying speed of ${speed} feet until the end of your turn.` },
      changes: [DDBEnricherData.ChangeHelper.upgradeChange(speed, 20, "system.attributes.movement.speeds.fly")],
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        // the unsuffixed record carries the Legendary variant's fly cast; it reads as Rare
        if (recordRarity(this.recordName) === "legendary") return;
        removeItemCasts(enricher.data, ["Fly"]);
        removeItemSpellListEntries(enricher, ["Fly"]);
      },
    };
  }

}
