import { CompendiumHelper, logger } from "../../../lib/_module";

/**
 * Before 7.6.5, a character import that munched the item spells the spells compendium lacked
 * parsed each from the item's DDB entry, so the "generic" compendium spell took on the item's
 * casting: an at-will, always-prepared spell whose activities spend the spell's own item uses
 * (which it has none of) with no spell slot, sometimes with the item's fixed save DC and cast level.
 * Every item cast linking a charged copy then failed, and so did the copies dnd5e caches on actors
 * for those casts; an at-will copy only stayed at will for anyone adding it from the compendium.
 * This repair puts such a spell back to the shape the spell muncher writes.
 *
 * On actors the at-will shape alone proves nothing: the monster parser copies a monster's at-will
 * spells from the same compendium in that very shape (Detect Magic, Invisibility). An actor's spell is
 * repaired only when it spends the item's charges or dnd5e cached it for an item cast (see
 * isItemFlavouredActorSpell).
 */

interface ISpellSource {
  type?: string;
  system?: {
    level?: number;
    method?: string;
    prepared?: number;
    uses?: { max?: string | number | null };
    activities?: Record<string, {
      _id?: string;
      consumption?: { spellSlot?: boolean; targets?: { type?: string; target?: string }[] };
      duration?: { units?: string; override?: boolean };
      save?: { dc?: { calculation?: string; formula?: string } };
    }>;
  };
  flags?: {
    dnd5e?: { cachedFor?: string };
    ddbimporter?: {
      ignoredConsumptionActivityIds?: string[];
      dndbeyond?: { lookup?: string; castAtLevel?: number | null; level?: number | null };
    };
  };
}

const spendsOwnItemUses = (targets: { type?: string; target?: string }[] | undefined) =>
  (targets ?? []).some((target) => target.type === "itemUses" && !target.target);

/**
 * Whether a spell's source data is an item-flavoured generic copy: a leveled spell from the generic
 * (spell muncher) parse marked at will, with no uses of its own. The spell muncher never writes a
 * generic spell at will; an item's entry did, for a spell the item casts at will (Detect Magic) and,
 * with the item's charges, for one whose activities then spend uses the spell does not have.
 * Spells that spend uses they do have (Goodberry's berries) and every class, feat or item spell
 * (other lookups) are not.
 */
export function isItemFlavouredSpell(spell: ISpellSource): boolean {
  if (spell.type !== "spell" || !((spell.system?.level ?? 0) > 0)) return false;
  if (spell.flags?.ddbimporter?.dndbeyond?.lookup !== "generic") return false;
  if (spell.system?.method !== "atwill") return false;
  return `${spell.system?.uses?.max ?? ""}`.trim() === "";
}

/**
 * Whether an actor's spell is an item-flavoured copy to repair: one whose activity spends the spell's
 * own (missing) uses with no slot, or a copy dnd5e cached for an item cast. A monster's own at-will
 * spell (copied from the compendium at will, spending nothing) is neither, and stays at will.
 */
export function isItemFlavouredActorSpell(spell: ISpellSource): boolean {
  if (!isItemFlavouredSpell(spell)) return false;
  if (spell.flags?.dnd5e?.cachedFor) return true;
  return Object.values(spell.system?.activities ?? {}).some((activity) =>
    activity.consumption?.spellSlot === false && spendsOwnItemUses(activity.consumption?.targets));
}

/**
 * The update that repairs an item-flavoured spell, or null when it is not one. The spell becomes a
 * normal, unprepared spell; each activity that spent the item's uses spends a spell slot again,
 * except a slot-free follow-up (one the importer marked as consuming nothing, or one with its own
 * instantaneous duration, as every slot-free follow-up the spell enrichers build has), which spends
 * nothing; a save the item fixed at its own DC goes back to the caster's spellcasting DC; the
 * item's cast level goes.
 */
export function itemFlavouredSpellRepair(
  spell: ISpellSource, unprepared = 0, { onActor = false }: { onActor?: boolean } = {},
): Record<string, unknown> | null {
  if (!(onActor ? isItemFlavouredActorSpell(spell) : isItemFlavouredSpell(spell))) return null;
  const update: Record<string, unknown> = {
    "system.method": "spell",
    "system.prepared": unprepared,
    "flags.ddbimporter.dndbeyond.castAtLevel": null,
    "flags.ddbimporter.dndbeyond.level": null,
  };
  const freeIds = new Set(spell.flags?.ddbimporter?.ignoredConsumptionActivityIds ?? []);
  for (const [id, activity] of Object.entries(spell.system?.activities ?? {})) {
    const targets = activity.consumption?.targets ?? [];
    if (activity.consumption?.spellSlot === false && spendsOwnItemUses(targets)) {
      const followUp = freeIds.has(id) || (activity.duration?.override === true && activity.duration?.units === "inst");
      update[`system.activities.${id}.consumption.targets`] = targets.filter((target) => !(target.type === "itemUses" && !target.target));
      update[`system.activities.${id}.consumption.spellSlot`] = !followUp;
    }
    const dc = activity.save?.dc;
    if (dc && !dc.calculation && (/^\d+$/).test(`${dc.formula ?? ""}`.trim())) {
      update[`system.activities.${id}.save.dc`] = { calculation: "spellcasting", formula: "" };
    }
  }
  return update;
}

function unpreparedState(): number {
  return CONFIG.DND5E.spellPreparationStates?.unprepared?.value ?? 0;
}

/** Repair the item-flavoured spells on one actor; returns how many it repaired. */
async function repairActorSpells(actor: Actor.Implementation): Promise<number> {
  const updates = actor.items
    .filter((item) => item.type === "spell")
    .map((item) => {
      const repair = itemFlavouredSpellRepair(item.toObject() as ISpellSource, unpreparedState(), { onActor: true });
      return repair ? { _id: item.id, ...repair } : null;
    })
    .filter((update): update is { _id: string } & Record<string, unknown> => update !== null);
  if (updates.length === 0) return 0;
  await actor.updateEmbeddedDocuments("Item", updates);
  return updates.length;
}

/** Unlock a compendium for the repair, returning a function that restores its lock. */
async function unlockForRepair(pack: CompendiumCollection.Any): Promise<() => Promise<void>> {
  if (!pack.locked) return async () => { /* was unlocked */ };
  await pack.configure({ locked: false });
  return async () => {
    await pack.configure({ locked: true });
  };
}

async function repairSpellsCompendium(): Promise<number> {
  const pack = CompendiumHelper.getCompendiumType("spells", false);
  if (!pack) return 0;
  const documents = await pack.getDocuments() as Item.Implementation[];
  const updates = documents
    .map((item) => {
      const repair = itemFlavouredSpellRepair(item.toObject() as ISpellSource, unpreparedState());
      return repair ? { _id: item.id, ...repair } : null;
    })
    .filter((update): update is { _id: string } & Record<string, unknown> => update !== null);
  if (updates.length === 0) return 0;
  const relock = await unlockForRepair(pack);
  try {
    await Item.implementation.updateDocuments(updates, { pack: pack.collection });
  } finally {
    await relock();
  }
  return updates.length;
}

/** The monsters compendium is large, so its actors load in batches. */
async function repairMonstersCompendium(): Promise<number> {
  const pack = CompendiumHelper.getCompendiumType("monsters", false);
  if (!pack) return 0;
  const ids = [...(await pack.getIndex())].map((entry) => entry._id);
  let repaired = 0;
  let relock: (() => Promise<void>) | null = null;
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const actors = await pack.getDocuments({ _id__in: ids.slice(i, i + 50) }) as Actor.Implementation[];
      for (const actor of actors) {
        if (!actor.items.some((item) => item.type === "spell" && isItemFlavouredActorSpell(item.toObject() as ISpellSource))) continue;
        relock ??= await unlockForRepair(pack);
        repaired += await repairActorSpells(actor);
      }
    }
  } finally {
    if (relock) await relock();
  }
  return repaired;
}

/**
 * Repair the item-flavoured spells in the DDB spells compendium, on the DDB monsters compendium's
 * actors and on every world actor (including the copies dnd5e caches there for item casts).
 */
export async function migrateItemFlavouredSpells(): Promise<void> {
  let compendiumSpells = 0;
  let monsterSpells = 0;
  let actorSpells = 0;
  try {
    compendiumSpells = await repairSpellsCompendium();
  } catch (err) {
    logger.error("Unable to repair the item spells in the spells compendium", err);
  }
  try {
    monsterSpells = await repairMonstersCompendium();
  } catch (err) {
    logger.error("Unable to repair the item spells in the monsters compendium", err);
  }
  for (const actor of game.actors ?? []) {
    try {
      actorSpells += await repairActorSpells(actor);
    } catch (err) {
      logger.error(`Unable to repair the item spells on ${actor.name}`, err);
    }
  }
  const total = compendiumSpells + monsterSpells + actorSpells;
  logger.info(`Item spell repair: ${compendiumSpells} compendium spells, ${monsterSpells} monster spells, ${actorSpells} actor spells`);
  if (total > 0) {
    ui.notifications.info(`DDB Importer repaired ${total} spells that an earlier character import had saved with an item's charges or at-will casting (${compendiumSpells} in the spells compendium, ${monsterSpells} on compendium monsters, ${actorSpells} on world actors), so the items casting them work again. Munching the spells again refreshes them fully.`, { permanent: true });
  }
}
