// Where the picker gets its sets and files from. Three sources, same shape:
//
//   listSets()            -> [{ id, familyName, name, fullName, avatarUrl, bundlePath, manifest,
//                               owned, downloaded }]
//   downloadSet(set, onProgress) -> resolves when every file of the set is stored
//
// - LocalSource (prototype): the files are already in a dev cache folder (the prototype's
//   ddb-cache/, fetched by its own tools); the catalog snapshot and owned list too.
// - ProxySource (ddb-importer): the Patreon-gated ddb-proxy endpoints (DOWNLOAD_TIER)
//   (`/proxy/dice/catalog`, `/proxy/dice/manifest`, `/proxy/dice/file`, see ddb-proxy-private
//   docs/dice.md), with the user's cobalt and Patreon key from ddb-importer's settings. Files are
//   uploaded into the user's Data folder, because media.dndbeyond.com only allows CORS from
//   dndbeyond.com.
//   After the files, the set's colliders are derived in the browser (derive/, generic rules,
//   no per-set data) and stored as colliders/<set id>.json.
//   The set is then added to the store's registry.json, which the module loads from at startup
//   (the host's roots, config.mjs), next to the dev cache's. A set counts as downloaded once
//   it is in the registry, so a download that fails part way can be retried.
//   Foundry only stores its uploadable file types: DDB's GLSL files (.frag, .vert) are stored as
//   <name>.txt and the set's manifest is rewritten to point at them.
//   Not handled: files a .gltf references outside itself (external buffers/images; the proxy's
//   file list does not include them).
//
// - StoreSource (the standalone dice-ddb-nice module): the sets already in the Data store, as
//   downloaded through ddb-importer (its registry.json). No downloads: adding and removing only
//   changes which of them Dice So Nice gets (Foundry cannot delete files).
//
// defaultSource(): ProxySource when ddb-importer is active with a proxy, else LocalSource on the
// host's first root.

import { HOST, STORE_ROOT, ENVIRONMENT_PATH, OVERRIDES_FILE, POLYHEDRON_ID, asset } from "../config.mjs";
import { deriveSet, hintsFor } from "../derive/from-model.mjs";
import { log } from "../log.mjs";

const bundleOf = (manifestUrl) => {
  const rel = String(manifestUrl).replace(/^\/?bundles\//, "");
  const i = rel.lastIndexOf("/");
  return { bundlePath: rel.slice(0, i), manifest: rel.slice(i + 1) };
};

export class LocalSource {
  label = "Local cache (prototype)";
  canDownload = false;

  /** root: the dev cache folder (catalog.json, owned-sets.json, registry.json). */
  constructor(root) {
    this.root = root;
  }

  async listSets() {
    const get = (f) => fetch(`${this.root}/${f}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [catalog, owned, registry] = await Promise.all([
      get("catalog.json"),
      get("owned-sets.json"),
      get("registry.json"),
    ]);
    const ownedIds = new Set((owned?.sets ?? []).map((s) => s.id));
    const ready = new Set((registry?.sets ?? []).map((s) => s.id));
    const out = [];
    for (const f of catalog?.data ?? []) {
      for (const s of Object.values(f.sets?.definitionData ?? {})) {
        out.push({
          id: s.id,
          familyName: f.name,
          name: s.name,
          fullName: s.fullName,
          avatarUrl: s.avatarUrl,
          ...bundleOf(s.manifestUrl),
          owned: ownedIds.has(s.id),
          downloaded: ready.has(s.id),
        });
      }
    }
    return out.sort((a, b) => a.id.localeCompare(b.id));
  }

  async downloadSet() {
    throw new Error("The local source has no download: run tools/fetch-ddb-dice.mjs --owned (prototype).");
  }
}

export class StoreSource {
  label = "Dice in this world's Data folder (downloaded with ddb-importer)";
  canDownload = false;

  /** root: the store folder holding registry.json (default ddb-dice). */
  constructor(root = STORE_ROOT) {
    this.root = root;
  }

  async listSets() {
    const registry = await fetch(`${this.root}/registry.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    return (registry?.sets ?? []).map((s) => ({
      id: s.id,
      familyName: s.familyName ?? "Downloaded dice",
      name: s.setName ?? s.name,
      fullName: s.name,
      avatarUrl: s.avatarUrl ?? "",
      bundlePath: s.path,
      manifest: s.manifest ?? "manifest.json",
      owned: true,
      downloaded: true,
    })).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  }

  async downloadSet() {
    throw new Error("Dice are downloaded with ddb-importer; this module only uses the ones already downloaded.");
  }
}

// Who can download through the proxy, shown in the picker; ddb-proxy's dice endpoints and
// ddb-importer's canDownloadDice gate on the same tier.
export const DOWNLOAD_TIER = "GOD tier during the trial";

export class ProxySource {
  label = `D&D Beyond (via ddb-proxy, ${DOWNLOAD_TIER})`;
  canDownload = true;

  /**
   * proxyUrl: the ddb-proxy base URL; credentials(): () => ({ cobalt, betaKey }) read from
   * ddb-importer's settings at call time (never stored by this module). storeRoot: Data folder
   * the files are uploaded to, e.g. "ddb-dice". assetRoot: the URL folder of the library copy that
   * built this source (for the collider rules in derive/), defaulting to this copy's host's. A host
   * whose copy is not the one running (ddb-importer when the prototype runs the dice) never
   * configures its own, so it passes its folder here.
   * @param {{ proxyUrl: string, credentials: () => { cobalt: string, betaKey: string },
   *   storeRoot?: string, assetRoot?: string | null }} options
   */
  constructor({ proxyUrl, credentials, storeRoot = STORE_ROOT, assetRoot = null }) {
    this.proxyUrl = proxyUrl.replace(/\/$/, "");
    this.credentials = credentials;
    this.storeRoot = storeRoot;
    this.asset = assetRoot ? (path) => `${String(assetRoot).replace(/\/$/, "")}/${path}` : asset;
  }

  async #post(path, body, { raw = false } = {}) {
    const res = await fetch(`${this.proxyUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...this.credentials(), ...body }),
    });
    if (raw) {
      if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
      return res;
    }
    // A reply that is not JSON (an HTML error page from a proxy or host in front of it) would
    // otherwise surface as a bare "Unexpected token '<'".
    const json = await res.json().catch(() => {
      throw new Error(`${path}: the proxy did not reply with JSON (HTTP ${res.status})`);
    });
    if (!json.success) throw new Error(json.message ?? `${path} failed`);
    return json.data;
  }

  // Catalog: data.sets with { id, familyName, name, fullName, manifestUrl, avatarUrl, accessType,
  // owned } (owned null when the proxy could not tell). bundlePath here is the set's full folder.
  async listSets() {
    const { sets } = await this.#post("/proxy/dice/catalog", { all: true });
    const registry = await readRegistry(this.storeRoot);
    const stored = new Set((registry?.sets ?? []).map((s) => s.id));
    return sets.map((s) => ({ ...s, ...bundleOf(s.manifestUrl), owned: !!s.owned, downloaded: stored.has(s.id) }));
  }

  // The store mirrors https://media.dndbeyond.com/dice/ (bundles/, sounds/, shaders/), so the
  // manifests' relative and root-relative references resolve unchanged (bar the renamed files
  // above). Every upload is checked: a file Foundry refused fails the download, and the registry,
  // written last, is what marks the set as complete.
  async downloadSet(set, onProgress = () => undefined) {
    const { manifestPath, files } = await this.#post("/proxy/dice/manifest", { setId: set.id });
    const all = [...files, manifestPath];
    const renamed = new Set(files.filter((f) => !uploadable(f)).map(baseName));
    let done = 0;
    let step = "downloading files";
    try {
      await this.#downloadFiles(all, manifestPath, renamed, () => onProgress(++done, all.length));
      step = "deriving colliders";
      const dice = await this.#storeColliders(set, manifestPath);
      step = "storing the tray environment";
      await this.#storeEnvironment();
      step = "storing the tray overrides";
      await this.#storeOverrides();
      step = "adding the set to the registry";
      await this.#addToRegistry(set, dice);
    } catch (err) {
      throw new Error(`${step}: ${err.message}`, { cause: err });
    }
  }

  // Each set file from the proxy into the store, the manifest last; a failure names its file.
  async #downloadFiles(all, manifestPath, renamed, onFile) {
    for (const path of all) {
      try {
        const res = await this.#post("/proxy/dice/file", { path }, { raw: true });
        let blob = await res.blob();
        if (path === manifestPath && renamed.size) {
          const manifest = renameReferences(JSON.parse(await blob.text()), renamed);
          blob = new Blob([JSON.stringify(manifest)], { type: "application/json" });
        }
        const stored = storedPath(path);
        await uploadFile(`${this.storeRoot}/${stored}`, blob, stored === path ? blob.type : "text/plain");
      } catch (err) {
        throw new Error(`${path}: ${err.message}`, { cause: err });
      }
      onFile();
    }
  }

  // registry.json is read, changed and written back whole, so two downloads finishing together
  // would each drop the other's set: writes from this client go one at a time. (Two GMs
  // downloading at the same moment can still race; Foundry has no file locking.)
  #addToRegistry(set, dice) {
    registryQueue ??= new foundry.utils.Semaphore(1);
    return registryQueue.add(() => this.#writeRegistry(set, dice));
  }

  // The module loads stored sets from <storeRoot>/registry.json (colliders all derived).
  async #writeRegistry(set, dice) {
    const current = await readRegistry(this.storeRoot);
    const sets = (current?.sets ?? []).filter((s) => s.id !== set.id);
    // The catalog details too, so the store-only picker (StoreSource) can show the set as here.
    sets.push({
      id: set.id, name: set.fullName ?? set.name, path: set.bundlePath, manifest: set.manifest, dice: Object.keys(dice),
      familyName: set.familyName, setName: set.name, avatarUrl: set.avatarUrl,
    });
    sets.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const registry = { about: "Dice sets downloaded with ddb-importer's dice picker (ddb-proxy).", sets };
    await uploadFile(`${this.storeRoot}/registry.json`, new Blob([JSON.stringify(registry)], { type: "application/json" }));
  }

  // DDB's tray per-set overrides (the same for everyone; extracted and cached by the proxy),
  // refreshed with every download so new tray builds come through.
  async #storeOverrides() {
    try {
      const data = await this.#post("/proxy/dice/overrides", {});
      await uploadFile(`${this.storeRoot}/${OVERRIDES_FILE}`, new Blob([JSON.stringify(data)], { type: "application/json" }));
    } catch (err) {
      log.warn("DDB tray overrides not downloaded (manifests are used as they are)", err);
    }
  }

  // DDB's tray environment (shared by every set), once.
  async #storeEnvironment() {
    const target = `${this.storeRoot}/${ENVIRONMENT_PATH}`;
    if ((await fetch(target, { method: "HEAD" }).catch(() => null))?.ok) return;
    try {
      const blob = await (await this.#post("/proxy/dice/file", { path: ENVIRONMENT_PATH }, { raw: true })).blob();
      await uploadFile(target, blob);
    } catch (err) {
      log.warn("DDB tray environment not downloaded (DSN's lighting is used)", err);
    }
  }

  // Colliders for the set's dice, derived from its models with the generic rules (derive/) and
  // stored as <storeRoot>/colliders/<set id>.json, the layout the library reads from every root.
  async #storeColliders(set, manifestPath) {
    const root = `${this.storeRoot}/${manifestPath.slice(0, manifestPath.lastIndexOf("/") + 1)}`;
    const manifest = await fetchJson(`${this.storeRoot}/${manifestPath}`);
    const get = (f) => fetchJson(this.asset(`derive/${f}`));
    const [template, hints] = await Promise.all([get("template.json"), get("hints.json")]);
    const loader = await gltfLoader();
    if (!loader) throw new Error("loading the dice models needs Dice So Nice or Polyhedron active");
    const { dice, failed } = await deriveSet(manifest, {
      template,
      hints: hintsFor(hints, set.bundlePath, set.manifest),
      modelUrl: (die) => {
        const rel = manifest.resources?.models?.[manifest[die]?.modelFile] ?? manifest.resources?.models?.[die];
        return rel ? new URL(rel, new URL(root, location.href)).href : null;
      },
      loadGltf: (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej)),
    });
    if (Object.keys(failed).length) log.warn(`${set.fullName}: no collider for`, failed);
    // The library skips a set with no colliders at startup, so registering it would report a
    // download that never rolls, with no retry offered.
    if (!Object.keys(dice).length) throw new Error("no collider could be derived for any of its dice");
    const colliders = { id: set.id, path: set.bundlePath, manifest: set.manifest, dice };
    await uploadFile(`${this.storeRoot}/colliders/${set.id}.json`, new Blob([JSON.stringify(colliders)], { type: "application/json" }));
    return dice;
  }
}

// ddb-importer's proxy and the user's keys, read when a request is made (never stored or logged
// here). ddb-importer passes its own reader (importerSource's credentials); this fallback, for a
// host that does not (the prototype), follows ddb-importer's rules: the cobalt is in local storage
// when "cobalt-cookie-local" is set, else in the world setting.
function ddbImporter() {
  const mod = game.modules.get("ddb-importer");
  return mod?.active ? mod.api?.lib?.DDBProxy ?? null : null;
}
function ddbImporterCredentials() {
  const get = (key) => {
    try {
      return game.settings.get("ddb-importer", key);
    } catch {
      return undefined;
    }
  };
  const cobalt = get("cobalt-cookie-local")
    ? (localStorage.getItem("ddb-cobalt-cookie") ?? "")
    : (get("cobalt-cookie") ?? "");
  return { cobalt, betaKey: get("beta-key") ?? "" };
}

/**
 * ddb-importer's proxy as a source, or null when ddb-importer is not active or has no proxy.
 * credentials: () => ({ cobalt, betaKey }), read at each request; defaults to reading
 * ddb-importer's settings directly. assetRoot: see ProxySource.
 * @param {{ credentials?: () => { cobalt: string, betaKey: string }, assetRoot?: string | null }} [options]
 */
export function importerSource({ credentials = ddbImporterCredentials, assetRoot = null } = {}) {
  const url = ddbImporter()?.getProxy?.();
  return url ? new ProxySource({ proxyUrl: url, credentials, assetRoot }) : null;
}

/** The picker's source when the host gives none: ddb-importer's proxy, else the first root. */
export function defaultSource() {
  return importerSource() ?? new LocalSource(HOST.roots[0]?.root);
}

// Folders this client has already made (or found), so a set's many files do not each re-create
// every folder above them.
const madeDirectories = new Set();

async function ensureDirectory(dir) {
  const FP = foundry.applications.apps.FilePicker.implementation;
  let path = "";
  for (const part of dir.split("/")) {
    path = path ? `${path}/${part}` : part;
    if (madeDirectories.has(path)) continue;
    try {
      await FP.createDirectory("data", path);
    } catch { /* exists */ }
    madeDirectories.add(path);
  }
}

// Serializes this client's registry.json writes (ProxySource#addToRegistry); made on first use,
// as foundry.utils is not there yet when the module loads in tests.
let registryQueue = null;

/** The store's registry.json, or null when there is none yet. */
function readRegistry(storeRoot) {
  return fetch(`${storeRoot}/registry.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
}

/**
 * A GLTFLoader for the dice models: Dice So Nice's when it is active, else Polyhedron's (its
 * game.dice3d stand-in has no DiceFactory.loaderGLTF), else null.
 */
async function gltfLoader() {
  if (game.modules.get("dice-so-nice")?.active) return game.dice3d?.DiceFactory?.loaderGLTF ?? null;
  const polyhedron = game.modules.get(POLYHEDRON_ID);
  if (!polyhedron?.active) return null;
  return (await polyhedron.API?.loaders?.())?.loader ?? null;
}

/** A JSON file by URL; a missing or non-JSON file fails with its URL rather than a parse error. */
async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json().catch((err) => {
    throw new Error(`${url} is not JSON (${err.message})`);
  });
}

const baseName = (path) => path.slice(path.lastIndexOf("/") + 1);

/** Whether Foundry accepts this file's extension for upload (CONST.UPLOADABLE_FILE_EXTENSIONS). */
export function uploadable(path) {
  const allowed = globalThis.CONST?.UPLOADABLE_FILE_EXTENSIONS;
  if (!allowed) return true;
  const name = baseName(path);
  const dot = name.lastIndexOf(".");
  return dot > 0 && Object.hasOwn(allowed, name.slice(dot + 1).toLowerCase());
}

/** Where a set file is stored: its own path, or <path>.txt for a type Foundry will not take. */
export const storedPath = (path) => (uploadable(path) ? path : `${path}.txt`);

/**
 * A manifest with every reference to a renamed file (by its file name, as manifests refer to them
 * relative or root-relative) pointed at the stored <name>.txt.
 */
export function renameReferences(value, renamed) {
  if (typeof value === "string") return renamed.has(baseName(value)) ? `${value}.txt` : value;
  if (Array.isArray(value)) return value.map((v) => renameReferences(v, renamed));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, renameReferences(v, renamed)]));
  }
  return value;
}

/**
 * Uploads one file to the Data folder at target (a path under it), creating its folders. Foundry's
 * upload resolves to false or nothing, rather than throwing, when the server refuses a file, so a
 * result without a path is turned into an error here.
 */
export async function uploadFile(target, blob, type = blob.type) {
  const dir = target.slice(0, target.lastIndexOf("/"));
  await ensureDirectory(dir);
  const file = new File([blob], baseName(target), { type });
  const result = await foundry.applications.apps.FilePicker.implementation.upload(
    "data",
    dir,
    file,
    {},
    { notify: false },
  );
  if (!result?.path) throw new Error(`Foundry did not store ${target}`);
}
