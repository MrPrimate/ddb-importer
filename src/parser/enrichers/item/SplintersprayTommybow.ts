import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import _ReloadFirearm from "./_ReloadFirearm";
import { itemProperty } from "./_ItemActivities";
import { rarityValue } from "./_RarityTier";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Splinterspray Tommybow (Heliana's Guide to Monster Hunting: Part 2), every tommybow record:
 * Reload (3), a three-shot magazine as the item's uses, reloaded as an action only (the record's
 * text). Splinterspray is an action and one of the bow's own charges (6, Rare 9, Very Rare 12, all
 * back at dawn), held on the activity as the magazine takes the item uses: separate attack rolls
 * against two creatures within 5 feet of each other, each hit dealing 2d4 (3d4, 4d4) piercing plus
 * the usual modifiers; the second creature is its own attack, spending nothing. DDB's parse made it
 * a "Restriction:" attack. DDB's unsuffixed record reads as Uncommon.
 */
export default class SplintersprayTommybow extends _ReloadFirearm {

  capacity = 3;

  static SECOND = "Splinterspray: Second Target";

  get recordName(): string {
    return this.ddbName;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get stopDefaultActivity(): boolean {
    return (this.ddbParser as DDBItem | undefined)?.parsingType !== "weapon";
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const charges = rarityValue(this.recordName, { uncommon: "6", rare: "9", "very rare": "12" });
    const dice = rarityValue(this.recordName, { uncommon: 2, rare: 3, "very rare": 4 });
    const range = (this.ddbParser as DDBItem).ddbDefinition;
    const splinter = itemProperty("Splinterspray", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 4, bonus: "@mod", types: ["piercing"] })],
      activationType: "action",
      condition: `Pull the trigger extra hard: instead of the normal attack, make separate attack rolls against two creatures within 5 feet of each other. One charge, one shot and one bolt cover both: roll the first creature here and the second with ${SplintersprayTommybow.SECOND}, with no ammunition chosen`,
      range: { value: String(range.range || 30), units: "ft", special: "" },
      uses: { max: charges, period: "dawn" },
      noeffect: true,
      data: { attack: { ability: "", type: { value: "ranged", classification: "weapon" } } } as Partial<I5eActivity>,
    });
    // its own card, so the second creature's critical is not read from the first attack
    const second = itemProperty(SplintersprayTommybow.SECOND, DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: dice, denomination: 4, bonus: "@mod", types: ["piercing"] })],
      activationType: "special",
      condition: "The second creature of the same Splinterspray, within 5 feet of the first: it spends no charge, shot or bolt",
      range: { value: String(range.range || 30), units: "ft", special: "" },
      noeffect: true,
      data: { attack: { ability: "", type: { value: "ranged", classification: "weapon" } } } as Partial<I5eActivity>,
    });
    // the weapon's normal and long range, which an overridden activity range would hide
    for (const activity of [splinter, second]) foundry.utils.setProperty(activity, "overrides.data.range.override", false);
    // a shot from the magazine as well as the bow's charge
    if (this.supported) foundry.utils.setProperty(splinter, "overrides.addItemConsume", true);
    return [...super.additionalActivities, splinter, second];
  }

  override get override(): IDDBOverrideData | null {
    // the unsuffixed ammunition record has no magazine, and its parsed charges are Splinterspray's
    return super.override ?? { uses: limitedUses({ max: "" }) };
  }

}
