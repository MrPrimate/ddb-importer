// DDB dice sets to register: every set listed in a registry.json under the host's roots
// (config.mjs: the picker's downloads, or the prototype's dev cache), with
// its colliders in <root>/colliders/<id>.json. Files are served by Foundry from those folders,
// because media.dndbeyond.com blocks CORS elsewhere.

import { HOST, LIB_ID } from "./config.mjs";

export const DIE_TYPES = ["d4", "d6", "d8", "d10", "d12", "d20", "d100"];

// What DDB fires when a die is removed (hidden after the roll or cleared): dieRemoved, plus one of
// the other three by its result (effects.mjs removalTriggersFor).
export const REMOVAL_TRIGGERS = ["dieRemoved", "critDieRemoved", "failDieRemoved", "nonCritNonFailDieRemoved"];

// DSN system ids end up in settings, flags and HTML selects: keep them free of dots. The manifest
// file name only counts when it is not manifest*.json (basic/default.json and
// basic/default-contrast.json share a folder), so ids stay stable across manifest-v2 renames.
export const systemId = (path, manifest = "manifest.json") => {
  const stem = (/^manifest(-v\d+)?\.json$/).test(manifest) ? "" : `/${manifest.replace(/\.json$/, "")}`;
  return `${LIB_ID}-${`${path}${stem}`.replace(/[^a-z0-9]+/gi, "-")}`;
};

// One set entry in registry form: { id, path, manifest, name }. Its colliders are derived from its
// models (derive/), in <root>/colliders/<id>.json.
export function normaliseSet(set) {
  return { manifest: "manifest.json", ...set };
}

/** JSON at a URL, or null when it is missing or unreadable. */
const fetchJson = (url, options) => fetch(url, options).then((res) => (res.ok ? res.json() : null)).catch(() => null);

/**
 * Every set in the host's roots' registries (first root wins), each with its root and bundles
 * folder. fetchOptions go to fetch (no-store where the picker may have changed the registry).
 */
export async function listRegistrySets(fetchOptions = {}) {
  const roots = HOST.roots;
  const registries = await Promise.all(roots.map((r) => fetchJson(`${r.root}/registry.json`, fetchOptions)));
  const seen = new Set();
  return registries
    .flatMap((reg, i) => (reg?.sets ?? []).map((s) => ({ ...s, root: roots[i].root, bundles: roots[i].bundles })))
    .map(normaliseSet)
    .filter((s) => !seen.has(s.id) && seen.add(s.id));
}

/** A set's derived colliders (<root>/colliders/<id>.json), or null when it has none. */
export const fetchColliders = (set) => fetchJson(`${set.root}/colliders/${set.id}.json`);
