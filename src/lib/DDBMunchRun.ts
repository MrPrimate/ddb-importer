import logger from "./Logger";
import CompendiumHelper from "./CompendiumHelper";

// The few fields read from a written document. Hook documents arrive as `unknown` and are viewed
// through this: naming the fvtt-types document unions here is too complex for tsc to represent.
interface IMunchRunDocument {
  documentName: string;
  uuid?: string | null;
  pack?: string | null;
  parent?: IMunchRunDocument | null;
}

interface IDDBMunchRunState {
  runId: string;
  type: TDDBMunchRunType;
  primaryCompendium: string | null;
  includeWorld: boolean;
  depth: number;
  // open DDBMunchRun.optional scopes: a nested run failing inside one does not fail this run
  optionalDepth: number;
  success: boolean;
  // keyed by pack collection id, or null for world documents
  writes: Map<string | null, { created: Set<string>; updated: Set<string> }>;
  // root documents deleted during the run: a later create of the same uuid is a replacement
  deleted: Set<string>;
  unregister: () => void;
}

// The compendium each run type writes to first, so a run that wrote nothing still names a pack.
// Run types that only touch world documents, or files, have no primary compendium.
const PRIMARY_COMPENDIUM_TYPES: Partial<Record<TDDBMunchRunType, TCompendiumTypes>> = {
  spells: "spells",
  items: "items",
  monsters: "monsters",
  vehicles: "vehicles",
  feats: "feats",
  backgrounds: "backgrounds",
  classes: "classes",
  species: "species",
};

// Root documents automation modules act on. Embedded writes (an item on an actor, an effect on an
// item) are attributed to the root they belong to.
const ROOT_DOCUMENT_NAMES = new Set(["Actor", "Item"]);

/**
 * Tracks the compendium (and world) documents a munch run writes, and announces them once the run
 * has finished with one `ddb-importer.munchComplete` call per compendium written.
 *
 * Writes are collected from Foundry's own document hooks while a run is active rather than from
 * each write path: the parsers write through many routes (item handlers, monster actors, embedded
 * spells, adventure imports), and the hooks see all of them, including future ones.
 *
 * Runs nest: a run started while another is active joins it, and only the outermost run emits.
 * Concurrent runs (two API munches started together) therefore merge into one report under the
 * first run's type.
 */
export default class DDBMunchRun {

  static #active: IDDBMunchRunState | null = null;

  static get active(): boolean {
    return DDBMunchRun.#active !== null;
  }

  /**
   * Run a munch, reporting every document it writes when it finishes.
   * @param type the munch type reported to listeners
   * @param fn the munch itself
   * @param options.includeWorld report world documents (with a null compendium) as well as compendium ones
   * @param options.isSuccess for munches that report failure through their result rather than by throwing
   * @returns whatever fn returns; errors are rethrown after the failed run is reported
   */
  static async wrap<T>(type: TDDBMunchRunType, fn: () => Promise<T>, {
    includeWorld = true,
    isSuccess,
  }: { includeWorld?: boolean; isSuccess?: (result: T) => boolean } = {}): Promise<T> {
    DDBMunchRun.begin(type, { includeWorld });
    let success = false;
    try {
      const result = await fn();
      success = isSuccess ? isSuccess(result) : true;
      return result;
    } finally {
      DDBMunchRun.end(success);
    }
  }

  static begin(type: TDDBMunchRunType, { includeWorld = true } = {}): void {
    if (DDBMunchRun.#active) {
      DDBMunchRun.#active.depth++;
      return;
    }
    const state: IDDBMunchRunState = {
      runId: foundry.utils.randomID(),
      type,
      primaryCompendium: DDBMunchRun.#primaryCompendium(type),
      includeWorld,
      depth: 1,
      optionalDepth: 0,
      success: true,
      writes: new Map(),
      deleted: new Set(),
      unregister: () => undefined,
    };
    const record = (doc: unknown, action: "create" | "update" | "delete", userId: string) =>
      DDBMunchRun.#record(state, doc as IMunchRunDocument, action, userId);
    // Actor and Item writes, plus ActiveEffect writes so effect-only changes reach their root document
    const createActor = Hooks.on<"createActor">("createActor", (doc, _options, userId) => record(doc, "create", userId));
    const updateActor = Hooks.on<"updateActor">("updateActor", (doc, _change, _options, userId) => record(doc, "update", userId));
    const deleteActor = Hooks.on<"deleteActor">("deleteActor", (doc, _options, userId) => record(doc, "delete", userId));
    const createItem = Hooks.on<"createItem">("createItem", (doc, _options, userId) => record(doc, "create", userId));
    const updateItem = Hooks.on<"updateItem">("updateItem", (doc, _change, _options, userId) => record(doc, "update", userId));
    const deleteItem = Hooks.on<"deleteItem">("deleteItem", (doc, _options, userId) => record(doc, "delete", userId));
    const createEffect = Hooks.on<"createActiveEffect">("createActiveEffect", (doc, _options, userId) => record(doc, "create", userId));
    const updateEffect = Hooks.on<"updateActiveEffect">("updateActiveEffect", (doc, _change, _options, userId) => record(doc, "update", userId));
    const deleteEffect = Hooks.on<"deleteActiveEffect">("deleteActiveEffect", (doc, _options, userId) => record(doc, "delete", userId));
    state.unregister = () => {
      Hooks.off<"createActor">("createActor", createActor);
      Hooks.off<"updateActor">("updateActor", updateActor);
      Hooks.off<"deleteActor">("deleteActor", deleteActor);
      Hooks.off<"createItem">("createItem", createItem);
      Hooks.off<"updateItem">("updateItem", updateItem);
      Hooks.off<"deleteItem">("deleteItem", deleteItem);
      Hooks.off<"createActiveEffect">("createActiveEffect", createEffect);
      Hooks.off<"updateActiveEffect">("updateActiveEffect", updateEffect);
      Hooks.off<"deleteActiveEffect">("deleteActiveEffect", deleteEffect);
    };
    DDBMunchRun.#active = state;
  }

  /**
   * Run a best-effort sub-import whose failure the caller catches and carries on from, such as the
   * transform profile monsters of a spell or the missing documents of an adventure. A nested run
   * that fails inside it does not mark the enclosing run failed, but its writes are still reported.
   * With no run active it simply runs fn, so a sub-import run on its own still reports its failure.
   * A concurrent run merged into the enclosing one while the scope is open is not counted as failed
   * either.
   * @param fn the sub-import
   * @returns whatever fn returns; errors are rethrown for the caller to handle
   */
  static async optional<T>(fn: () => Promise<T>): Promise<T> {
    const state = DDBMunchRun.#active;
    if (!state) return fn();
    state.optionalDepth++;
    try {
      return await fn();
    } finally {
      state.optionalDepth--;
    }
  }

  static end(success = true): void {
    const state = DDBMunchRun.#active;
    if (!state) return;
    // the outermost frame's own failure always counts, even with an optional scope left open
    if (!success && (state.optionalDepth === 0 || state.depth === 1)) state.success = false;
    state.depth--;
    if (state.depth > 0) return;

    state.unregister();
    DDBMunchRun.#active = null;

    for (const payload of DDBMunchRun.payloads(state)) {
      logger.debug(`Munch run ${state.runId} (${state.type}) complete for ${payload.compendium ?? "world"}`, payload);
      Hooks.callAll<"ddb-importer.munchComplete">("ddb-importer.munchComplete", payload);
    }
  }

  /**
   * Build one payload per compendium written. A run that wrote nothing still reports once, against
   * its primary compendium, so listeners always see the end of a run.
   */
  static payloads(state: Pick<IDDBMunchRunState, "runId" | "type" | "primaryCompendium" | "success" | "writes">): IDDBMunchCompletePayload[] {
    const entries = Array.from(state.writes.entries())
      .filter(([, w]) => w.created.size > 0 || w.updated.size > 0);
    if (entries.length === 0) {
      return [{
        type: state.type,
        compendium: state.primaryCompendium,
        created: [],
        updated: [],
        success: state.success,
        runId: state.runId,
      }];
    }
    return entries.map(([compendium, w]) => ({
      type: state.type,
      compendium,
      created: Array.from(w.created),
      updated: Array.from(w.updated),
      success: state.success,
      runId: state.runId,
    }));
  }

  static #primaryCompendium(type: TDDBMunchRunType): string | null {
    const compendiumType = PRIMARY_COMPENDIUM_TYPES[type];
    if (!compendiumType) return null;
    try {
      return CompendiumHelper.getCompendiumType(compendiumType, false)?.collection ?? null;
    } catch (error) {
      logger.debug(`No compendium resolved for munch run type ${type}`, { error });
      return null;
    }
  }

  // Walk up to the top level document: an embedded write counts as an update of its root.
  static #root(doc: IMunchRunDocument): IMunchRunDocument {
    let root = doc;
    while (root.parent) root = root.parent;
    return root;
  }

  static #record(state: IDDBMunchRunState, doc: IMunchRunDocument, action: "create" | "update" | "delete", userId: string): void {
    // other clients' writes arrive through the same hooks
    if (userId !== game.user?.id) return;
    const root = DDBMunchRun.#root(doc);
    if (!ROOT_DOCUMENT_NAMES.has(root.documentName)) return;
    const pack = root.pack ?? null;
    if (pack === null && !state.includeWorld) return;
    const uuid = root.uuid;
    if (!uuid) return;

    let writes = state.writes.get(pack);
    if (!writes) {
      writes = { created: new Set(), updated: new Set() };
      state.writes.set(pack, writes);
    }

    const isRootWrite = root === doc;
    if (action === "delete" && isRootWrite) {
      writes.created.delete(uuid);
      writes.updated.delete(uuid);
      state.deleted.add(uuid);
      return;
    }
    if (action === "create" && isRootWrite) {
      // deleted and recreated with the same id (update by delete-and-recreate, or a wipe): a replacement
      if (state.deleted.delete(uuid)) {
        writes.updated.add(uuid);
      } else {
        writes.created.add(uuid);
      }
      return;
    }
    // an update of the root, or any embedded write, leaves a document created this run as created
    if (!writes.created.has(uuid)) writes.updated.add(uuid);
  }

}
