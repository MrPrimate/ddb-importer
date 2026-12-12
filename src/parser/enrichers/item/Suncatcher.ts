import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemCast, itemFeature, itemProperty, itemUses, noExtraAttackDamage, optinSaveAdvantage } from "./_ItemActivities";
import { rarityAtLeast, rarityValue } from "./_RarityTier";
import { activityRoll, damagePatch, feetRange, specialRange } from "../data/ActivityShapes";

/**
 * Suncatcher (Heliana's Guide to Monster Hunting: Part 2): 7 charges, 1d6 + 1 back at dawn (DDB's
 * recovery read 1) and one more per hour in direct sunlight (by hand). The staff's quarterstaff
 * attack stands. Radiant Absorption, a reaction and a charge when a creature within 30 feet takes
 * radiant damage, reduces it by 1d8 (Rare 2d8, Very Rare 3d8) plus your spellcasting modifier,
 * minimum 1. Radiant Deliverance spends 1 to 3 charges on a spell attack hit for 1d6 radiant per
 * charge (consumption scaling). While attuned you have Advantage against being charmed (an AC5e
 * opt-in on saves, a disabled effect without it). Rare and Very Rare know the flare and light
 * cantrips (at-will casts); Very Rare's flare has +2 to its attack and damage rolls. DDB's daydream
 * and blinding radiance casts stand. DDB's unsuffixed record reads as Uncommon.
 */
export default class Suncatcher extends DDBEnricherData {

  get recordName(): string {
    return this.ddbName;
  }

  // a staff keeps its quarterstaff attack as the primary; a rod or wand has no attack, and the parse
  // of its text is replaced by the activities below
  override get stopDefaultActivity(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType !== "staff";
  }

  // DDB's parse puts Radiant Deliverance's 1d6 on the staff's swing; it is its own activity below
  override get activity(): IDDBActivityData | null {
    return (this.ddbParser as DDBItem | undefined)?.parsingType === "staff" ? noExtraAttackDamage() : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const dice = rarityValue(this.recordName, { uncommon: 1, rare: 2, "very rare": 3 });
    const result: IDDBAdditionalActivity[] = [
      itemFeature("Radiant Absorption", {
        activationType: "reaction",
        condition: "A creature within 30 feet of you takes radiant damage: the damage it takes is reduced by the roll (minimum 1)",
        charges: "1",
        targetCreature: true,
        range: feetRange("30"),
        roll: activityRoll({ formula: `max(1, ${dice}d8 + @attributes.spell.mod)`, name: "Damage Reduction" }),
      }),
      itemProperty("Radiant Deliverance", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["radiant"], scalingMode: "whole", scalingNumber: 1 })],
        condition: "You hit a target with a spell attack while holding the suncatcher: spend up to 3 charges, 1d6 radiant per charge, rolled as a critical if the spell attack was",
        charges: "1",
        scalingMax: "3",
        range: specialRange("The target of your spell attack"),
        noeffect: true,
        data: { damage: damagePatch({ critical: true }) } as Partial<I5eActivity>,
      }),
      itemFeature("Dreamcatcher", {
        condition: "While attuned, you are aware when a creature uses the dream spell to contact you, and can end the spell early",
      }),
    ];
    if (rarityAtLeast(this.recordName, "rare", "uncommon")) {
      result.push(itemCast("Flare"), itemCast("Light"));
    }
    return result;
  }

  override get effects(): IDDBEffectHint[] {
    const result = optinSaveAdvantage(
      "Suncatcher: Fey Arrogance",
      "A saving throw against being charmed",
      "Advantage on ability checks and saving throws made to resist being charmed.",
    );
    if (rarityAtLeast(this.recordName, "very rare", "uncommon")) {
      const helper = DDBEnricherData.ChangeHelper;
      const flare: IEffectChangeFilter = { k: "item.identifier", o: "exact", v: "flare" };
      result.push({
        name: "Suncatcher: Flare",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "+2 to the attack and damage rolls of the flare cantrip." },
        changes: [
          helper.ruleBonusChange("attack", "2", { conditions: [flare] }),
          helper.ruleBonusChange("damage", "2", { conditions: [flare] }),
        ],
      });
    }
    return result;
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "7", [{ period: "dawn", type: "formula", formula: "1d6 + 1" }]);
  }

}
