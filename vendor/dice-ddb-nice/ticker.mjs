// Per-frame updates on a DSN die. DSN calls `dicemesh.mixer.update(delta)` every frame while
// diceScene.animatedDiceDetected is set (and re-checks that flag from whether any die has a
// mixer). Several DDB things want frames on the same die (material animations, particles), so
// they share one mixer here; it is removed once nothing is left, so DSN can stop rendering.

// Looping DDB effects (material animations, glTF clips, particle emission) stop after this many
// seconds, so DSN can stop rendering persistent dice.
export const LOOP_SECONDS = 30;

/**
 * Adds fn(delta) to the die's frame updates; fn returns false when done. A die drawn by another
 * renderer (Polyhedron, polyhedron-effects.mjs) carries its own frame source in
 * userData.ddbFrames ({ add(dicemesh, fn) }).
 */
export function addTick(dicemesh, fn) {
  if (dicemesh.userData.ddbFrames) return dicemesh.userData.ddbFrames.add(dicemesh, fn);
  let t = dicemesh.userData.ddbTicker;
  if (!t || dicemesh.mixer !== t.mixer) {
    const base = dicemesh.mixer; // DSN's own (glTF clips are dropped for DDB models, so usually none)
    t = { fns: new Set(), base };
    t.mixer = {
      update(delta) {
        base?.update?.(delta);
        // DSN's first delta after a pause is the whole pause; capped, as every DDB animation on
        // the die (its own and its siblings') must advance together, even at a low frame rate.
        const dt = Math.min(delta, 0.1);
        for (const f of [...t.fns]) if (f(dt) === false) t.fns.delete(f);
        if (!t.fns.size) {
          dicemesh.mixer = base;
          delete dicemesh.userData.ddbTicker;
        }
      },
    };
    dicemesh.mixer = t.mixer;
    dicemesh.userData.ddbTicker = t;
  }
  t.fns.add(fn);
  const scene = game.dice3d?.box?.diceScene;
  if (scene) scene.animatedDiceDetected = true;
}

/**
 * Takes an object out of DSN's scene once the current frame is done. DSN updates mixers (and so
 * every function here) from inside scene.traverse, and three's traverse reads a parent's children
 * by the count it started with: removing one there makes it read past the end and throw. The
 * object is hidden at once; `after` (GPU clean-up) runs once it is out.
 */
export function detach(object, after = null) {
  object.visible = false;
  queueMicrotask(() => {
    object.removeFromParent();
    after?.();
  });
}

/**
 * The die's own DDB effects (animations, dissolve) are running for `seconds` more: DSN's hide and
 * canvas fade wait for them (dsn-wrappers.mjs, sfx.mjs).
 */
export function markBusy(dicemesh, seconds) {
  const until = performance.now() + seconds * 1000;
  dicemesh.userData.ddbBusyUntil = Math.max(dicemesh.userData.ddbBusyUntil ?? 0, until);
}

/** Seconds left of the die's own DDB effects (markBusy). */
export const busyFor = (dicemesh) => Math.max(0, ((dicemesh?.userData?.ddbBusyUntil ?? 0) - performance.now()) / 1000);
