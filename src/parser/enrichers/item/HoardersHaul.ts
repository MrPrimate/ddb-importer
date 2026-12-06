import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Hoarder's Haul (The Griffon's Saddlebag: Book Two), the Uncommon, Rare and Very Rare records: a
 * cart made from a dragon's horn. A container, so it keeps no activities: resizing it, locking objects
 * in it and the Wisdom save (frightened of the cart, plus psychic damage for the rare and very rare)
 * against a creature removing a locked object are in its description. DDB's frightened effect and
 * the very rare cart's flying speed are dropped: the cart, not its owner, flies, and nothing applies
 * the frightened status.
 */
export default class HoardersHaul extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

}
