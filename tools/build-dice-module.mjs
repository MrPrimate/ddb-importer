/**
 * Builds the standalone dice-ddb-nice Foundry module from the vendored dice library
 * (vendor/dice-ddb-nice), for game systems other than dnd5e and worlds without ddb-importer. It
 * runs the same code ddb-importer does, on the dice already downloaded into the Data folder; it
 * downloads nothing and does nothing when ddb-importer is active.
 *
 *   node tools/build-dice-module.mjs [--out DIR] [--version X.Y.Z] [--zip]
 *
 * Output: DIR (default dist-dice/dice-ddb-nice) holding module.json, the library files and,
 * with --zip, DIR.zip next to it. The version defaults to package.json's.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LIBRARY = path.join(root, "vendor/dice-ddb-nice");
export const DEFAULT_OUT = path.join(root, "dist-dice/dice-ddb-nice");
export const MODULE_ID = "dice-ddb-nice";

// Files of the library the module ships: code, templates, styles, the collider rules.
const SHIPPED = new Set([".mjs", ".json", ".hbs", ".css", ".md"]);

// The guide for working on the library, not for the module's users.
const DEV_GUIDES = new Set(["CONTRIBUTING.md"]);

// Dotfiles (.DS_Store and the like) are never part of the library.
function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith(".")).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(p) : [p];
  });
}

// Written into every build output and checked before one is cleared. module.json alone is not
// proof: the dice-ddb-nice prototype checkout has a module.json with the same id. Not shipped in
// the zip.
export const BUILD_MARKER = ".dice-ddb-nice-build";

const toPosix = (rel) => rel.split(path.sep).join("/");

const within = (parent, child) => child === parent || child.startsWith(`${parent}${path.sep}`);

/**
 * Empties the output folder before a build. It is deleted recursively, so only a folder that is
 * missing, empty, or a previous build from this tool (it holds BUILD_MARKER) is touched; never
 * the checkout or a folder holding it.
 */
function clearOutput(out) {
  const target = path.resolve(out);
  if (within(target, root)) throw new Error(`${out}: holds this checkout, refusing to delete it`);
  if (within(target, LIBRARY) || within(LIBRARY, target)) {
    throw new Error(`${out}: overlaps the dice library, refusing to delete it`);
  }
  if (!fs.existsSync(target)) return;
  if (fs.readdirSync(target).length && !fs.existsSync(path.join(target, BUILD_MARKER))) {
    throw new Error(`${out}: not empty and not a previous build (no ${BUILD_MARKER}), refusing to delete it`);
  }
  fs.rmSync(target, { recursive: true, force: true });
}

/** The module's manifest. */
export function moduleManifest(version) {
  const template = JSON.parse(fs.readFileSync(path.join(root, "module-template.json"), "utf8"));
  const styles = listFiles(path.join(LIBRARY, "styles")).map((f) => toPosix(path.relative(LIBRARY, f))).sort();
  return {
    id: MODULE_ID,
    title: "Dice DDB Nice!",
    description: [
      "Rolls the D&D Beyond dice sets you have downloaded with DDB Importer in Dice So Nice or Polyhedron,",
      "with their own models, materials, animations and sounds, in any game system. Downloading dice needs",
      "DDB Importer; when DDB Importer is active this module does nothing, as DDB Importer shows the dice itself.",
    ].join(" "),
    version,
    authors: template.authors,
    url: template.url,
    license: template.license,
    compatibility: template.compatibility,
    esmodules: ["standalone.mjs"],
    styles,
    // Neither is required: the sets can be sent to Polyhedron without Dice So Nice, and without
    // libWrapper only the Dice So Nice integration switches are off.
    relationships: {
      recommends: [
        { id: "dice-so-nice", type: "module", reason: "Rolls the D&D Beyond dice sets in Dice So Nice." },
        { id: "polyhedron-3d-dice", type: "module", reason: "Rolls the D&D Beyond dice sets in Polyhedron." },
        { id: "lib-wrapper", type: "module", reason: "Needed for the Dice So Nice integration features." },
      ],
    },
  };
}

/**
 * Writes the module to `out` (emptied first, see clearOutput). Returns the list of files written, relative.
 * @param {{ out?: string, version?: string }} [options]
 */
export function buildDiceModule({ out = DEFAULT_OUT, version } = {}) {
  version ??= JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
  clearOutput(out);
  fs.mkdirSync(out, { recursive: true });
  const marker = "Built by tools/build-dice-module.mjs; the next build deletes this folder.\n";
  fs.writeFileSync(path.join(out, BUILD_MARKER), marker);
  const written = [];
  for (const file of listFiles(LIBRARY)) {
    const rel = path.relative(LIBRARY, file);
    if (DEV_GUIDES.has(rel)) continue;
    if (!SHIPPED.has(path.extname(file))) {
      throw new Error(`vendor/dice-ddb-nice/${rel}: not a file type the module ships`);
    }
    fs.mkdirSync(path.join(out, path.dirname(rel)), { recursive: true });
    fs.copyFileSync(file, path.join(out, rel));
    written.push(toPosix(rel));
  }
  fs.writeFileSync(path.join(out, "module.json"), `${JSON.stringify(moduleManifest(version), null, 2)}\n`);
  written.push("module.json");
  return written.sort();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      out: { type: "string" },
      version: { type: "string" },
      zip: { type: "boolean" },
    },
  });
  const out = values.out ? path.resolve(values.out) : DEFAULT_OUT;
  const files = buildDiceModule({ out, version: values.version });
  process.stdout.write(`Built ${MODULE_ID} (${files.length} files) in ${path.relative(root, out) || out}\n`);
  if (values.zip) {
    const zip = `${out}.zip`;
    fs.rmSync(zip, { force: true });
    execFileSync("zip", ["-r", "-q", zip, ".", "-x", BUILD_MARKER], { cwd: out });
    process.stdout.write(`Zipped to ${path.relative(root, zip) || zip}\n`);
  }
}
