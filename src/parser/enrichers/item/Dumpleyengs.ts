import _MagicalMeal from "./_MagicalMeal";

/**
 * Dumpleyengs (Heliana's Guide to Monster Hunting: Part 1), a magical meal: Daydream once an hour
 * without components, Detect Magic, and hearts of the eaten type sensed (described, at the rarity's
 * DC and distances). The first hit each turn on a creature of the eaten blood's type deals 1d4 to 1d10
 * extra damage of the attack's type: an AC5e opt-in, as the type is the cook's.
 */
export default class Dumpleyengs extends _MagicalMeal {

  meal = "Dumpleyengs";

  get blood(): string {
    return this.tier({ uncommon: "1d4", rare: "1d6", "very rare": "1d8", legendary: "1d10" });
  }

  get benefits(): string {
    const dc = this.tier({ uncommon: "13", rare: "15", "very rare": "16", legendary: "17" });
    const detect = this.tier({ uncommon: "10", rare: "20", "very rare": "60", legendary: "180" });
    const heart = this.tier({ uncommon: "60 feet", rare: "240 feet", "very rare": "960 feet", legendary: "1 mile" });
    return `Boss Meal: you can cast daydream (save DC ${dc}) without components, once each hour. Aberration Eye: you are under the effects of detect magic with a ${detect}-foot radius. Blood: the first time each turn you hit a creature of the blood's type, the attack deals ${this.blood} bonus damage of its own type. Heart: you know the direction of living (or undead) hearts of the heart's creature type within ${heart} of you.`;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [
      this.damageBonus(`optin; bonus=${this.blood}; oncePerTurn; hasAttack; name=${this.meal}: Blood; description=The first hit each turn on a creature of the eaten blood's type`),
    ];
  }

}
