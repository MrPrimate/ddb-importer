/**
 * Spells granted by magic items are cast through a `cast` activity on the item that points
 * at the spell document in the spells compendium (dnd5e materialises the character's copy
 * from that link). The inventory parse can only build the link when the compendium holds the
 * spell, so before the items are parsed this step finds every item spell the character
 * carries that the compendium lacks and either munches it there (a GM can write compendia)
 * or warns with the list of spells and source books the GM needs to munch.
 */

import { CompendiumHelper, DDBItemImporter, DDBSources, logger } from "../../lib/_module";
import GenericSpellFactory from "../spells/GenericSpellFactory";
import DDBItem from "../item/DDBItem";

function definitionIdOf(spell: I5eSpellItem): number | null {
  const id = spell.flags?.ddbimporter?.definitionId;
  return typeof id === "number" ? id : null;
}

/** Item spells whose definition has no document in the spells compendium, one per definition. */
export function findMissingItemSpells(itemSpells: I5eSpellItem[], spellCompendium: { index?: Iterable<any> } | null | undefined): I5eSpellItem[] {
  const indexed = new Set<number>();
  for (const entry of spellCompendium?.index ?? []) {
    const id = foundry.utils.getProperty(entry, "flags.ddbimporter.definitionId");
    if (typeof id === "number") indexed.add(id);
  }
  const missing = new Map<number, I5eSpellItem>();
  for (const spell of itemSpells) {
    const id = definitionIdOf(spell);
    if (id === null || indexed.has(id) || missing.has(id)) continue;
    missing.set(id, spell);
  }
  return [...missing.values()];
}

/** The spells and the books a GM has to munch, for the import dialog. */
export function describeMissingItemSpells(missing: I5eSpellItem[]): string {
  const books = new Set<string>();
  const lines = missing.map((spell) => {
    const book = DDBSources.getDocumentSourceBookName(spell as unknown as TAll5eDocuments);
    books.add(book);
    const item = spell.flags?.ddbimporter?.dndbeyond?.lookupName;
    return `${spell.flags?.ddbimporter?.originalName ?? spell.name}${item ? ` (${item})` : ""} from ${book}`;
  });
  return `The spells compendium is missing ${missing.length} spell(s) this character's items cast: ${lines.join("; ")}. `
    + `Ask the GM to munch spells from: ${[...books].sort().join(", ")}.`;
}

/**
 * A character's DDB spell entry as the spell muncher would see it, so the compendium receives the
 * generic spell document rather than a copy flavoured by what grants it. An item's or a feature's
 * entry carries its charges or limited use, cast level, save DC, casting time and prepared or
 * ritual state. A spell parsed with the charges spends uses it does not have (its activities
 * consume "itemUses" with no spell slot), so every cast linking it fails; all of these are cleared.
 */
export function asGenericSpellEntry(entry: IDDBSpellEntry): IDDBSpellEntry {
  return {
    ...entry,
    limitedUse: null,
    castAtLevel: null,
    overrideSaveDc: null,
    usesSpellSlot: true,
    // the definition's own casting time, and none of the grant's prepared or ritual state
    activation: entry.definition.activation,
    alwaysPrepared: false,
    prepared: false,
    castOnlyAsRitual: false,
    ritualCastingType: null,
    restriction: null,
  };
}

/** The raw DDB entries behind the missing item spells, as generic spell entries. */
export function rawEntriesFor(ddb: IDDBData, missing: I5eSpellItem[]): IDDBSpellEntry[] {
  const wanted = new Set(missing.map(definitionIdOf));
  const entries = new Map<number, IDDBSpellEntry>();
  for (const entry of [...(ddb.character.spells.item ?? []), ...(ddb.unequippedItemSpells ?? [])]) {
    const id = entry.definition?.id;
    if (id === undefined || !wanted.has(id) || entries.has(id)) continue;
    entries.set(id, asGenericSpellEntry(entry));
  }
  return [...entries.values()];
}

/**
 * Munch generic spell entries into the spells compendium the way the spell muncher does
 * (generic parse, folders, index refresh), adding documents only: a character import must never
 * empty the shared pack (the DEV delete-all option) or leave it unlocked. Throws when the write
 * cannot happen.
 */
export async function munchSpellEntries(entries: IDDBSpellEntry[], {
  notifier = null,
  generateSummons = null,
  label = "",
}: { notifier?: TItemsNotifier | null; generateSummons?: boolean | null; label?: string } = {}): Promise<void> {
  if (entries.length === 0) return;
  if (notifier) notifier(`Adding ${entries.length} missing ${label}spell(s) to the spells compendium`, { nameField: true });
  const documents = await GenericSpellFactory.getSpells(entries, null, generateSummons);
  const pack = CompendiumHelper.getCompendiumType("spells", false);
  const wasLocked = pack?.locked ?? false;
  try {
    const handler = new DDBItemImporter<I5eSpellItem>("spells", documents, {
      matchFlags: ["is2014", "is2024"],
      notifier: notifier ?? undefined,
      allowDeleteAll: false,
    });
    await handler.init();
    await handler.iconAdditions();
    await handler.compendiumFolders.loadCompendium("spells", true);
    await handler.compendiumFolders.createSpellFoldersForDocuments({ documents: handler.documents });
    await handler.updateCompendium(false);
  } finally {
    // the importer unlocks the pack to write it
    if (wasLocked) await pack?.configure({ locked: true });
  }
  // the cast lookup reads definitionId off the cached index, which the write does not refresh
  await DDBItem.prepareSpellCompendiumIndex();
}

/**
 * Make sure every item spell the character carries exists in the spells compendium before
 * the inventory parse links them. A GM munches the missing ones on the spot; anyone else is
 * told which books the GM must munch. A spell that still cannot be linked does not fail the
 * import: the item parse leaves it on the character's spell list rather than as a cast
 * activity on the item, and the warning says what to munch.
 */
export async function ensureItemSpellsInCompendium(ddb: IDDBData, itemSpells: I5eSpellItem[], {
  notifier = null,
  generateSummons = null,
}: { notifier?: TItemsNotifier | null; generateSummons?: boolean | null } = {}): Promise<void> {
  if (itemSpells.length === 0) return;
  const spellCompendium = CompendiumHelper.getCompendiumType("spells", false);
  if (!spellCompendium) {
    warnUnlinkedSpells("No spells compendium is configured, so this character's item spells cannot be linked. Check the compendium settings.");
    return;
  }
  await DDBItem.prepareSpellCompendiumIndex();
  const missing = findMissingItemSpells(itemSpells, spellCompendium);
  if (missing.length === 0) return;

  const description = describeMissingItemSpells(missing);
  if (!game.user?.isGM) {
    warnUnlinkedSpells(description);
    return;
  }

  logger.info(`Munching ${missing.length} item spell(s) missing from the spells compendium`, { missing: missing.map((s) => s.name) });
  await munchSpellEntries(rawEntriesFor(ddb, missing), { notifier, generateSummons, label: "item " });

  const stillMissing = findMissingItemSpells(itemSpells, CompendiumHelper.getCompendiumType("spells", false));
  if (stillMissing.length > 0) {
    warnUnlinkedSpells(`${describeMissingItemSpells(stillMissing)} (The automatic munch did not add them; munch spells from the Muncher and import again.)`);
  }
}

/** Report spells that cannot be linked; the import carries on with them on the spell list. */
export function warnUnlinkedSpells(message: string): void {
  logger.warn(message);
  ui.notifications.warn(message, { permanent: true });
}
