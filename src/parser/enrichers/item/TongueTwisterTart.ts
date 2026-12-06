import _MagicalMeal from "./_MagicalMeal";

/**
 * Tongue Twister Tart (Heliana's Guide to Monster Hunting: Part 1), a magical meal: turning into a
 * piece of furniture and the brain's mental benefits (described, at the rarity's DC, distance and
 * bonus). The first attack each turn that hits deals 1 to 4 extra thunder damage by rarity (an AC5e
 * bonus).
 */
export default class TongueTwisterTart extends _MagicalMeal {

  meal = "Tongue Twister Tart";

  get thunder(): string {
    return this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
  }

  get benefits(): string {
    const dc = this.tier({ uncommon: "13", rare: "15", "very rare": "16", legendary: "17" });
    const telepathy = this.tier({ uncommon: "30", rare: "90", "very rare": "300", legendary: "900" });
    return `Boss Meal: as an action you turn into a piece of furniture of your size or back; while transformed your walking speed is 5 feet and you can only Dash or change back, and a creature that succeeds on a DC ${dc} Intelligence (Investigation) check as an action sees through it. Monstrosity Flesh: the first attack you make each turn that hits deals ${this.thunder} bonus thunder damage. Brain, by the brain's creature type: Aberration, telepathy with creatures you can see within ${telepathy} feet that share a language; Celestial or Fiend, +${this.thunder} to Charisma checks; Construct, +${this.thunder} to Intelligence checks; Fey, +${this.thunder} to Wisdom checks; Humanoid, +${this.thunder} to checks with one random skill.`;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [this.firstHitBonus(`${this.thunder}[thunder]`)];
  }

}
