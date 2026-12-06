import _MagicalMeal from "./_MagicalMeal";

/**
 * Skrapyard Sosig (Heliana's Guide to Monster Hunting: Part 2), a magical meal: temporary hit points
 * at the start of each of your turns and the egg's morphological change (described, from the record's
 * own benefits), and the first attack each turn that hits deals 1 to 4 extra lightning damage by
 * rarity (an AC5e bonus).
 */
export default class SkrapyardSosig extends _MagicalMeal {

  meal = "Skrapyard Sosig";

  get benefits(): string {
    return this.recordBenefits;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    const lightning = this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
    return [this.firstHitBonus(`${lightning}[lightning]`)];
  }

}
