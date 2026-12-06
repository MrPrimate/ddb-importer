import SRDSummonItem from "./SRDSummonItem";

/**
 * Foxfire Charm (The Griffon's Saddlebag: Book Two): placed in a hot enough fire, it creates a
 * harmless fire elemental fox that tends the fire, using the cat's statistics: the SRD summon table's
 * entry, which this extends to make the fox an elemental. Its fire and poison immunity, languages and
 * light are in the activity's condition.
 */
export default class FoxfireCharm extends SRDSummonItem {

  override get activity(): IDDBActivityData | null {
    const activity = super.activity;
    if (!activity) return null;
    return {
      ...activity,
      data: { ...activity.data, creatureTypes: ["elemental"] },
    };
  }

}
