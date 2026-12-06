import _MagicalMeal from "./_MagicalMeal";

/**
 * Aboleth Ramen (Heliana's Guide to Monster Hunting: Part 1), a magical meal: your melee weapon
 * attacks on your turn reach 5 feet further (10 at Very Rare and Legendary, described), and the first
 * attack each turn that hits deals 1 to 4 extra psychic damage by rarity (an AC5e bonus).
 */
export default class AbolethRamen extends _MagicalMeal {

  meal = "Aboleth Ramen";

  get psychic(): string {
    return this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
  }

  get benefits(): string {
    const reach = this.tier({ uncommon: 5, rare: 5, "very rare": 10, legendary: 10 });
    return `Boss Meal: when you make a melee weapon attack on your turn, its reach is ${reach} feet greater. Aberration Flesh: the first attack you make each turn that hits deals ${this.psychic} bonus psychic damage.`;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [this.firstHitBonus(`${this.psychic}[psychic]`)];
  }

}
