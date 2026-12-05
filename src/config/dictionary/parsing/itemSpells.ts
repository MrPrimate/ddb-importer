/**
 * Tunables for reading the spells a magic item casts from its description, when DDB ships the item
 * without them (src/parser/item/ItemDescriptionSpells.ts).
 */

/**
 * Spell names never read from item text: words an item description uses in its own sense far more
 * often than it names the spell ("1 charge"). Lowercase.
 */
export const ITEM_DESCRIPTION_SPELL_IGNORED_NAMES: string[] = [
  "charge",
];

/**
 * One-word spell names that 2024 text also capitalises as a rules term, a school or an item noun
 * ("sheds Bright Light", "you have Resistance", "Divination spells", "the Shield"). Capitalisation
 * alone does not make these a spell; they need emphasis, "the X spell", "cast X", or a list.
 * Lowercase.
 */
export const ITEM_DESCRIPTION_SPELL_RULE_TERMS: string[] = [
  "darkness",
  "divination",
  "fly",
  "light",
  "resistance",
  "shield",
  "telepathy",
];

/**
 * Spellings item text uses for a spell, mapped to the spell's name. Lowercase. The SRD prints the
 * named spells without their wizard's name, and DDB carries those SRD copies as spells of their own,
 * so "Arcane Hand" would link a second spell beside the Bigby's Hand an enricher casts; when the
 * named spell is in the compendium, the alias wins over the SRD copy.
 */
export const ITEM_DESCRIPTION_SPELL_ALIASES: Record<string, string> = {
  "colour spray": "color spray",
  "acid arrow": "melf's acid arrow",
  "arcane hand": "bigby's hand",
  "arcane sword": "mordenkainen's sword",
  "arcanist's magic aura": "nystul's magic aura",
  "black tentacles": "evard's black tentacles",
  "faithful hound": "mordenkainen's faithful hound",
  "floating disk": "tenser's floating disk",
  "freezing sphere": "otiluke's freezing sphere",
  "hideous laughter": "tasha's hideous laughter",
  "instant summons": "drawmij's instant summons",
  "irresistible dance": "otto's irresistible dance",
  "magnificent mansion": "mordenkainen's magnificent mansion",
  "private sanctum": "mordenkainen's private sanctum",
  "resilient sphere": "otiluke's resilient sphere",
  "secret chest": "leomund's secret chest",
  "telepathic bond": "rary's telepathic bond",
  "tiny hut": "leomund's tiny hut",
};

/**
 * Items whose description names spells that the item does not cast as written, by DDB item name.
 * Their enricher builds the casts instead, or the item has none. The family entries here describe
 * every variant (each instrument, each elemental ring) and cast none of them themselves.
 */
export const ITEM_DESCRIPTION_SPELL_IGNORED_ITEMS: string[] = [
  "Instrument of the Bards",
  "Ring of Elemental Command",
  // a card's spells are what one draw gives, not casts of the deck
  "Deck of Many More Things",
  "Deck of Wonder",
];
