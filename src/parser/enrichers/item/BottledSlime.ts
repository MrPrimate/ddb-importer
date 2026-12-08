import SRDSummonItem from "./SRDSummonItem";

/**
 * Bottled Slime (Obojima: Tales from the Tall Grass): thrown to an unoccupied space within 30 feet,
 * it shatters and a soda slime appears there, acting of its own volition. The summon is the SRD
 * summon table's entry (the book's Soda Slime by DDB id), which this extends to spend the potion.
 */
export default class BottledSlime extends SRDSummonItem {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return { ...activity, addItemConsume: true };
  }

}
