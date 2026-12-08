import { COMPENDIUM_LOOKUP } from "./CompendiumHelper";
import { COMPENDIUMS } from "../config/settings/compendiums/compendiums";

export {};

global {

  interface IIconCatalogEntry {
    id: string;
    path: string;
    name: string;
    hash: string;
    tags: string[];
    inferred: string[];
    manual: string[];
    status?: boolean;
    damage?: boolean;
    dnd5eStatus?: boolean;
  }

  type TCompendiumTypes = typeof COMPENDIUM_LOOKUP[number]["type"];

  type TDDBCompendiumSetting = typeof COMPENDIUMS[number];

  type TDDBMacroType = "spell" | "gm" | "item" | "feat" | "generic" | "monsterFeature";

  interface IConfiguredCompendium {
    setting: string;
    title: string;
    type: string;
    auto: boolean;
    settingValue: string;
    pack: CompendiumCollection.Any | undefined;
    comp: TDDBCompendiumSetting;
  }

  interface ISkippedCompendium extends IConfiguredCompendium {
    reason: string;
  }

  interface IWorldCompendium extends Omit<IConfiguredCompendium, "pack"> {
    pack: CompendiumCollection.Any;
    isDefault: boolean;
  }

  interface IDeleteRecreateInfo {
    worldCompendiums: IWorldCompendium[];
    skippedCompendiums: ISkippedCompendium[];
    nonDefaultCompendiums: IWorldCompendium[];
  }

  interface ICompendiumDuplicateGroup {
    packId: string;
    settings: string[];
  }

  interface ICompendiumMappingEntry {
    setting: string;
    title: string;
    value: string;
    /** id of the setting's own default DDB compendium, null when it does not exist */
    defaultPackId: string | null;
  }

  interface ICompendiumMappingChange {
    setting: string;
    title: string;
    from: string;
    to: string;
  }

  type TCompendiumMappingUnresolvedReason = "no-default" | "default-in-use" | "non-ddb-pack";

  interface ICompendiumMappingUnresolved {
    setting: string;
    title: string;
    packId: string;
    reason: TCompendiumMappingUnresolvedReason;
    sharedWith: string[];
  }

  interface ICompendiumMappingPlan {
    changes: ICompendiumMappingChange[];
    unresolved: ICompendiumMappingUnresolved[];
  }

  interface IDDBImporterDebugLogEntry {
    level: string;
    message: string;
    payload?: any[];
  }
  interface IDDBImporterDebugConfig {
    record: boolean;
    log: IDDBImporterDebugLogEntry[];
    download: () => void;
  }

  /** Structural stand-in for a compendium index entry in looseItemNameMatch's candidate list;
   * CompendiumCollection.IndexEntry<"Item"> drags the whole Item schema into the signature.
   *
   * This should only be used within filters for the index, never as a returned index document
   * */
  interface INameMatchIndexEntry {
    name?: string;
    type?: string;
    flags?: object | null;
  }

  interface ICompendiumIconMapEntry {
    type: string;
    folder: string | null;
    _id: string;
    uuid: string;
    name: string;
    img: string;
    prototypeToken?: {
      texture: {
        src: string;
        scaleY: number;
        scaleX: number;
      };
    };
  }

  interface IIconizerMapEntry {
    name: string;
    path: string;
    monster?: string;
  }

  interface ICompendiumLookup {
    _id: string;
    name: string;
    uuid: string;
    img: string;
    /** The name the caller asked for, when the entry was found under another ("Tasha's Hideous Laughter" for "Hideous Laughter"). */
    requestedName?: string;
    [key: string]: any;
  }

  interface ISpellUuidLookup {
    name: string;
    uuid: string;
    /** Spell level when the source knows it, 0 for a cantrip. */
    level?: number;
  }

  type TGridSource =
    | "detected"
    | "template"
    | "tokenScale-snapped"
    | "tokenScale"
    | "default";

  interface IResolvedGrid {
    size: number;
    offsetX: number;
    offsetY: number;
    sceneScale: number;
    source: TGridSource;
  }

  interface IGridResolverInput {
    detection: IGridDetectionResult | null;
    tokenScale?: number | null;
    width: number;
    multiplier: number;
    // When set, the resolver clamps the Foundry grid.size to at least this
    // many pixels by scaling sceneScale up. Used to keep scenes playable when
    // the detected painted period is so small the default cell would be too
    // tiny to interact with (e.g. low-resolution DDB exports).
    minGridSize?: number;
  }

  interface ICandidateEntry {
    paintedSize: number;
    gridSize: number;
    sceneScale: number;
    sceneWidth: number;
    offsetX: number;
    offsetY: number;
    rawPaintedOffsetX: number;
    rawPaintedOffsetY: number;
  }

  interface ICandidateSummary {
    autocorrelation: ICandidateEntry | null;
    template: ICandidateEntry | null;
    priorPeriod: ICandidateEntry | null;
    tokenScale: ICandidateEntry | null;
    tokenScaleDoubled: ICandidateEntry | null;
    tokenScaleHalved: ICandidateEntry | null;
    multiplier: number;
  }

  interface IGridDetectorOptions {
    expectedScale?: number;            // tokenScale hint from DDB (cell width / image width)
    targetMaxSide?: number;            // downsample target (default 1024)
    confidenceThreshold?: number;      // default 0.25
    searchPaddingFraction?: number;    // ±fraction around expected size (default 0.5)
    squareToleranceFraction?: number;  // X vs Y agreement (default 0.05)
    edgeTrimFraction?: number;         // strip this fraction off each edge before detection (default 0.05)
  }

  interface IGridDetectionResult {
    detected: boolean;
    size: number;
    offsetX: number;
    offsetY: number;
    confidence: number;
    priorOffsetX?: number | null;
    priorOffsetY?: number | null;
    priorSize?: number | null;
    templateSize?: number | null;
    templateOffsetX?: number | null;
    templateOffsetY?: number | null;
    templateScore?: number | null;
    diagnostics?: {
      sizeX: number;
      sizeY: number;
      confidenceX: number;
      confidenceY: number;
      width: number;
      height: number;
      scaleFactor: number;
      expectedSize: number | null;
      lagMin: number;
      lagMax: number;
    };
  }

  type TIndexEntry = CompendiumCollection.IndexEntry<CompendiumCollection.DocumentName>;

  interface IDDBListCampaign {
    id: number;
    name: string;
    dmUsername: string;
    // null in the locally synthesised fallback entry when campaign fetch fails
    dateCreated: string | null;
    playerCount: number | null;
    dmId: number | null;
    selected?: boolean;
  };

  interface IDDBItemImporterBuildHandlerOptions {
    ids?: string[] | null;
    matchFlags?: string[];
    matchFields?: string[];
    indexFilter?: CompendiumCollection.GetIndexOptions | null;
    deleteBeforeUpdate?: boolean | null;
    // false keeps the DEV deleteAllBeforeUpdate option from emptying the pack (an add-only write)
    allowDeleteAll?: boolean;
    filterDuplicates?: boolean;
    useCompendiumFolders?: boolean | null;
    updateIcons?: boolean;
    recursive?: boolean | null;
    notifier?: null | ((note: any, { nameField, monsterNote, isError, message }?: NotifierV1Props) => void);
  }

  interface IDDBDialogHelperButtonDialogConfig {
    title?: string;
    content?: string;
    buttons?: { label: string; value: unknown }[];
    options?: Record<string, any>;
  }

  interface IAdvancedDialogInput {
    label: string;
    type: string;
    options?: Record<string, any>[];
  }

  interface IAdvancedDialogButton {
    label: string;
    value: string;
    callback?: (results: Record<string, any>, html: unknown) => unknown;
    default?: boolean;
  }

  // A tool proficiency D&D Beyond knows about but the dnd5e system has no key for.
  interface ICustomToolDefinition {
    key: string;
    name: string;
    ability: T5eAbility;
    toolType: TToolType;
    // the character's own blurb, from a free text proficiency's notes.
    description?: string;
  }

  // The slice of a compendium index entry the tool sync cares about.
  interface IToolIndexEntry {
    _id: string;
    uuid: string;
    name?: string;
    type?: string;
    system?: { type?: { baseItem?: string }; description?: { value?: string } };
    flags?: { ddbimporter?: { toolFallback?: boolean } };
  }

  interface IToolSyncPlan {
    // tools to point at an existing compendium item
    links: { key: string; uuid: string }[];
    // tools with no item at all, which need a stub creating
    missing: ICustomToolDefinition[];
    // ids of stub items that are no longer needed
    redundant: string[];
    needsDescription: { _id: string; key: string }[];
    // munched items matched by name because their system.type.baseItem is empty. Without
    // it dnd5e cannot tie the item to the actor's proficiency, so it is repaired/corrected.
    needsBaseItem: { _id: string; key: string }[];
  }

  // ---------------------------------------------------------------------------
  // Proxy response cache (src/lib/DDBProxyCache.ts)
  // ---------------------------------------------------------------------------

  type TProxyCacheDomain =
    | "spells"
    | "items"
    | "monsters"
    | "monster-id"
    | "vehicles"
    | "mule-list"
    | "subclasses"
    | "mule-stream"
    | "books";

  /** Version headers of a book zip response, compared before a cached zip is reused. */
  interface IBookZipVersion {
    etag: string | null;
    lastModified: string | null;
  }

  /** A downloaded book zip (encrypted `.db3`, `files.txt` and css; no images) in the proxy cache. */
  interface IBookZipCacheRecord {
    blob: Blob;
    bookCode: string;
    /** absent on records stored before ETags were kept */
    etag?: string | null;
    lastModified: string | null;
  }

  /** Source selection before a mule run narrows its books to a particular class. */
  interface IProxyCacheSourceSelection {
    categories: number[];
    /** Effective book filter; empty means every book in the selected categories. */
    books: number[];
    /** This category's books before class-specific filtering; absent for homebrew runs. */
    runSources?: number[];
  }

  interface IProxyCacheRequest {
    domain: TProxyCacheDomain;
    /** The exact body / start params being sent. Secrets are stripped before keying. */
    params: Record<string, unknown>;
    ttlMs?: number;
    /** Display name stored with the entry when the params alone cannot describe it (ids only). */
    label?: string;
    /** UI metadata only: does not affect the request key or go to the proxy. */
    sourceSelection?: IProxyCacheSourceSelection;
  }

  /** Metadata record; the payload lives in a separate store and is never part of a listing. */
  interface IProxyCacheEntry {
    key: string;
    namespace: string;
    domain: TProxyCacheDomain;
    createdAt: number;
    expiresAt: number;
    params: Record<string, unknown>;
    label?: string;
    sourceSelection?: IProxyCacheSourceSelection;
  }

  interface IProxyCacheSetManyEntry<T = unknown> {
    params: Record<string, unknown>;
    data: T;
    ttlMs?: number;
  }

  /** A live cache hit with the moment it stops being one, for callers that front the cache in memory. */
  interface IProxyCacheHit<T = unknown> {
    data: T;
    expiresAt: number;
  }

  /** How a cache entry relates to the current muncher settings. */
  interface IProxyCacheSettingsMatch {
    /** False when nothing a setting controls decides whether this entry is hit. */
    supported: boolean;
    matches: boolean;
    /** Can `adopt` make the settings produce this entry? False when a difference lies outside the muncher's settings. */
    adoptable: boolean;
    /** Human descriptions of each settings-derived parameter that differs. */
    differences: string[];
  }

  interface IProxyCacheStats {
    available: boolean;
    enabled: boolean;
    entries: number;
    byDomain: Record<string, number>;
    originUsageBytes?: number;
    originQuotaBytes?: number;
  }

  /**
   * How many entries survived each filter stage. `raw` is the proxy payload; every later key is the
   * count after that stage ran, so the last populated stage is the final result. Stages that did not
   * run repeat the previous count, which keeps the summary readable in a log line.
   */
  interface ISourceFilterCounts {
    raw: number;
    category: number;
    book: number;
    homebrew: number;
    ids?: number;
    // after the rules version stage, present only when that stage ran
    rules?: number;
    search: number;
  }

  type TDDBImageSnipShape = "rectangle" | "square" | "circle";

  /**
   * Instructions for cutting a piece out of a remote image, served by the proxy's enriched image
   * data. Positions are in the unrotated source image's pixels; `width`/`height` are the size of the
   * cut, which is axis-aligned in the view rotated clockwise by `rotation` degrees. `square` and
   * `circle` cuts always have equal sides.
   */
  interface IDDBImageSnip {
    url: string;
    // the natural image size the snip was authored against, so a differently sized copy still cuts true
    sourceWidth: number;
    sourceHeight: number;
    rotation: number;
    centerX: number;
    centerY: number;
    width: number;
    height: number;
    shape: TDDBImageSnipShape;
    // scale the cut down so its longest side is at most this many pixels
    maxSize?: number;
  }

  interface IDDBImageSnipEntry {
    actor?: IDDBImageSnip;
    token?: IDDBImageSnip;
  }

  /** One region link found by SceneRegionLinks.repairSceneRegionLinks. */
  interface ISceneRegionLinkRow {
    scene: string;
    region: string;
    behavior: string;
    uuid: string;
    /**
     * ok: already on this scene; remapped: moved (or movable) onto a copy; cross-scene: a live link to
     * another scene with no copy here; dangling: resolves nowhere; ambiguous: several candidate copies.
     */
    status: "ok" | "remapped" | "cross-scene" | "dangling" | "ambiguous";
    to?: string;
  }

  /** The kind of munch a `ddb-importer.munchComplete` call reports on. */
  type TDDBMunchRunType = "spells"
    | "items"
    | "monsters"
    | "vehicles"
    | "feats"
    | "backgrounds"
    | "classes"
    | "species"
    | "frames"
    | "adventures"
    | "encounters"
    | "worldMonsters"
    | "character";

  /**
   * Payload of `ddb-importer.munchComplete`, called once per compendium a munch run wrote (or once
   * against the run's primary compendium when it wrote nothing).
   */
  interface IDDBMunchCompletePayload {
    type: TDDBMunchRunType;
    /** pack collection id, e.g. "world.ddb-dnd5e-spells"; null for world documents */
    compendium: string | null;
    /** uuids of top level Actors and Items created by the run */
    created: string[];
    /** uuids of top level Actors and Items updated by the run, including delete-and-recreate replacements */
    updated: string[];
    /** false when the run threw part way through */
    success: boolean;
    /** shared by every call for the same run */
    runId: string;
  }
}
