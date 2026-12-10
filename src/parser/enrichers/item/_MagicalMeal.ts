import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemText, usedUpItemUses } from "./_ItemActivities";
import { rarityValue, TItemRarityTier } from "./_RarityTier";
import { activityDuration } from "../data/ActivityShapes";

/**
 * A magical meal (Heliana's Guide to Monster Hunting): 10 minutes to eat, feeding one Large
 * creature or up to four Medium or smaller ones, whose benefits last 8 hours (or until dispelled or
 * another magical meal is eaten). DDB's record is equipment; the meal is a food consumable, and Eat
 * spends its single use, eating it, and applies the meal effect, which takes the activity's 8 hours. DDB's parse rolled the meal's bonus damage when it was eaten. Each meal names its benefits
 * at the record's rarity; DDB's unsuffixed record reads as Uncommon.
 */
export default abstract class _MagicalMeal extends DDBEnricherData {

  /** The meal's family name, for the effect. */
  abstract meal: string;

  /** The meal's benefits at this rarity, as the meal effect's description. */
  abstract get benefits(): string;

  override get documentStub(): IDDBDocumentStub {
    return consumableStub("food");
  }

  get recordName(): string {
    return this.ddbName;
  }

  tier<T>(values: Partial<Record<TItemRarityTier, T>>): T {
    return rarityValue(this.recordName, values);
  }

  /**
   * The record's own list of benefits ("For the duration, you gain the following benefits: ..."), at
   * its rarity's values, for meals whose creature-type tables are too long to restate.
   */
  get recordBenefits(): string {
    const text = itemText(this);
    const start = text.search(/following benefits:/i);
    return start === -1 ? text : text.slice(start + "following benefits:".length).trim();
  }

  /** An AC5e damage bonus from the meal. */
  damageBonus(value: string): IAC5eActiveEffectChangeData {
    return DDBEnricherData.ChangeHelper.ac5eChange(value, 20, "flags.automated-conditions-5e.damage.bonus");
  }

  /** "The first attack you make each turn that hits deals N bonus damage" as an AC5e damage bonus. */
  firstHitBonus(bonus: string, condition = ""): IAC5eActiveEffectChangeData {
    return this.damageBonus(`bonus=${bonus}; oncePerTurn; hasAttack${condition ? ` && ${condition}` : ""}; name=${this.meal}`);
  }

  get mealChanges(): IActiveEffectChangeData[] {
    return [];
  }

  get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [];
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Eat",
      activationType: "minute",
      activationValue: 10,
      activationCondition: "The meal feeds one Large creature or up to four Medium or smaller creatures",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "creature",
      targetCount: "4",
      targetChoice: true,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "The creatures sharing the meal", override: true },
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: `${this.meal}: Meal`,
      options: {
        transfer: false,
        // no expiry parsed from the text's turn wording, so the effect takes Eat's 8 hours
        expiry: null,
        description: `${this.benefits} The benefits last 8 hours, until dispelled by dispel magic or similar magic, or until you eat another magical meal.`,
      },
      changes: this.mealChanges,
      ac5eChanges: this.mealAc5eChanges,
    }];
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "1");
  }

}
