/**
 * Class features and feats that cast a spell through a `cast` activity (Nature's Gift, the
 * Magus's Spell Surge, Eldritch Invocations...) link the spells compendium's copy by name during
 * the feature parse, and the spell parse leaves DDB's own copy of the spell out. A spell the
 * compendium lacks would leave the cast with no spell and the character without it.
 *
 * On a character import (DDBCharacterImporter turns this on) the step below runs before the
 * features are parsed: it finds every such spell DDB lists on the character whose definition the
 * compendium lacks, and a GM munches it there from the character's own DDB entry. Then the enricher
 * cast lookup records any cast that still found no spell, the spell parse keeps DDB's copy of that
 * spell (CharacterSpellFactory#keepFeatureCastSpell), and the import warns about the copies kept.
 */

import DDBCharacter from "../DDBCharacter";
import { CompendiumHelper, logger } from "../../lib/_module";
import CharacterSpellFactory from "../spells/CharacterSpellFactory";
import DDBItem from "../item/DDBItem";
import { asGenericSpellEntry, munchSpellEntries, warnUnlinkedSpells } from "./itemSpells";

/** Feature-cast spells whose definition has no document in the spells compendium. */
export function findMissingFeatureSpells(
  spells: IDDBFeatureCastSpell[],
  spellCompendium: { index?: Iterable<any> } | null | undefined,
): IDDBFeatureCastSpell[] {
  const indexed = new Set<number>();
  for (const entry of spellCompendium?.index ?? []) {
    const id = foundry.utils.getProperty(entry, "flags.ddbimporter.definitionId");
    if (typeof id === "number") indexed.add(id);
  }
  return spells.filter((spell) => !indexed.has(spell.entry.definition.id));
}

/** The book a DDB spell definition comes from, by name, for the munch advice. */
function sourceBookName(entry: IDDBSpellEntry): string {
  const sourceId = entry.definition.sources?.[0]?.sourceId;
  const source = sourceId === undefined ? undefined : CONFIG.DDB?.sources?.find((s) => s.id === sourceId);
  return source ? (source.description || source.name) : "Unknown";
}

/** The spells whose DDB copies were kept, and the books a GM has to munch, for the import dialog. */
export function describeKeptFeatureSpells(kept: IDDBFeatureCastSpell[]): string {
  const books = new Set<string>();
  const lines = kept.map(({ entry, featureName }) => {
    const book = sourceBookName(entry);
    books.add(book);
    return `${entry.definition.name} (${featureName}) from ${book}`;
  });
  return `${kept.length} spell(s) this character's features cast could not be linked to the spells compendium, `
    + `so D&D Beyond's copies stay on the spell list: ${lines.join("; ")}. `
    + `Those copies do not spend the feature's own costs. `
    + `Ask the GM to munch spells from ${[...books].sort().join(", ")}, then import again.`;
}

/**
 * Munch into the spells compendium every spell a class feature or feat casts whose definition it
 * lacks, before the features are parsed. Only a GM can write the compendium; for anyone else, and
 * when the munch fails, the casts find no spell and the warning after the spell parse says what to
 * munch. A failed munch does not fail the import.
 */
export async function ensureFeatureSpellsInCompendium(ddb: IDDBData, {
  notifier = null,
  generateSummons = null,
}: { notifier?: TItemsNotifier | null; generateSummons?: boolean | null } = {}): Promise<void> {
  if (!game.user?.isGM) return;
  const spells = CharacterSpellFactory.featureCastSpellEntries(ddb);
  if (spells.length === 0) return;
  const spellCompendium = CompendiumHelper.getCompendiumType("spells", false);
  if (!spellCompendium) return;
  try {
    await DDBItem.prepareSpellCompendiumIndex();
    const missing = findMissingFeatureSpells(spells, spellCompendium);
    if (missing.length === 0) return;
    logger.info(`Munching ${missing.length} feature spell(s) missing from the spells compendium`, {
      missing: missing.map((spell) => spell.entry.definition.name),
    });
    await munchSpellEntries(missing.map((spell) => asGenericSpellEntry(spell.entry)), {
      notifier,
      generateSummons,
      label: "feature ",
    });
  } catch (err) {
    logger.error("Munching the missing feature spells failed", err);
  }
}

/**
 * Before any feature is parsed, munch the spells features cast that the spells compendium lacks.
 * Only character imports turn this on; mule and compendium characters skip it, as they do the
 * item spell step.
 */
DDBCharacter.prototype._ensureFeatureSpellsInCompendium = async function _ensureFeatureSpellsInCompendium(this: DDBCharacter) {
  // a DDBCharacter can be processed more than once
  this.featureCastFailures = new Set();
  this.keptFeatureCastSpells = [];
  const ddb = this.source?.ddb;
  const isCompendiumCharacter = this.isMuncher
    || (foundry.utils.getProperty(this.raw.character, "flags.ddbimporter.compendium") as boolean ?? false);
  if (!ddb || isCompendiumCharacter || !this.ensureFeatureSpellsInCompendium) return;
  await ensureFeatureSpellsInCompendium(ddb, { generateSummons: this.generateSummons });
};

/** After the spell parse, report the feature-cast spells whose DDB copies were kept. */
DDBCharacter.prototype._warnKeptFeatureSpells = function _warnKeptFeatureSpells(this: DDBCharacter) {
  if (this.keptFeatureCastSpells.length === 0) return;
  warnUnlinkedSpells(describeKeptFeatureSpells(this.keptFeatureCastSpells));
};
