# Dice DDB Nice!

The dice-ddb-nice library: D&D Beyond dice sets as Dice So Nice systems, with DDB's own models,
materials, animations, particles and sounds, read from each set's manifest. Plain ES modules, no
build step, no dependencies beyond Foundry, Dice So Nice (imported when the library starts) and,
for the integration switches, libWrapper.

No D&D Beyond files are in this folder. A user's sets are downloaded into their Foundry Data
folder (`ddb-dice/`, mirroring `media.dndbeyond.com/dice/`) through ddb-proxy, with DDB's tray
environment and per-set tray overrides next to them.

## Starting it

A host module calls `startDdbDice` in its `init` hook:

```js
import { startDdbDice } from "./vendor/dice-ddb-nice/index.mjs";

Hooks.once("init", () => {
  const api = startDdbDice({
    moduleId: "ddb-importer",                         // settings and libWrapper
    settingsPrefix: "dice-",                          // keeps the settings apart from the host's
    assetRoot: "modules/ddb-importer/vendor/dice-ddb-nice", // templates, collider rules
    menus: false,                                     // the host shows the picker and settings itself
    styles: true,                                     // add the library's stylesheets (not in the host's module.json)
    // roots: where sets are loaded from (default: the ddb-dice/ store)
    // source: () => picker source (default: ddb-importer's proxy, else the first root)
  });
});
```

Settings are registered at once, the sets' files are fetched straight away and the sets register
when Dice So Nice is ready. Without Dice So Nice only the settings and, when Polyhedron is active,
its integration start. `api` gives `host` (the module running the library), `dsnActive`,
`openPicker()`, `openSettings()` (display settings and the Dice So Nice integration switches),
`polyhedron` (see below), and after registration the registry and test helpers.

See `config.mjs` for the options. DSN system ids start with `dice-ddb-nice-` whichever module
hosts the library.

## Polyhedron

When Polyhedron (`polyhedron-3d-dice`) is active, the GM can send the added sets to it as
imported dice, with or without Dice So Nice (`polyhedron.mjs`, pure half in
`polyhedron-format.mjs`). Nothing runs on its own: a set the GM downloads in the picker is sent as
soon as it is stored, and the picker shows a Polyhedron bar to GMs with a Send button (Rebuild
when nothing is pending) for the rest. Each missing or outdated set is exported into
`ddb-dice/polyhedron/<set id>/`: every die model is rewritten with one glTF PBR material (base
colour with the numbers and metal/roughness baked from the manifest, normal map, emissive, clear
coat, transmission) and imported with DDB's face layout and fit (centre and face distance) from
the set's colliders, so Polyhedron skips its own face search. Sets no longer added are removed
from Polyhedron. `api.polyhedron.plan()` and `api.polyhedron.sync({ force, ids })` do the same
from a macro. Needs Polyhedron 0.4.3 or later; with an older one the sets are not sent and the
GM is told to update it.

Each of a model's glTF materials is handled as Dice So Nice draws it: a plain manifest material is
rebuilt over the model's own textures (baked, so the file alone looks right), one the manifest
does not list or draws with a shader keeps the model's look in the file, and a hidden one is
dropped. On every client, `polyhedron-shader.mjs` then applies the same material and shader patch
Dice So Nice dice get through Polyhedron's `polyhedron.importedMaterial` hook: live numbers,
marble, glitter and opacity textures on plain materials, and the shader materials (node graphs,
custom and procedural emissive shaders, potion liquid, nebulas, mist) on the kept ones, with each
set's manifest, models and textures loaded ahead from init.

`polyhedron-effects.mjs` runs DDB's triggers on Polyhedron's per-die hooks: the manifest's sounds,
material animations and particle systems on roll start and result (with max and min rolls), the
removal sounds, the result face's number glow, sibling models (Themberchaud's dragon, Icy
Throne's snow) with their animations, and the models' own glTF clips (Clockwork's pulse). Particle
and sibling programs are handed to Polyhedron's `polyhedron.prepareDice`, so they compile before
the throw.

A d20 with its own crit or fumble effects (Archmage, Elder Heart, Icy Throne, Themberchaud) is
sent with `critFx` custom for that kind, so Polyhedron's show of that kind gives way to DDB's and
its show of the other kind still plays.

Polyhedron draws the model with its own physics and removes the die itself (after its fade), so
per-value result poses (Dice of Vecna), sibling particle systems, the potion liquid's wobble,
DDB's removal animations and dissolve, and collision sound files are not carried over. Each set
gets a material family (metal, glass, plastic) for Polyhedron's impact sounds and physics. With
the fit, Polyhedron's own analysis accepts DDB's dice (Concord's steep d10 and d100 since
Polyhedron 0.4.3), and Corrupted's Draco models load only through Polyhedron's decoders.

## Standalone module

`standalone.mjs` is the entry of the standalone Dice DDB Nice! module, for worlds without
ddb-importer (any game system). It runs this library on the sets already in the Data store and
downloads nothing; when ddb-importer is active it does nothing. `npm run build:dice` in
ddb-importer (`tools/build-dice-module.mjs`) writes it to `dist-dice/dice-ddb-nice` and zips it.

## Developing

The prototype repository (dice-ddb-nice-prototype) symlinks this folder as its `lib/` and keeps
the dev cache of DDB files, the asset tools and the headless render scripts. Tests are in ddb-importer's
`tests/dice/`; `DDB_DICE_CACHE=<dev cache> npx vitest run tests/dice/local-cache.test.ts` also
loads every set of a local cache.

Conventions, style and the checks to run before a change are in `vendor/dice-ddb-nice/CONTRIBUTING.md`
in the ddb-importer repository (not shipped with the module);
`npm run lint:dice` in ddb-importer lints this folder.
