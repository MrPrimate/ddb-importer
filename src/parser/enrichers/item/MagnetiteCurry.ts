import _MagicalMeal from "./_MagicalMeal";

/**
 * Magnetite Curry (Heliana's Guide to Monster Hunting: Part 1), a magical meal: nonmagical ferrous
 * weapon damage reduced, the liver's necrotic retort and the spice's effects (described, at the
 * rarity's values). The first attack each turn that hits deals 1 to 4 extra piercing damage by rarity
 * (an AC5e bonus).
 */
export default class MagnetiteCurry extends _MagicalMeal {

  meal = "Magnetite Curry";

  get piercing(): string {
    return this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
  }

  get benefits(): string {
    const reduction = this.tier({ uncommon: "1d6", rare: "1d8", "very rare": "1d10", legendary: "1d12" });
    const liver = this.tier({ uncommon: "1d4", rare: "1d6", "very rare": "1d8", legendary: "1d10" });
    const fly = this.tier({ uncommon: "", rare: " and have a flying speed of 15 feet", "very rare": " and have a flying speed of 30 feet", legendary: " and have a flying speed of 60 feet" });
    const thoughts = this.tier({ uncommon: "", rare: " and detect thoughts (save DC 15)", "very rare": " and detect thoughts (save DC 16)", legendary: " and detect thoughts (save DC 17)" });
    const dice = this.tier({ uncommon: "2d4", rare: "4d4", "very rare": "6d4", legendary: "8d4" });
    return `Boss Meal: damage from a nonmagical, ferrous weapon that hits you is reduced by ${reduction}, before Resistance. Dragon Flesh: the first attack you make each turn that hits deals ${this.piercing} bonus piercing damage. Liver: a creature of the liver's type that hits you with a melee attack takes ${liver} necrotic damage, once until the start of your next turn. Spice, by the spice's creature type: Celestial, you are under feather fall${fly}; Elemental, a random elemental cantrip at will; Fey, you are under detect evil and good${thoughts}; Fiend, ${dice} temporary hit points at the start of each minute; Plant, you are under speak with plants; Undead, your hit point maximum and hit points increase by ${dice}.`;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [this.firstHitBonus(`${this.piercing}[piercing]`)];
  }

}
