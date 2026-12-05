// Every change this module makes to Dice So Nice's own methods. They all go through libWrapper (so
// they are listed in its settings and conflict reports) and each feature has its own switch in the
// "D&D Beyond Dice Settings" window (dsn-features.mjs). The world setting is read live:
// switching a feature registers or unregisters its wrappers on every connected client, no reload.
//
// DSN's classes are not globals, so wrappers are registered on their prototypes through the live
// instances (game.dice3d, its box and the box's sound manager all exist by diceSoNiceReady).
// A feature with no wraps (holdForAnimations, removalBeforeFade) is a switch only, read where it is
// used: both run as a DSN special effect (sfx.mjs), which DSN waits for before it hides a roll.
//
// Everything else uses DSN's public API (DiceSystem and its events, addSystem, addDicePreset,
// addDiceShape, DiceSFX/addSFXMode) or three.js's own hooks on our own objects.

import { playSound, playTriggerSounds, removalTriggersFor } from "./effects.mjs";
import { expectedValue } from "./verify.mjs";
import { HOST, registerSetting, getSetting, setSetting } from "./config.mjs";
import { log } from "./log.mjs";

const SETTING = "dsnFeatures";
const SPRITE = { start: 0, end: 30, loop: false }; // whole file (DSN's sprites are offsets into one)

const DICE_BOX = "game.dice3d.box.constructor.prototype";
const SOUND_MANAGER = "game.dice3d.box.soundManager.constructor.prototype";

/**
 * Features in the order the settings menu shows them. `risk` is a best guess at how likely a Dice
 * So Nice update is to break the feature (low: ordinary methods, always calls DSN's own; high:
 * private methods and fields). `wraps`: [target, libWrapper type, display name].
 */
export const FEATURES = [
  {
    id: "collisionSounds",
    name: "D&D Beyond collision sounds",
    hint: "Dice hitting each other play the set's own hit sounds (metal, wood, glass) instead of Dice So Nice's plastic ones. When the whole throw is one D&D Beyond set, table hits use them too.",
    off: "Dice So Nice's own collision sounds. Roll, result and removal sounds still play.",
    risk: "low",
    riskNote:
      "Wraps two ordinary sound manager methods and always runs Dice So Nice's own first. Relies on the shape of Dice So Nice's precomputed collision list.",
    wraps: [
      [`${SOUND_MANAGER}.generateCollisionSounds`, "WRAPPER", "SoundManager#generateCollisionSounds"],
      [`${SOUND_MANAGER}.playAudioSprite`, "MIXED", "SoundManager#playAudioSprite"],
    ],
  },
  {
    id: "removalEffects",
    name: "Removal effects and sounds",
    hint: "When Dice So Nice clears the dice, D&D Beyond's dieRemoved sounds, particles and animations play (dissolves, Themberchaud's melt) and looping particles stop.",
    off: "Dice vanish the Dice So Nice way. Leftover particles are swept up at the next roll.",
    risk: "medium",
    riskNote:
      "Wraps the dice box's clear and fade-out methods, which are not part of Dice So Nice's documented API. Always calls them.",
    wraps: [
      [`${DICE_BOX}.clearAll`, "WRAPPER", "DiceBox#clearAll"],
      [`${DICE_BOX}.fadeOutEphemeral`, "WRAPPER", "DiceBox#fadeOutEphemeral"],
    ],
  },
  {
    id: "removalBeforeFade",
    name: "Show removal effects before the tray hides",
    hint: "Once a result has been on screen for Dice So Nice's usual time (and any long animations are done), each D&D Beyond die plays its removal effects (dissolve, Themberchaud's melt, removal sounds) while it can still be seen, as it does when a new roll replaces it. Dice So Nice then hides the empty tray. Removal effects take 6 seconds at most. Not for persistent dice, or when Dice So Nice's hide after roll is off.",
    off: "Removal effects run as Dice So Nice clears the dice, after the tray has faded, so they are not seen (removal sounds still play with Removal effects and sounds on).",
    risk: "low",
    riskNote:
      "Changes no Dice So Nice method: uses the same special effect as Wait for long animations. Every D&D Beyond roll waits for it to start, up to a second, as with any special effect.",
    wraps: [],
    uses: "Dice So Nice special effect queue (DiceSFX, addSFXMode)",
  },
  {
    id: "holdForAnimations",
    name: "Wait for long animations before hiding",
    hint: "Holds Dice So Nice's hide after a roll until D&D Beyond's longer animations finish (Themberchaud's dragon takes about 7 seconds), 20 seconds at most.",
    off: "Dice So Nice hides the tray on its usual timer, cutting long animations short.",
    risk: "low",
    riskNote:
      "Changes no Dice So Nice method: adds a special effect (public DiceSFX API) to dice with animated models, and Dice So Nice waits for its effects before hiding. Dice with one can take up to a second longer to show their result, as with any special effect.",
    wraps: [],
    uses: "Dice So Nice special effect queue (DiceSFX, addSFXMode)",
  },
];

export const RISK_LABELS = { low: "Low", medium: "Medium", high: "High" };

export function registerFeatureSetting(onChange) {
  // Feature id -> on/off. Missing ids are on (the module's full behaviour).
  registerSetting(SETTING, {
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange,
  });
}

export const featureEnabled = (id) => getSetting(SETTING)?.[id] !== false;
export const setFeatures = (values) => setSetting(SETTING, values);

// Set by installWrappers: what the wrappers need from index.mjs.
let ctx = null;
const registered = new Map(); // feature id -> [libWrapper target]

/**
 * ctx: { registry: Map system id -> { infos }, remove(mesh, info, value), busy(mesh) -> seconds,
 * cleared(box) }.
 */
export function installWrappers(context) {
  ctx = context;
  syncWrappers();
}

/** Whether the integration was installed: false when no D&D Beyond set was registered (index.mjs start). */
export const integrationInstalled = () => ctx !== null;

/** Registers the wrappers of every enabled feature and unregisters the rest. */
export function syncWrappers() {
  if (!ctx) return;
  if (!globalThis.libWrapper) {
    log.error("libWrapper is not active: Dice So Nice integration features are off");
    return;
  }
  for (const feature of FEATURES) {
    const want = featureEnabled(feature.id);
    if (want === registered.has(feature.id)) continue;
    if (want) {
      const fns = WRAPPERS[feature.id] ?? {};
      const done = [];
      try {
        for (const [target, type] of feature.wraps) {
          libWrapper.register(HOST.moduleId, target, fns[target.split(".").pop()], type);
          done.push(target);
        }
      } catch (err) {
        log.error(`could not enable "${feature.name}"`, err);
        for (const t of done) libWrapper.unregister(HOST.moduleId, t, false);
        continue;
      }
      registered.set(feature.id, done);
    } else {
      for (const target of registered.get(feature.id)) libWrapper.unregister(HOST.moduleId, target, false);
      registered.delete(feature.id);
    }
  }
}

/** Ids of the features whose wrappers are registered on this client. */
export const activeFeatures = () => [...registered.keys()];

const infoFor = (mesh) => ctx.registry.get(mesh?.userData?.system)?.infos.get(mesh?.notation?.type);
// DSN's box setup can make a new throw engine: always read the current one.
const throwEngine = () => game.dice3d?.box?.throwEngine;
const liveDice = () => [...(throwEngine()?.diceList ?? []), ...(throwEngine()?.deadDiceList ?? [])];

/**
 * Plays a DDB die's removal (sounds, then ctx.remove: effects, dissolve), once per die. False when
 * it is not a DDB die or was already removed.
 */
export function removeDdbDie(mesh) {
  const info = ctx && infoFor(mesh);
  if (!info || mesh.userData.ddbRemoved) return false;
  mesh.userData.ddbRemoved = true;
  try {
    const value = expectedValue(mesh);
    if (game.dice3d?.box?.soundManager?.sounds) playTriggerSounds(info, removalTriggersFor(mesh.notation.type, value));
    ctx.remove?.(mesh, info, value);
  } catch (err) {
    log.warn("removal", err);
  }
  return true;
}

/**
 * Removal of every DDB die still on the table: DSN clears dice on a new roll and when it hides a
 * finished one, and fades persistent and ephemeral dice out first in some modes. A new throw moves
 * the previous dice to deadDiceList; clearAll then removes both lists.
 */
const removeDice = () => {
  for (const mesh of liveDice()) removeDdbDie(mesh);
};

/** The DiceBox clearing methods' wrapper: removes DDB dice first, then tells the host once DSN is done. */
function clearingWrapper(wrapped, ...args) {
  removeDice();
  const out = wrapped(...args);
  // a failed clear reaches DSN through `out`; this chain only skips telling the host
  Promise.resolve(out).then(() => ctx.cleared?.(this)).catch(() => undefined);
  return out;
}

const WRAPPERS = {
  collisionSounds: {
    // DSN works out a throw's collision sounds once, after simulating it (one [source, sprite,
    // strength] per physics step), and plays them during playback. Collisions carry only the die
    // type, so the throw's die types are mapped to their DDB set: a DDB die hitting another die
    // plays one of its set's sounds at DSN's strength.
    generateCollisionSounds(wrapped, collides) {
      const out = wrapped(collides); // empty when DSN's sounds are off or not loaded yet
      const dice = throwEngine()?.diceList ?? [];
      const byType = new Map(); // die type -> DDB dieInfo with collision sounds (first in the throw)
      for (const mesh of dice) {
        const info = infoFor(mesh);
        if (info?.collisionSounds?.length && !byType.has(mesh.notation.type)) byType.set(mesh.notation.type, info);
      }
      if (!this.sounds || !byType.size) return out;
      // Table hits carry no die type. When the whole throw is one DDB set they take its sounds too
      // (on DDB every bounce plays them); mixed throws keep DSN's surface sound for table hits.
      const systems = new Set(dice.map((m) => (infoFor(m)?.collisionSounds?.length ? m.userData.system : "other")));
      const single = systems.size === 1 && !systems.has("other") ? byType.values().next().value : null;
      for (let i = 0; i < collides.length; i++) {
        const c = collides[i];
        if (!c) continue;
        const info = c[0] === "dice" ? byType.get(c[1]) : single;
        if (!info) continue;
        const urls = info.collisionSounds;
        out[i] = [{ ddb: true, src: urls[Math.floor(Math.random() * urls.length)] }, SPRITE, c[3]];
      }
      return out;
    },
    playAudioSprite(wrapped, source, sprite, strength) {
      if (!source?.ddb) return wrapped(source, sprite, strength);
      if (!this.sounds) return false;
      playSound(source.src, strength);
    },
  },

  removalEffects: {
    clearAll: clearingWrapper,
    fadeOutEphemeral: clearingWrapper,
  },
};
