// A die's own glTF clips: manifest animations named after an animation in the die's model (no
// animation file), played as DDB's three.js tray plays them (an AnimationMixer on the model, one
// action per clip: LoopRepeat for `loop`, else once and held at its end, stopped on triggerStop).
// Modron's and Elder Flame's idles, Clockwork's pulse, Dawn Incarnates' idles and crit creatures,
// creatures coming out of the d20 (Planar Summoning, the Treasure Hoard mimic, Bigby's, Golden
// Vault, Clash of Thorns), removal crumbles (Cathedral, Owlbear) and so on.
//
// The die DSN shows has its node transforms and skinning baked into the geometry
// (model-prep.mjs), so the clips play on an animated copy of the model instead (`rig`: the
// glTF scene as loaded, rest pose applied, skinned meshes bound as the glTF spec has it). From the
// die's first clip on, a copy of it rides inside the die in the die's model frame, with the die's
// own materials (shared, so material animations, dissolve and DSN's settings apply to it), and the
// baked meshes it stands for are no longer drawn. Its rest pose is the baked one, so the swap is
// not seen. DDB animations that show or hide a part (effects.mjs findTarget) go to the copy.
//
// Dice of Vecna's per-value result clips stay baked poses (applyResultPose in model-prep.mjs).
//
// Another renderer (Polyhedron, polyhedron-effects.mjs) keeps its own rig with its three, a
// frame that follows the die (its model's turn depends on the value shown), and its own way to
// find the die's mesh for each part of the copy; dropDieClips undoes the swap on a reused mesh.

import { threeAnimation } from "./siblings.mjs";
import { cloneScene } from "./model-prep.mjs";
import { addTick, markBusy, LOOP_SECONDS } from "./ticker.mjs";
import { REMOVAL_TRIGGERS } from "./sets.mjs";
import { log } from "./log.mjs";

// Per die info (manifest.mjs dieInfo): { rig, frame, clips: Map name -> AnimationClip, match,
// T (three's animation classes, once loaded) }.
const RIGS = new WeakMap();
// Baked mesh -> the copy shown in its place.
const SHOWN = new WeakMap();

// The die's baked mesh for each glTF mesh (prepareModel tags both with userData.ddbPart).
function matchParts(dicemesh) {
  const baked = new Map();
  dicemesh.traverse((o) => {
    if (o.isMesh && o.userData.ddbPart !== undefined && !baked.has(o.userData.ddbPart)) {
      baked.set(o.userData.ddbPart, o);
    }
  });
  return (o) => baked.get(o.userData.ddbPart);
}

/**
 * Keeps a die model's rig and the clips its manifest animations name (called as the model loads).
 * Returns true when there are any. frame: the model's matrix in the die (16 numbers), or
 * frame(dicemesh, matrix) setting it for the die as it is now. opts: { three (a promise of
 * three's namespace; DSN's copy by default), match(dicemesh) -> (copy's mesh) -> the die's mesh
 * drawing that part }.
 */
export function keepDieClips(info, rig, frame, clips, { three = threeAnimation, match = matchParts } = {}) {
  if (!rig || !clips.size) return false;
  const kept = { rig, frame, clips, match, T: null };
  kept.ready = three().then((t) => {
    kept.T = t;
  }).catch((err) => log.warn("die animations off", err));
  RIGS.set(info, kept);
  return true;
}

/** Names of the die's manifest animations that are glTF clips of its model (not result poses). */
export function dieClipNames(info, modelClips) {
  const names = new Set(modelClips.map((c) => c.name));
  const out = new Set();
  const walk = (list) => {
    for (const a of list ?? []) {
      if (a.choices) {
        for (const c of a.choices) walk(c);
        continue;
      }
      if (names.has(a.name) && !(a.trigger === "rollComplete" && a.value !== undefined && !a.url)) out.add(a.name);
    }
  };
  walk(info.animations);
  return out;
}

/** Is this animation a clip of the die's model? (A glTF clip wins over a group of that name, as in DDB.) */
export const isDieClip = (info, name) => !!RIGS.get(info)?.clips.has(name);

/** The mesh shown for a die mesh: its animated copy once the die's clips have started. */
export const shownMesh = (mesh) => SHOWN.get(mesh) ?? mesh;

// The die's animated copy, built on its first clip.
function stateFor(dicemesh, info) {
  let state = dicemesh.userData.ddbClips;
  if (state) return state;
  const kept = RIGS.get(info);
  if (!kept?.T) return null;
  const twin = cloneScene(kept.rig);
  twin.name = "ddbClips";
  if (!placeTwin(dicemesh, twin, kept)) return null; // no clips on a die whose frame is unknown
  const bakedFor = kept.match(dicemesh);
  const hidden = new Map(); // the die's meshes the copy stands in for -> their layers
  twin.traverse((o) => {
    if (!o.isMesh) return;
    const b = bakedFor(o);
    o.frustumCulled = false; // animated: the rest-pose bounds do not hold
    if (!b) {
      o.visible = false;
      return;
    }
    o.material = b.material;
    o.visible = b.visible;
    o.castShadow = b.castShadow;
    o.receiveShadow = b.receiveShadow;
    o.layers.mask = b.layers.mask;
    o.renderOrder = b.renderOrder;
    o.userData.ddbOwnMaterial = b.userData.ddbOwnMaterial;
    // Out of every camera's layers rather than invisible: the die's root may itself be one of
    // these meshes (Clockwork), and an invisible parent hides the copy inside it.
    if (!hidden.has(b)) hidden.set(b, b.layers.mask);
    b.layers.disableAll();
    SHOWN.set(b, o);
  });
  dicemesh.add(twin);
  state = {
    twin,
    kept,
    hidden,
    mixer: new kept.T.AnimationMixer(twin),
    clips: kept.clips,
    actions: new Map(),
    ticking: false,
  };
  dicemesh.userData.ddbClips = state;
  return state;
}

// The copy's place in the die: fixed for DSN's dice, as the die is now for a frame function.
// False while a frame function does not know it yet.
function placeTwin(dicemesh, twin, kept) {
  if (typeof kept.frame === "function") {
    if (kept.frame(dicemesh, twin.matrix) === false) return false;
  } else twin.matrix.fromArray(kept.frame);
  twin.matrix.decompose(twin.position, twin.quaternion, twin.scale);
  return true;
}

/**
 * Takes the animated copy off a die and shows its own meshes again (a renderer that reuses its
 * dice meshes, polyhedron-effects.mjs).
 */
export function dropDieClips(dicemesh) {
  const state = dicemesh?.userData?.ddbClips;
  if (!state) return;
  delete dicemesh.userData.ddbClips;
  state.mixer.stopAllAction();
  state.twin.removeFromParent();
  for (const [b, mask] of state.hidden) {
    b.layers.mask = mask;
    SHOWN.delete(b);
  }
}

function ensureTick(dicemesh, state) {
  if (state.ticking) return;
  state.ticking = true;
  addTick(dicemesh, (dt) => {
    if (!dicemesh.parent || dicemesh.userData.ddbClips !== state) {
      state.ticking = false;
      return false;
    }
    if (typeof state.kept.frame === "function") placeTwin(dicemesh, state.twin, state.kept);
    state.mixer.update(dt);
    let running = false;
    for (const run of state.actions.values()) {
      if (!run.action.isRunning()) continue;
      run.time += dt;
      if (run.loop && run.time > LOOP_SECONDS) {
        run.action.stop();
        continue;
      }
      running = true;
    }
    if (!running) state.ticking = false;
    return running;
  });
}

/**
 * DDB's triggers on the die's clips: stops the running ones whose triggerStop is among them, then
 * starts `list` (manifest animations, already matched to the triggers and the die's value).
 */
export function playDieClips(dicemesh, info, triggers, list) {
  const running = dicemesh.userData.ddbClips;
  if (running) {
    for (const run of running.actions.values()) {
      if (run.stop.some((t) => triggers.includes(t))) run.action.stop();
    }
  }
  const start = list.filter((a) => isDieClip(info, a.name) && !(a.stop ?? []).some((t) => triggers.includes(t)));
  if (!start.length) return;
  const kept = RIGS.get(info);
  if (!kept.T) {
    // The animation classes are still loading (first roll): start once they are in.
    kept.ready.then(() => {
      if (dicemesh.parent && kept.T) playDieClips(dicemesh, info, [], start);
    });
    return;
  }
  const T = kept.T;
  const state = stateFor(dicemesh, info);
  if (!state) return;
  for (const a of start) {
    const clip = state.clips.get(a.name);
    let run = state.actions.get(a.name);
    if (!run) {
      run = { action: state.mixer.clipAction(clip), stop: a.stop ?? [], loop: !!a.loop, time: 0 };
      state.actions.set(a.name, run);
    }
    run.stop = a.stop ?? [];
    run.loop = !!a.loop;
    run.time = 0;
    run.action.clampWhenFinished = true;
    run.action.reset().setLoop(a.loop ? T.LoopRepeat : T.LoopOnce, a.loop ? Infinity : 1).play();
    // DSN's hide waits for the ones that end (crit creatures, crumbles).
    if (!a.loop) markBusy(dicemesh, clip.duration);
  }
  ensureTick(dicemesh, state);
}

const REMOVAL = new Set(REMOVAL_TRIGGERS);
/**
 * Does the die have clips that end, played on the roll's result (crit creatures coming out of the
 * d20, the mimic opening)? DSN's hide waits for those (sfx.mjs hold).
 */
export function hasResultClips(info) {
  const walk = (list) =>
    (list ?? []).some((a) =>
      a.choices
        ? a.choices.some(walk)
        : isDieClip(info, a.name) && !a.loop && a.trigger !== "rollBegin" && !REMOVAL.has(a.trigger),
    );
  return walk(info.animations);
}

/** Seconds until the die's running clips are done (looping ones aside): 0 when none run. */
export function dieClipTimeLeft(dicemesh) {
  const state = dicemesh?.userData?.ddbClips;
  let left = 0;
  for (const run of state?.actions.values() ?? []) {
    if (run.loop || !run.action.isRunning()) continue;
    left = Math.max(
      left,
      (run.action.getClip().duration - run.action.time) / (Math.abs(run.action.getEffectiveTimeScale()) || 1),
    );
  }
  return left;
}
