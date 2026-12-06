import _MagicalMeal from "./_MagicalMeal";

/**
 * Suneater Steak and Eggs (Heliana's Guide to Monster Hunting: Part 2), a magical meal: healing at the
 * end of each turn in sunlight and the egg's morphological change (described, from the record's own
 * benefits). The first attack each turn that hits deals 1 to 4 extra radiant damage by rarity (an
 * AC5e bonus), and the first hit each turn against a creature of the blood's type 1d4 to 1d10 extra
 * damage of the attack's type (an AC5e opt-in, as the target's type is the table's call).
 */
export default class SuneaterSteakAndEggs extends _MagicalMeal {

  meal = "Suneater Steak and Eggs";

  get benefits(): string {
    return this.recordBenefits;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    const radiant = this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
    const blood = this.tier({ uncommon: "1d4", rare: "1d6", "very rare": "1d8", legendary: "1d10" });
    return [
      this.firstHitBonus(`${radiant}[radiant]`),
      this.damageBonus(`optin; bonus=${blood}; oncePerTurn; hasAttack; name=${this.meal}: Blood; description=The target's creature type matches the blood you ate`),
    ];
  }

}
