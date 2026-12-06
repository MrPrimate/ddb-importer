import _MagicalMeal from "./_MagicalMeal";

/**
 * Mushroom Mélange (Heliana's Guide to Monster Hunting: Part 2), a magical meal: you sense corpses
 * within a radius set by rarity, are under speak with plants, and reduce damage of the fat's creature
 * type by a die set by rarity. All described, from the record's own benefits; nothing rolls.
 */
export default class MushroomMelange extends _MagicalMeal {

  meal = "Mushroom Mélange";

  // DDB's unsuffixed record leaves both values to rarity; it reads as Uncommon
  get benefits(): string {
    return this.recordBenefits
      .replace(/a radius \(varies by rarity\)/i, "a 60-foot radius")
      .replace(/roll a dice([^.]*?) \(varies by rarity\)/i, "roll a d4$1");
  }

}
