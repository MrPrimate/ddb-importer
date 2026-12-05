# Working on the dice library

Guide for changes to `vendor/dice-ddb-nice`. The library overview, its API and its hosts are in
[README.md](README.md). This file is not shipped in the standalone module
(`tools/build-dice-module.mjs` skips it).

## What the code must stay

- **Plain browser ES modules.** No TypeScript, no build step, no npm imports, and no imports from
  ddb-importer's `src/`: the same files run in ddb-importer, the standalone Dice DDB Nice! module
  (`standalone.mjs`) and the dev prototype, which symlinks this folder.
- **Host-agnostic.** Anything a host decides (module id, settings prefix, asset root, logger,
  download source) comes from `HOST` in `config.mjs`, set through `configure()` / `startDdbDice()`.
- **Foundry, Dice So Nice and Polyhedron through their globals and live objects.** DSN does not
  export three.js: take its classes from the objects it hands over (`material.color.constructor`,
  `three.mjs`); the animation classes are imported from the `three.core.min.js` DSN ships
  (`siblings.mjs`). Polyhedron is reached through `polyhedronApi()` in `config.mjs`, and its glTF
  loader through its module's `API.loaders()` when it is active (`picker/sources.mjs`).
- **Only shippable files.** `.mjs`, `.json`, `.hbs`, `.css`, `.md` (pinned by
  `tests/dice/vendor.test.ts`). No D&D Beyond assets: sets live in the user's Data folder.

## Conventions

- **Settings:** `getSetting` / `setSetting` / `registerSetting` from `config.mjs` (they add the
  host's prefix). Read `game.settings` directly only in `config.mjs` and `picker/sources.mjs`;
  ESLint flags direct `game.settings.get()` calls elsewhere.
- **Logging:** `log.debug|info|warn|error(message, ...data)` from `log.mjs`, never `console`. It
  prefixes the library id and routes through the host's logger when it gives one.
- **Changing Dice So Nice's methods:** only through libWrapper in `dsn-wrappers.mjs`, as a feature
  in `FEATURES` with its own switch, `risk` and `riskNote`. Prefer DSN's public API (DiceSystem,
  addSystem, DiceSFX) where it covers the need; reading its live state (the throw engine's dice
  lists in `sfx.mjs`) is allowed but say why in a comment.
- **Shader patches** (`material.mjs`) replace an anchor line of three's or DSN's shader. On the
  standard path give each new `DDB_*` define a `PATCH_MARKERS` entry so a moved anchor is reported,
  not silently dropped. `tests/dice/shaders.test.ts` checks the `#include` and `void main()`
  anchors against three r184 (the version DSN ships); anchors only DSN's shader has (its bloom
  block, inlined transmission) and the special shader paths (liquid, node graphs, custom shaders)
  need their own test or a live check.
- **`TUNING`** holds dev knobs. A value read inside a GLSL template must be read per compile
  (a function, not a module-level string) or changing it live does nothing.
- **Dropped promise errors:** `.catch(() => undefined)` with a comment saying why the failure is
  safe to drop or where it is reported. Never an empty function.
- **Unused parameters** (callback signatures from three, DSN, ApplicationV2) start with `_`.
- **Exports used from TypeScript** carry JSDoc types (`DdbDiceApi` in `index.mjs`, the `HOST`
  fields in `config.mjs`); ddb-importer's `tsc` reads them.

## Style

The same as ddb-importer: double quotes, semicolons, 2-space indent, trailing commas on multiline,
1tbs braces with multi-line bodies braced, `(arrow) =>` parens always, no em dashes, 120 columns
(Prettier's width, `.prettierrc`; strings, GLSL templates and URLs may run over).

The files are not Prettier-formatted as a whole: never run Prettier over a file, it reformats all
of it. Format only the statements you change, then `npm run lint:dice`. ESLint's `curly:
multi-line` wants braces round a body Prettier puts on its own line, and Prettier can move a
trailing `// comment` past a closing `}`: put such comments back on their line.

Comments explain why: which D&D Beyond tray behaviour the code matches, and a named set as the
example (Rime, Raw Amethyst, Planar Summoning...). They do not describe the change being made or
its history. Exported functions get a short `/** */` doc. Comments use British spelling (colour,
behaviour), as the rest of the library does.

## Checks

Run one at a time; this machine is shared and heavy checks have crashed it.

```bash
npm run lint:dice                                   # ESLint over this folder only
npx vitest run tests/dice/<one>.test.ts             # one dice test file per run
npm run typecheck                                   # when an export used by src/ changes
```

ESLint's block for this folder is in `eslint.config.mjs`: a Foundry or browser global the code
starts using has to be added to its `globals` list.

A refactor of the material, shader or manifest code should give the same output as before:
capture it before the change (the three.js physical material and shader from `node_modules/three`
work in plain `node`) and compare after. Rendering itself needs a live Foundry with Dice So Nice
and Polyhedron; say what was not checked live.
