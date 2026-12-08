import logger from "../../lib/Logger";

/**
 * Shared plumbing for the hooks that finish an importer item's cached cast spell. dnd5e creates the
 * cached copy once (`preCreateItem`) and afterwards, when the cast activity changes what the copy gets
 * (an edit, a re-import updating the item in place), only updates the copy's cast enchantment, so a
 * change made to the copy at creation must also be redone or undone then. A value the hooks wrote is
 * changed again only while it still holds what they wrote, so an edit made on the copy itself stays.
 */

/** dnd5e's id for the enchantment a cast puts on its cached spell (`CastActivity.ENCHANTMENT_ID`). */
function castEnchantmentId(): string {
  const cast = (CONFIG.DND5E.activityTypes as Record<string, { documentClass?: { ENCHANTMENT_ID?: string } }>).cast;
  // dnd5e's staticID("dnd5espellchanges"), cut to 16 characters
  return cast?.documentClass?.ENCHANTMENT_ID ?? "dnd5espellchange";
}

/** The parts of a cached spell the cast hooks read: its actor, its source data and its flags. */
interface ICastCachedSpell {
  id?: string | null;
  parent?: { items?: { get(id: string): any } } | null;
  _source?: {
    flags?: { dnd5e?: { cachedFor?: string }; ddbimporter?: Record<string, unknown> };
    system?: Record<string, any>;
    effects?: Record<string, any>[];
  };
}

/** The importer item's cast activity a cached spell was made for, or null for any other item. */
export function importerCastFor(spell: ICastCachedSpell): Record<string, any> | null {
  const cachedFor = spell._source?.flags?.dnd5e?.cachedFor;
  const match = cachedFor?.match(/^\.Item\.([^.]+)\.Activity\.([^.]+)$/);
  if (!match) return null;
  const item = spell.parent?.items?.get(match[1]) as { flags?: { ddbimporter?: unknown }; system?: any } | undefined;
  if (!item?.flags?.ddbimporter) return null;
  return item.system?.activities?.get(match[2]) ?? null;
}

/** Each cached spell's pending refresh, so a second cast edit waits for the first one's writes. */
const pending = new Map<string, Promise<unknown>>();

/**
 * Calls `refresh` with a cached spell when dnd5e updates its cast enchantment, on the client that made
 * the change. Refreshes of one spell run in turn, each on the actor's current copy (none once it is
 * deleted), and a failed write is logged.
 */
export function onCastSpellRefresh(refresh: (spell: any) => Promise<unknown> | unknown) {
  Hooks.on<"updateActiveEffect">("updateActiveEffect", (effect, _changed, _options, userId) => {
    if (userId !== game.user?.id || effect.id !== castEnchantmentId()) return;
    const spell = effect.parent as ICastCachedSpell | null;
    if (!spell?.id || !spell._source?.flags?.dnd5e?.cachedFor) return;
    const key = `${(spell.parent as { uuid?: string } | null)?.uuid ?? ""}.${spell.id}`;
    const run = async () => {
      const live = spell.parent?.items?.get(spell.id!);
      if (live) await refresh(live);
    };
    const next = (pending.get(key) ?? Promise.resolve())
      .then(run)
      .catch((error) => logger.warn("DDB Importer: could not refresh a cached cast spell", error))
      .finally(() => {
        if (pending.get(key) === next) pending.delete(key);
      });
    pending.set(key, next);
  });
}
