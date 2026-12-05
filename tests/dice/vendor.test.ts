// The vendored dice library (vendor/dice-ddb-nice) as files: what may ship in it and how its
// modules may import each other. ddb-importer is public, so no D&D Beyond asset may end up here,
// and the library must load in a bundle without Dice So Nice installed.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../../vendor/dice-ddb-nice");

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const files = walk(ROOT);
const modules = files.filter((f) => f.endsWith(".mjs"));
const importsOf = (file: string) => {
  const src = fs.readFileSync(file, "utf8");
  return [...src.matchAll(/^\s*(?:import|export)\s[^;]*?\sfrom\s+["']([^"']+)["']/gm)].map((m) => m[1]);
};

describe("vendor/dice-ddb-nice", () => {
  it("holds only code, templates, styles and small JSON (no D&D Beyond assets)", () => {
    const allowed = new Set([".mjs", ".json", ".hbs", ".css", ".md"]);
    const other = files.filter((f) => !allowed.has(path.extname(f)));
    expect(other).toEqual([]);
    for (const f of files.filter((f) => f.endsWith(".json"))) {
      expect(fs.statSync(f).size, path.relative(ROOT, f)).toBeLessThan(64 * 1024);
      expect(() => JSON.parse(fs.readFileSync(f, "utf8")), path.relative(ROOT, f)).not.toThrow();
    }
  });

  it("imports nothing statically from outside itself (Dice So Nice is imported at start)", () => {
    for (const file of modules) {
      for (const spec of importsOf(file)) {
        expect(spec.startsWith("./") || spec.startsWith("../"), `${path.relative(ROOT, file)} imports ${spec}`).toBe(true);
        const target = path.resolve(path.dirname(file), spec);
        expect(target.startsWith(ROOT), `${path.relative(ROOT, file)} imports ${spec}`).toBe(true);
        expect(fs.existsSync(target), `${path.relative(ROOT, file)} imports missing ${spec}`).toBe(true);
      }
    }
  });

  it("has every template and derive file the code asks for by asset()", () => {
    const wanted = new Set<string>();
    for (const file of modules) {
      const src = fs.readFileSync(file, "utf8");
      for (const m of src.matchAll(/asset\(\s*["`]([^"`$]+)["`]\s*\)/g)) wanted.add(m[1]);
    }
    // Fetched as asset(`derive/${f}`) for these two names.
    wanted.add("derive/template.json");
    wanted.add("derive/hints.json");
    for (const rel of wanted) expect(fs.existsSync(path.join(ROOT, rel)), rel).toBe(true);
  });
});
