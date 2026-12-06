import DDBEnricherData from "../data/DDBEnricherData";
import _MagicalMeal from "./_MagicalMeal";

/**
 * Rakoyaki (Heliana's Guide to Monster Hunting: Part 2), a magical meal: spells up to a level set by
 * rarity can't affect or detect you unless you wish (described), +1 to +4 to Charisma checks, and the
 * first hit each turn against a creature of the blood's type deals 1d4 to 1d10 extra damage of the
 * attack's type (an AC5e opt-in, as the target's type is the table's call). DDB raised the Charisma
 * score instead of the checks.
 */
export default class Rakoyaki extends _MagicalMeal {

  meal = "Rakoyaki";

  get charisma(): string {
    return this.tier({ uncommon: "1", rare: "2", "very rare": "3", legendary: "4" });
  }

  get blood(): string {
    return this.tier({ uncommon: "1d4", rare: "1d6", "very rare": "1d8", legendary: "1d10" });
  }

  get benefits(): string {
    const level = this.tier({ uncommon: "cantrips", rare: "1st-level spells or lower", "very rare": "2nd-level spells or lower", legendary: "3rd-level spells or lower" });
    return `Boss Meal: you can't be affected or detected by ${level} unless you wish to be. Fiend Brain: +${this.charisma} to Charisma checks. Blood: the first time each turn you hit a creature whose type matches the blood's, the attack deals ${this.blood} extra damage of its type.`;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get mealChanges(): IActiveEffectChangeData[] {
    return [DDBEnricherData.ChangeHelper.signedAddChange(this.charisma, 20, "system.abilities.cha.bonuses.check")];
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    return [this.damageBonus(`optin; bonus=${this.blood}; oncePerTurn; hasAttack; name=${this.meal}: Blood; description=The target's creature type matches the blood you ate`)];
  }

}
