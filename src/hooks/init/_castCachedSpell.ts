/**
 * Shared plumbing for the hooks that finish an importer item's cached cast spell. dnd5e creates the
 * cached copy once (`preCreateItem`) and afterwards, when the cast activity changes (an edit, a
 * re-import updating the item in place), only updates the copy's cast enchantment, so a change made
 * to the copy at creation must also be redone or undone then.
 */

/** dnd5e's id for the enchantment a cast puts on its cached spell (`CastActivity.ENCHANTMENT_ID`). */
function castEnchantmentId(): string {
  const cast = (CONFIG.DND5E.activityTypes as Record<string, { documentClass?: { ENCHANTMENT_ID?: string } }>).cast;
  // dnd5e's staticID("dnd5espellchanges"), cut to 16 characters
  return cast?.documentClass?.ENCHANTMENT_ID ?? "dnd5espellchange";
}

/** The parts of a cached spell the cast hooks read: its actor, its source data and its flags. */
interface ICastCachedSpell {
  parent?: { items?: { get(id: string): ICastSourceItem | undefined } } | null;
  _source?: {
    flags?: { dnd5e?: { cachedFor?: string }; ddbimporter?: Record<string, unknown> };
    system?: Record<string, any>;
    effects?: Record<string, any>[];
  };
}

/** The item holding the cast, as the hooks read it. */
interface ICastSourceItem {
  flags?: { ddbimporter?: unknown };
  system?: { activities?: { get(id: string): Record<string, any> | undefined } };
}

/** The importer item's cast activity a cached spell was made for, or null for any other item. */
export function importerCastFor(spell: ICastCachedSpell): Record<string, any> | null {
  const cachedFor = spell._source?.flags?.dnd5e?.cachedFor;
  const match = cachedFor?.match(/^\.Item\.([^.]+)\.Activity\.([^.]+)$/);
  if (!match) return null;
  const item = spell.parent?.items?.get(match[1]);
  if (!item?.flags?.ddbimporter) return null;
  return item.system?.activities?.get(match[2]) ?? null;
}

/**
 * Calls `refresh` with a cached spell when dnd5e updates its cast enchantment, on the client that made
 * the change.
 */
export function onCastSpellRefresh(refresh: (spell: any) => unknown) {
  Hooks.on<"updateActiveEffect">("updateActiveEffect", (effect, _changed, _options, userId) => {
    if (userId !== game.user?.id || effect.id !== castEnchantmentId()) return;
    const spell = effect.parent as { _source?: ICastCachedSpell["_source"] } | null;
    if (!spell?._source?.flags?.dnd5e?.cachedFor) return;
    refresh(spell);
  });
}
