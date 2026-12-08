import SRDSummonItem from "./SRDSummonItem";

/**
 * Carla Cackletooth's Corruption Cocktail (Obojima: Tales from the Tall Grass): poured out, it
 * summons 10 corrupted muks, at your beck and call and under your control until destroyed. The
 * summon is the SRD summon table's entry (the book's Corrupted Muk by DDB id), which this extends to
 * spend the potion.
 */
export default class CarlaCackletoothsCorruptionCocktail extends SRDSummonItem {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return { ...activity, addItemConsume: true };
  }

}
