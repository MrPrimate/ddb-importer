import _MagicalMeal from "./_MagicalMeal";

/**
 * Jello Shot (Heliana's Guide to Monster Hunting: Part 1), a magical meal: Resistance to each damage
 * type that hits you for a minute, up to 1 or 2 at a time by rarity, and damage of the fat's type
 * reduced by a d4 to d10 (described). The first hit each turn on an Ooze deals 1d4 to 1d10 extra
 * damage of the attack's type (an AC5e bonus against Oozes).
 */
export default class JelloShot extends _MagicalMeal {

  meal = "Jello Shot";

  get ooze(): string {
    return this.tier({ uncommon: "1d4", rare: "1d6", "very rare": "1d8", legendary: "1d10" });
  }

  get benefits(): string {
    const limit = this.tier({ uncommon: "1", rare: "1", "very rare": "2", legendary: "2" });
    const die = this.tier({ uncommon: "d4", rare: "d6", "very rare": "d8", legendary: "d10" });
    return `Boss Meal: immediately after you take damage, you gain Resistance to that damage type for 1 minute, up to ${limit} at a time. Ooze Blood: the first time each turn you hit an Ooze, the attack deals ${this.ooze} bonus damage of its own type. Fat: damage you take of the type tied to the fat's creature type is reduced by a ${die} roll, before Resistance.`;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [this.firstHitBonus(this.ooze, "opponentActor.details.type.value === 'ooze'")];
  }

}
