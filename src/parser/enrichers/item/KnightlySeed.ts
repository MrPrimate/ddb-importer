import IllusionSeed from "./_IllusionSeed";

/**
 * Knightly Seed (Book of Ebon Tides): cracked and thrown, it becomes a knight and steed who serve you
 * for a week and a day, chosen by a Strength (Athletics) or Dexterity (Acrobatics) check against the
 * book's table.
 */
export default class KnightlySeed extends IllusionSeed {

  get creates(): string {
    return "it becomes the knight and steed your Strength (Athletics) or Dexterity (Acrobatics) check reaches on the table, serving you (as squire if you are a knight)";
  }

  override get lasts(): string {
    return "A week and a day";
  }

  override get throwCheck(): string[] {
    return ["ath", "acr"];
  }

}
