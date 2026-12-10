import { logger, CompendiumHelper } from "../lib/_module";
import { SpeciesLineage } from "../parser/lib/_module";

/**
 * Retires the compendium documents the lineage model replaces. The importer used to build each 2024
 * Elf, Gnome and Tiefling lineage as a species of its own ("Elf (Drow)") and flagged those species
 * and their trait documents `isLineage`; it now builds one species with the lineage as a choice
 * (SpeciesLineage), and those documents are never matched again. The options of a lineage choice
 * trait an earlier munch built under DDB's names ("Draconic Ancestry: Black Dragon") are replaced the
 * same way by the lineage documents of the same options (SpeciesLineage.supersededOptionDocuments).
 *
 * After a species munch, the retired documents of each munched species group are tidied away: a
 * document an actor in the world was built from, or that a kept document's advancement still grants
 * or offers, moves to a "Deprecated" folder so those actors keep their links; every other one is
 * deleted.
 */
export default class SpeciesLineageMigration {

  static FOLDER_NAME = "Deprecated";

  /** Whether a document belongs to the retired per-lineage species model. */
  static isRetired(doc: { flags?: Record<string, any> } | null | undefined): boolean {
    return SpeciesLineage.isRetiredDocument(doc);
  }

  /**
   * Every uuid an advancement record names: the items it grants or offers, and the items an applied
   * advancement recorded as added (ItemGrant keys them by item id, ItemChoice by level first).
   */
  static advancementReferences(record: Record<string, any> | any[] | null | undefined): string[] {
    const references: string[] = [];
    const collect = (value: unknown) => {
      if (typeof value === "string") {
        references.push(value);
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(collect);
      }
    };
    for (const advancement of Object.values(record ?? {})) {
      const configuration = advancement?.configuration ?? {};
      for (const entry of [...(configuration.items ?? []), ...(configuration.pool ?? [])]) {
        if (typeof entry?.uuid === "string") references.push(entry.uuid);
        else if (typeof entry === "string") references.push(entry);
      }
      collect(advancement?.value?.added);
    }
    return references;
  }

  /** The compendium uuids an owned item came from: its source and what its advancements record. */
  static itemReferences(item: Record<string, any>): string[] {
    return [
      item?._stats?.compendiumSource,
      item?.flags?.core?.sourceId,
      item?.flags?.dnd5e?.sourceId,
      ...SpeciesLineageMigration.advancementReferences(item?.system?.advancement),
    ].filter((uuid): uuid is string => typeof uuid === "string" && uuid !== "");
  }

  /**
   * Which retired documents are kept and which deleted. The retired documents are `targets` when
   * given, else every `isLineage` one. A retired document is kept when the world uses it, or when a
   * document that stays (a kept retired one, or any other document of the pack) grants or offers it
   * through an advancement, repeated until nothing more is kept.
   */
  static plan(documents: ILineageMigrationDocument[], worldReferences: Set<string>, targets?: Set<string>): ILineageMigrationPlan {
    const retired = new Set(documents
      .filter((doc) => (targets ? targets.has(doc.uuid) : SpeciesLineageMigration.isRetired(doc)))
      .map((doc) => doc.uuid));
    const keep = new Set([...retired].filter((uuid) => worldReferences.has(uuid)));
    let changed = true;
    while (changed) {
      changed = false;
      for (const doc of documents) {
        if (retired.has(doc.uuid) && !keep.has(doc.uuid)) continue;
        for (const uuid of SpeciesLineageMigration.advancementReferences(doc.system?.advancement)) {
          if (!retired.has(uuid) || keep.has(uuid)) continue;
          keep.add(uuid);
          changed = true;
        }
      }
    }
    return {
      keep: [...keep],
      remove: [...retired].filter((uuid) => !keep.has(uuid)),
    };
  }

  /**
   * The world's items as plain data: the Items directory (a species dragged out of the compendium
   * keeps granting its traits from there) and the items of every actor, unlinked tokens included.
   */
  static *#worldItems(): Generator<Record<string, any>> {
    for (const item of game.items ?? []) yield item.toObject();
    for (const actor of game.actors ?? []) {
      for (const item of actor.items ?? []) yield item.toObject();
    }
    for (const scene of game.scenes ?? []) {
      for (const token of scene.tokens ?? []) {
        if (token.actorLink) continue;
        for (const item of token.delta?.items ?? []) yield item.toObject();
      }
    }
  }

  /**
   * What the world uses: the compendium uuids its items were built from or grant, and the names of
   * its actors' per-lineage species. The importer never linked a species item to its compendium copy, so
   * an actor's "Elf (Drow)" is matched to the retired species document by name.
   */
  static worldReferences(): { uuids: Set<string>; speciesNames: Set<string> } {
    const uuids = new Set<string>();
    const speciesNames = new Set<string>();
    for (const item of SpeciesLineageMigration.#worldItems()) {
      SpeciesLineageMigration.itemReferences(item).forEach((uuid) => uuids.add(uuid));
      if (item.type === "race" && SpeciesLineageMigration.isRetired(item)) {
        speciesNames.add(item.flags?.ddbimporter?.fullRaceName ?? item.name);
      }
    }
    return { uuids, speciesNames };
  }

  /**
   * Retire the replaced documents of the given species groups (`groupName` flags, "Elf") in the
   * species compendium. Returns what was moved and deleted.
   */
  static async run({ groupNames }: { groupNames: string[] }): Promise<{ moved: number; deleted: number }> {
    const result = { moved: 0, deleted: 0 };
    const groups = new Set(groupNames.filter((name) => Boolean(name)));
    if (groups.size === 0) return result;
    const pack = CompendiumHelper.getCompendiumType("species", false);
    if (!pack) return result;

    // the whole flag group, as DDBRace indexes this pack: a narrower request strips the other flags
    // from the shared index entries
    const index = await pack.getIndex({ fields: ["name", "flags.ddbimporter"] });
    const entries = [...index] as unknown as { uuid: string; name: string; type: string; flags?: Record<string, any> }[];
    const superseded = new Set(SpeciesLineage.supersededOptionDocuments(entries));
    const targets = entries.filter((entry) => (SpeciesLineageMigration.isRetired(entry) || superseded.has(entry))
      && groups.has(entry.flags?.ddbimporter?.groupName));
    if (targets.length === 0) return result;

    // what the rest of the pack grants decides which retired documents stay
    const documents: ILineageMigrationDocument[] = (await pack.getDocuments()).map((doc) => {
      const data = doc.toObject() as { flags?: Record<string, any>; system?: ILineageMigrationDocument["system"] };
      return {
        uuid: doc.uuid,
        flags: data.flags,
        system: { advancement: data.system?.advancement },
        folder: doc.folder?.id ?? null,
      };
    });
    const targetUuids = new Set(targets.map((entry) => entry.uuid));
    const { uuids, speciesNames } = SpeciesLineageMigration.worldReferences();
    for (const entry of targets) {
      if (entry.type === "race" && speciesNames.has(entry.flags?.ddbimporter?.fullRaceName ?? entry.name)) uuids.add(entry.uuid);
    }
    const plan = SpeciesLineageMigration.plan(documents, uuids, targetUuids);
    const idOf = (uuid: string) => uuid.split(".").pop() as string;

    // a munch that ran first usually left the pack unlocked, but the retirement must not rely on it
    const wasLocked = pack.locked;
    if (wasLocked) await pack.configure({ locked: false });
    try {
      if (plan.keep.length > 0) {
        const folder = await CompendiumHelper.createFolder({
          pack,
          name: SpeciesLineageMigration.FOLDER_NAME,
          entityType: "Item",
          flagTag: "deprecated",
        });
        // a later munch plans the same kept documents again: only move what is not there yet
        const inFolder = new Set(documents.filter((doc) => doc.folder === folder._id).map((doc) => doc.uuid));
        const updates = plan.keep
          .filter((uuid) => !inFolder.has(uuid))
          .map((uuid) => ({ _id: idOf(uuid), folder: folder._id }));
        if (updates.length > 0) await Item.updateDocuments(updates, { pack: pack.metadata.id });
        result.moved = updates.length;
      }
      if (plan.remove.length > 0) {
        await Item.deleteDocuments(plan.remove.map(idOf), { pack: pack.metadata.id });
        result.deleted = plan.remove.length;
      }
    } finally {
      if (wasLocked) await pack.configure({ locked: true });
    }
    logger.info(`Retired replaced species documents for ${[...groups].join(", ")}: ${result.moved} moved to ${SpeciesLineageMigration.FOLDER_NAME}, ${result.deleted} deleted`, { plan });
    return result;
  }

}
