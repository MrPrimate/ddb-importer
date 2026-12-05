export {};

global {

  /** A spell an item's description says it casts, read by ItemDescriptionSpells. */
  interface IItemDescriptionSpell {
    /** the spell name as the caller's name list spells it */
    name: string;
    /** charges one cast spends; null when the text names no cost */
    charges: number | null;
    /**
     * the most charges a cast can spend, when each extra charge raises the spell level; Infinity
     * for "1 or more of its charges", bounded by the item's own charges
     */
    maxCharges: number | null;
    /** the item's own save DC for the spell */
    dc: number | null;
    /** the item's own fixed spell attack bonus for the spell */
    attack: number | null;
    /** the spell level the item casts it at, when above the spell's own */
    castAtLevel: number | null;
    /** where in the description the spell was found */
    source: "sentence" | "list" | "table";
    /** the sentence, list entry or table row it came from */
    text: string;
  }

  interface IItemDescriptionSpellOptions {
    /** the spells that can be matched, by name; matching ignores case */
    spellNames: Iterable<string>;
    /** the item's own name, so a spell word inside it ("Weapon of Throne's Command") is not read */
    itemName?: string;
  }

}
