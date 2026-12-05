// Sibling models: extra models a DDB die carries (manifest `siblingNodes`), each with its own
// model, materials, animations and sounds: Spelljammer's ships and creatures, the crit creatures
// (Themberchaud, the red dragon, Bigby's hand), removal props (Golden Vault's grappling hook,
// Clash of Thorns' roses, Red Dragon's floor crack), LEGO's result tiles and scenery, Dice of Many
// Things' card. Done as DDB's three.js tray does it:
//
// - Each sibling is a copy of its glTF scene drawn with the die: it moves with the die, at the
//   die's scale. billboardMode 2 keeps it upright in the world (DDB turns it to world up; here
//   DSN's world is y-up, as the glTF), randomRotation turns it about that axis at random.
// - Its materials are the manifest's, built like the die's (material.mjs), one copy per die.
// - Its animations are three AnimationClips on a three AnimationMixer: the manifest's Babylon
//   animation groups converted as DDB converts them (node transforms, visibility, material colours,
//   alpha and texture offsets; LEGO's number tiles scroll to the result) plus the glTF's own clips.
// - Triggers as DDB's: rollBegin, rollComplete (with a `value` when given), maxRoll, minRoll and the
//   removal ones, and every animation started fires its own name as a trigger for the die and all
//   its siblings (LEGO's tiles start their scenery this way, Spelljammer's ships their sounds).
//
// DSN does not export three; the animation classes come from the copy DSN ships next to its
// bundle (libs/three.core.min.js, same release). They only drive properties of DSN's objects.
//
// Another renderer (Polyhedron, polyhedron-effects.mjs) passes its own three, glTF loader,
// shader hook and the frame of the die's model in its die (see attachSiblings).
//
// Not done: sibling particle systems (Icy Throne's snow crit), Dice of Many Things' card layout
// (enforceBoundaries, stackSiblings). numbersPlane siblings are the result label
// (result-label.mjs).

import { DDB_TO_DSN_SCALE } from "./layouts.mjs";
import { applyDdbMaterial, physicalFor, scaleAttenuation } from "./material.mjs";
import { cloneMaterial, loadAnimationGroup, expandAnimations, playSound, ddbValue, keyValues } from "./effects.mjs";
import { deepMerge } from "./manifest.mjs";
import { addTick, detach } from "./ticker.mjs";
import { cloneScene } from "./model-prep.mjs";

import { getSetting } from "./config.mjs";
import { log } from "./log.mjs";

const TAG = "ddbTargetId";
// Where a die keeps its sibling state: its own set's models, and another set's played on it as a
// DSN special effect (sfx.mjs).
export const OWN = "ddbSiblings";
export const SFX = "ddbSfxSiblings";

// three's animation classes, from DSN's shipped copy (loaded once, when first needed). That copy
// would warn about a second three instance; it is the same release and shares no state with
// DSN's bundle beyond the objects handed to it. webpackIgnore: a native import, see dsn-api.mjs.
let threePromise = null;
export function threeAnimation() {
  return (threePromise ??= (async () => {
    const had = window.__THREE__;
    delete window.__THREE__;
    try {
      return await import(
        /* webpackIgnore: true */ foundry.utils.getRoute("modules/dice-so-nice/libs/three.core.min.js")
      );
    } finally {
      if (had !== undefined) window.__THREE__ = had;
    }
  })());
}

// Loaded sibling glTFs by loader (each renderer's three) and URL: the scene (meshes tagged with
// DDB's animation target ids) and its clips. Each die gets its own copy of the scene.
const models = new WeakMap();
function loadModel(url, loader = game.dice3d.DiceFactory.loaderGLTF) {
  if (!models.has(loader)) models.set(loader, new Map());
  const byUrl = models.get(loader);
  if (!byUrl.has(url)) {
    byUrl.set(url, new Promise((res, rej) => loader.load(url, res, undefined, rej)).then((gltf) => {
      tagTargets(gltf.scene, gltf.parser);
      return { scene: gltf.scene, clips: gltf.animations ?? [] };
    }));
  }
  return byUrl.get(url);
}

// DDB's animation target ids for the meshes of a glTF scene, from the loader's node associations:
// the mesh's own node name, or "<node>_primitive<i>" for one primitive of a multi-primitive mesh.
const assoc = (o, parser) => (o ? parser?.associations?.get(o) : undefined);
const nodeName = (o, parser) => {
  const n = assoc(o, parser)?.nodes;
  return n != null ? parser.json.nodes?.[n]?.name ?? null : null;
};
const genericName = (n) => !!n && (/^(Mesh|Object|Node|Part)(?:[_\-.]\d+)?$/i).test(n);
const suffixIndex = (name, base) => {
  if (!name || !base) return null;
  const m = name.match(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}_(\\d+)$`));
  return m ? parseInt(m[1], 10) : null;
};
function tagTargets(scene, parser) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const parent = nodeName(o.parent, parser);
    const own = nodeName(o, parser);
    const index = suffixIndex(own ?? undefined, parent ?? undefined);
    const distinct = !!own && own !== parent && !genericName(own) && index === null;
    if (distinct) {
      o.userData[TAG] = own;
      return;
    }
    const a = assoc(o, parser);
    let primitive = a?.primitives !== null ? a?.primitives ?? null : null;
    if (primitive === null && index !== null) primitive = index === 0 ? 0 : index - 1;
    if (primitive === null && parent && (genericName(own ?? "") || index !== null)) {
      const i = (o.parent?.children ?? []).filter((m) => m.isMesh)
        .filter((m) => genericName(m.name ?? "") || suffixIndex(m.name ?? "", parent) !== null).indexOf(o);
      if (i !== -1) primitive = i;
    }
    o.userData[TAG] = parent && primitive !== null ? `${parent}_primitive${primitive}` : own ?? parent;
  });
}

// --- Babylon animation groups as three clips (DDB's conversion) ---------------------------------

// Babylon target id -> a node of the sibling. Skinned meshes scale through their root bone, except
// a few meshes DDB lists by set.
const SCALE_MESH_ITSELF = {
  "05901": ["TileNever1Mesh", "TileNever2Mesh", "TileNever3Mesh", "TileNever4Mesh"],
  "03001": ["astralDreadnoughtMesh", "marutMesh", "nightwalkerMesh", "kirinMesh", "flailSnailMesh", "elderBrainMesh"],
  "04101": [
    "Mesh029",
    "Mesh029_1",
    "Mesh",
    "Mesh_1",
    "RoseMeshBotL",
    "RoseMeshMidL",
    "RoseMeshUpL",
    "RoseMeshBotR",
    "RoseMeshMidR",
    "RoseMeshUpR",
  ],
};
const cleanTarget = (t) => {
  const a = String(t ?? "").trim().replace(/^Clone of\s+/i, "");
  const m = a.match(/^(.+)\.\1$/);
  return m ? m[1] : a;
};
function resolveTarget(setId, root, targetId, property, PropertyBinding) {
  const want = cleanTarget(targetId);
  // Exact id first: a substring match alone lets "Icicles1" bind to "Icicles10".
  let found = null;
  root.traverse((x) => {
    if (!found && x.userData?.[TAG] === want) found = x;
  });
  if (!found) {
    root.traverse((x) => {
      if (!found && x.userData?.[TAG]?.includes?.(want)) found = x;
    });
  }
  if (!found) return null;
  if (found.isSkinnedMesh && property === "scaling" && !SCALE_MESH_ITSELF[setId]?.includes(found.name)) {
    found = found.skeleton.bones.find((b) => !(b.parent && b.parent.isBone)) || found;
  }
  return PropertyBinding.sanitizeNodeName(found.name);
}

const PATHS = {
  scaling: "scale",
  visibility: "visible",
  "material.alpha": "material.opacity",
  "material.transparencyMode": "material.transparent",
  "material.albedoColor": "material.color",
  "material.emissiveColor": "material.emissive",
  "material.metallic": "material.metalness",
  "material.Cut.value": "material.u_Cut",
  "material.albedoTexture.uOffset": "material.mapOffset[x]",
  "material.albedoTexture.vOffset": "material.mapOffset[y]",
  "material.opacityTexture.uOffset": "material.alphaMapOffset[x]",
  "material.opacityTexture.vOffset": "material.alphaMapOffset[y]",
  "material.emissiveTexture.uOffset": "material.emissiveMapOffset[x]",
  "material.emissiveTexture.vOffset": "material.emissiveMapOffset[y]",
  "material.attachedBlocks.31.value": "material.u_Removal",
  "material.attachedBlocks.27.value": "material.u_Alpha",
  "material.attachedBlocks.9.value": "material.u_Scale",
};
const DATA = { NUMBER: 0, VECTOR: 1, COLOR: 4 };

// Whether a track path resolves on the sibling (three logs an error for every one that does not).
function resolvable(T, root, path) {
  const p = T.PropertyBinding.parseTrackName(path);
  const node = T.PropertyBinding.findNode(root, p.nodeName);
  if (!node) return false;
  const obj = p.objectName === "material" ? node.material : p.objectName ? null : node;
  return !!obj && !Array.isArray(obj) && p.propertyName in obj;
}

function tracksFor(T, anim, target, times, values) {
  const path = `${target}.${PATHS[anim.property] ?? anim.property}`;
  if (anim.property === "visibility") return [new T.BooleanKeyframeTrack(path, times, values.map((v) => v > 0))];
  if (anim.property === "material.transparencyMode") {
    return [
      new T.BooleanKeyframeTrack(path, times, values.map((v) => v > 0)),
      new T.BooleanKeyframeTrack(`${target}.material.depthWrite`, times, values.map((v) => !(v > 0))),
    ];
  }
  if (anim.property === "material.glitterScale") return [];
  if (anim.property === "rotation") {
    const e = new T.Euler(), q = new T.Quaternion(), out = [];
    for (let i = 0; i < values.length; i += 3) {
      e.set(values[i], values[i + 1], values[i + 2]);
      q.setFromEuler(e);
      out.push(q.x, q.y, q.z, q.w);
    }
    return [new T.QuaternionKeyframeTrack(`${target}.quaternion`, times, out)];
  }
  if (anim.dataType === DATA.VECTOR) return [new T.VectorKeyframeTrack(path, times, values)];
  if (anim.dataType === DATA.COLOR) return [new T.ColorKeyframeTrack(path, times, values)];
  return [new T.NumberKeyframeTrack(path, times, values)];
}

const unmapped = new Set();
// One animation group as a clip. `value`: the die's result as DDB counts it, for groups whose keys
// are picked per value (metadata.uvOffsets: LEGO's number tiles).
function groupClip(T, setId, root, name, group, type, value) {
  const tracks = [];
  for (const ta of group.targetedAnimations ?? []) {
    const anim = { ...ta.animation };
    const target = resolveTarget(setId, root, ta.targetId, anim.property, T.PropertyBinding);
    if (!target || !anim.keys?.length) continue;
    if (group.metadata?.uvOffsets && value !== undefined) {
      let i = value;
      if (type === "d100") i = value ? value / 10 : 0;
      else if (type === "d10" && value === 10) i = 0;
      const uv = group.metadata.uvOffsets[i];
      if (uv && anim.property.includes("uOffset")) anim.keys = [{ frame: 0, values: [uv[0]] }];
      else if (uv && anim.property.includes("vOffset")) anim.keys = [{ frame: 0, values: [uv[1]] }];
    }
    const fps = anim.framePerSecond || 30;
    const times = anim.keys.map((k) => k.frame / fps);
    const values = anim.keys.flatMap((k) =>
      keyValues(k).map((v) => (v === "randomRotation" ? Math.random() * Math.PI * 2 : v)),
    );
    if (!values.length) continue; // per-value keys before the value is known
    for (const t of tracksFor(T, anim, target, times, values)) {
      if (resolvable(T, root, t.name)) tracks.push(t);
      else if (!unmapped.has(t.name)) {
        unmapped.add(t.name);
        log.debug(`sibling animation track not applied: ${t.name}`);
      }
    }
  }
  return new T.AnimationClip(name, group.to ? group.to / 30 : -1, tracks);
}


// --- per die -------------------------------------------------------------------------------------

/** Starts loading a die's sibling models (and the animation classes) ahead of its first roll. */
export function preloadSiblings(info) {
  if (!info.siblings?.length) return;
  // a warm-up only: failures are reported when the roll asks for the models again
  threeAnimation().catch(() => undefined);
  for (const spec of info.siblings) loadModel(spec.modelUrl).catch(() => undefined);
}

/**
 * Adds the die's sibling models (info.siblings) to a DSN die as it spawns. ctx: { info, bank, id
 * (DSN system id), setId, type, shape (the die's collider), chain(started, triggers, value),
 * unit (optional: model units to the die's group, DDB_TO_DSN_SCALE for a DDB die) }.
 * Triggers fired before the models are ready wait for them; what they start goes to ctx.chain.
 * `slot`: the die's own siblings, or another set's played on it as a special effect (sfx.mjs).
 *
 * Another renderer adds: three() (its three namespace, as a promise), loader (its GLTFLoader),
 * Physical (its MeshPhysicalMaterial), shaderHook (the materials' onBeforeCompile, called with the
 * material as this), finish(material, info, spec) (last changes to each base material),
 * layers(mesh) (the camera layers each mesh is drawn on; every one by default), and
 * frame(dicemesh) -> { offset (Vector3), turn (Quaternion), unit }: where the die's model sits in
 * the die, as point in die = unit * turn * model point + offset, the die's own scale included
 * (ctx.shape and ctx.unit are then unused), or null while that is not known.
 */
export function attachSiblings(dicemesh, ctx, slot = OWN) {
  const specs = ctx.info.siblings ?? [];
  if (!specs.length || dicemesh.userData[slot]) return;
  const state = { ctx, slot, list: [], queue: [], ready: false, settled: false, ticking: false, value: undefined };
  dicemesh.userData[slot] = state;
  (async () => {
    const T = await (ctx.three?.() ?? threeAnimation());
    const built = await Promise.all(specs.map((spec) => buildSibling(T, dicemesh, ctx, spec).catch((err) => {
      log.warn(`sibling ${spec.name} not shown`, err);
      return null;
    })));
    if (dicemesh.userData[slot] !== state) return; // removed meanwhile
    state.T = T;
    state.list = built.filter(Boolean);
    for (const s of state.list) follow(dicemesh, s);
    for (const s of state.list) scaleAttenuation(s.object);
    state.ready = true;
    ensureTick(dicemesh, state);
    for (const [triggers, value] of state.queue.splice(0)) {
      ctx.chain?.(fireSiblingTriggers(dicemesh, triggers, value, slot), triggers, value);
    }
  })().catch((err) => log.warn("siblings not shown", err));
}

const ALPHA_CHANNEL = `#ifdef USE_ALPHAMAP
  diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).a;
#endif`;

// Base materials per system, sibling and glTF material: built once, copied per die.
const baseMaterials = new Map();
function siblingMaterial(ctx, spec, gltfMaterial, dsnHook) {
  const key = `${ctx.id}|${spec.name}|${gltfMaterial.uuid}`;
  if (!baseMaterials.has(key)) {
    const name = gltfMaterial.name === "" ? "default" : gltfMaterial.name;
    const info = spec.materials.get(name) ?? null;
    const m = physicalFor(gltfMaterial.clone(), info, ctx.Physical);
    applyDdbMaterial(m, info, ctx.bank);
    // The patch's model scale (material.mjs ddbModelScale) defaults to a DSN die's, whose
    // geometry is scaled to DSN's units; a sibling's geometry is in DDB's model units.
    if (m.userData.ddb && !m.userData.ddb.modelScale) m.userData.ddb.modelScale = { value: 1 };
    m.userData.diceType = ctx.type;
    m.userData.system = ctx.id;
    // DSN's shader hook (or the renderer's), which runs ours (patchShader). DDB reads a sibling's
    // opacity texture from its alpha channel (a die's from green, three's default): changed
    // first, so DSN's shader hash (its program cache key) includes it.
    const hook = ctx.shaderHook ?? dsnHook;
    m.onBeforeCompile = function (shader, renderer) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <alphamap_fragment>", ALPHA_CHANNEL);
      hook?.call(this, shader, renderer);
    };
    ctx.finish?.(m, info, spec);
    baseMaterials.set(key, { material: m, info });
  }
  const base = baseMaterials.get(key);
  return { material: cloneMaterial(base.material), info: base.info };
}

/** A sibling's model with this die's copies of its materials (ctx as attachSiblings'). */
async function siblingObject(dicemesh, ctx, spec) {
  const model = await loadModel(spec.modelUrl, await ctx.loader);
  const object = cloneScene(model.scene);
  object.name = `ddbSibling:${spec.name}`;
  // DSN's shader hook, taken from the die's own material.
  let dsnHook = null;
  if (!ctx.shaderHook) {
    dicemesh?.traverse((o) => {
      if (!dsnHook && o.isMesh && o.material?.onBeforeCompile) dsnHook = o.material.onBeforeCompile;
    });
  }
  const own = new Map(); // glTF material -> this die's copy
  object.traverse((o) => {
    if (!o.isMesh) return;
    if (!own.has(o.material)) own.set(o.material, siblingMaterial(ctx, spec, o.material, dsnHook));
    const { material, info } = own.get(o.material);
    o.material = material;
    o.castShadow = !info?.disableShadow && info?.props?.alpha !== 0;
    if (ctx.layers) ctx.layers(o);
    else o.layers.enableAll();
    o.frustumCulled = false; // skinned and animated: the rest-pose bounds do not hold
  });
  return { model, object, own };
}

/**
 * The sibling models of a die with their materials, built ahead for a renderer that compiles
 * programs before the throw (Polyhedron's polyhedron.prepareDice). ctx: as attachSiblings'.
 */
export function prepareSiblings(ctx) {
  return Promise.all((ctx.info.siblings ?? []).map((spec) => siblingObject(null, ctx, spec).then((s) => s.object)));
}

async function buildSibling(T, dicemesh, ctx, spec) {
  const { model, object, own } = await siblingObject(dicemesh, ctx, spec);
  // Texture offsets DDB animates (material.mapOffset[x] ...): own vectors, copied onto this
  // material's own texture copies as they change (textures are shared and arrive later).
  const offsets = [];
  for (const { material } of own.values()) {
    for (const map of ["map", "alphaMap", "emissiveMap"]) {
      material[`${map}Offset`] = new T.Vector2();
      offsets.push({ material, map, offset: material[`${map}Offset`], copy: null });
    }
  }
  // The die's model frame (model-prep.mjs: turned by meshRotation, centred by meshOffset,
  // scaled to DSN units). DSN sizes the die with the group it puts it in, which the sibling
  // joins (siblings.mjs follow).
  const shape = ctx.shape ?? {};
  const unit = ctx.unit ?? DDB_TO_DSN_SCALE;
  const offset = new T.Vector3(...(shape.meshOffset ?? [0, 0, 0])).multiplyScalar(unit);
  const turn = shape.meshRotation ? new T.Quaternion(...shape.meshRotation) : new T.Quaternion();
  const dsnFrame = { offset, turn, unit };
  const frame = ctx.frame ?? (() => dsnFrame);
  // The user's size for effect models (scaled about the die's centre); not for models that are
  // part of every roll's result (LEGO tiles, the cards, Spelljammer's d20 ships).
  const size = everyRoll(spec) ? 1 : effectModelScale();

  // Animations: the manifest's groups (fetched once, merged with DDB's tray overrides) and the
  // glTF clips, by name (a glTF clip wins over a group of the same name, as in DDB).
  const groups = new Map();
  for (const a of expandAll(spec.animations)) {
    if (a.url && !groups.has(a.name)) {
      const g = (await loadAnimationGroup(a.url))[0];
      if (g) groups.set(a.name, a.override ? deepMerge({}, g, a.override) : g);
    }
  }
  const mixer = new T.AnimationMixer(object);
  return {
    spec, object, mixer, groups, clips: model.clips, actions: new Map(), offsets, frame, size,
    lastTrigger: undefined, angle: Math.random() * Math.PI * 2, q: new T.Quaternion(),
  };
}

const expandAll = (list) => (list ?? []).flatMap((a) => (a.choices ? a.choices.flat() : [a]));

// A model shown on every roll (rollComplete), rather than on a crit, fumble or removal.
const everyRoll = (spec) => expandAll(spec.animations).some((a) => a.trigger === "rollComplete");
function effectModelScale() {
  try {
    const k = Number(getSetting("effectModelScale"));
    return k > 0 ? k : 1;
  } catch {
    return 1;
  }
}

// The action for an animation name, built when first used (and again for a per-value group once
// the value is known).
function actionFor(T, state, sib, name, value) {
  const group = sib.groups.get(name);
  const perValue = !!group?.metadata?.uvOffsets;
  const key = perValue ? `${name}|${value}` : name;
  if (sib.actions.has(key)) return sib.actions.get(key);
  let clip = sib.clips.find((c) => c.name === name) ?? null;
  if (!clip && group) clip = groupClip(T, state.ctx.setId, sib.object, name, group, state.ctx.type, value);
  const action = clip?.tracks.length ? sib.mixer.clipAction(clip) : null;
  sib.actions.set(key, action);
  return action;
}

/**
 * Fires DDB triggers on a die's siblings. `value` is the die's result (DSN's count). Every
 * animation started fires its own name as a trigger in turn (returned, for the die's own effects).
 */
export function fireSiblingTriggers(dicemesh, triggers, value, slot = OWN) {
  const state = dicemesh?.userData?.[slot];
  if (!state) return [];
  if (value !== undefined) state.value = value;
  if (!state.ready) {
    state.queue.push([triggers, value]);
    return [];
  }
  const T = state.T;
  const v = state.value === undefined ? undefined : ddbValue(state.ctx.type, state.value);
  const started = [];
  for (const trigger of triggers) {
    for (const sib of state.list) {
      if (trigger === "collision" || trigger === sib.lastTrigger) continue; // DDB handles a trigger once in a row
      sib.lastTrigger = trigger;
      for (const s of sib.spec.sounds) {
        if (
          s.trigger === trigger &&
          s.url &&
          !state.ctx.info.sounds.some((d) => d.trigger === trigger && d.url === s.url)
        ) {
          playSound(s.url);
        }
      }
      for (const a of expandAnimations(sib.spec.animations)) {
        const hit = a.trigger === trigger || a.stop.includes(trigger);
        if (!hit || (a.value !== undefined && a.value !== v)) continue;
        const action = actionFor(T, state, sib, a.name, v);
        started.push(a.name);
        if (!action) continue;
        if (a.stop.includes(trigger)) {
          action.stop();
          continue;
        }
        action.clampWhenFinished = true;
        action.reset().setLoop(a.loop ? T.LoopRepeat : T.LoopOnce, a.loop ? Infinity : 1).play();
      }
    }
  }
  if (started.length) ensureTick(dicemesh, state);
  return started;
}

/**
 * Seconds until the die's sibling animations are done (looping ones aside): 0 when none run,
 * Infinity while the models still load with triggers waiting (not known yet).
 */
export function siblingTimeLeft(dicemesh) {
  let left = 0;
  for (const slot of [OWN, SFX]) {
    const state = dicemesh?.userData?.[slot];
    if (!state) continue;
    if (!state.ready) {
      if (state.queue.length) return Infinity;
      continue;
    }
    for (const sib of state.list) {
      for (const a of sib.actions.values()) {
        if (!a?.isRunning() || a.loop === state.T.LoopRepeat) continue;
        left = Math.max(left, (a.getClip().duration - a.time) / (Math.abs(a.getEffectiveTimeScale()) || 1));
      }
    }
  }
  return left;
}

/** Removes sibling models a special effect put on the die (sfx.mjs), or its own (slot). */
export function detachSiblings(dicemesh, slot = SFX) {
  const state = dicemesh?.userData?.[slot];
  if (!state) return;
  delete dicemesh.userData[slot];
  for (const s of state.list) detach(s.object);
}

/** Marks the die as settled: its siblings stop updating once their animations are done. */
export function settleSiblings(dicemesh, slot = OWN) {
  const state = dicemesh?.userData?.[slot];
  if (state) state.settled = true;
}

// A sibling sits next to the die in DSN's group for it, not inside the die: DDB animates the die
// away (scaled to nothing, faded) to swap the sibling in. It follows the die's place and turn, or
// stays world-upright (billboardMode 2).
const UP = { x: 0, y: 1, z: 0 };
function follow(dicemesh, s) {
  const parent = dicemesh.parent;
  if (!parent) return false;
  if (s.object.parent !== parent) parent.add(s.object);
  const f = s.frame(dicemesh);
  if (!f) return true; // the renderer's frame is not known yet: left where it was
  s.object.scale.setScalar(f.unit * s.size);
  s.object.position.copy(f.offset).applyQuaternion(dicemesh.quaternion).add(dicemesh.position);
  if (s.spec.billboard) {
    parent.updateWorldMatrix(true, false);
    parent.getWorldQuaternion(s.q);
    s.object.quaternion.set(-s.q.x, -s.q.y, -s.q.z, s.q.w);
    if (s.spec.randomRotation) s.object.rotateOnAxis(UP, s.angle);
  } else s.object.quaternion.copy(dicemesh.quaternion).multiply(f.turn);
  return true;
}

/**
 * Puts a die's sibling models where the die is now, world matrices included: for a renderer
 * that calls it between moving the dice and drawing them (Polyhedron, polyhedron-effects.mjs),
 * so the models do not trail the die by a frame.
 */
export function followSiblings(dicemesh, slot = OWN) {
  const state = dicemesh?.userData?.[slot];
  if (!state?.ready) return;
  for (const s of state.list) if (follow(dicemesh, s)) s.object.updateMatrixWorld(true);
}

// Per frame while the die moves or a sibling animates: the mixers, the sibling's place and the
// animated texture offsets.
function ensureTick(dicemesh, state) {
  if (state.ticking) return;
  state.ticking = true;
  addTick(dicemesh, (dt) => {
    if (dicemesh.userData[state.slot] !== state) {
      state.ticking = false;
      return false;
    }
    let running = false;
    for (const s of state.list) {
      if (!follow(dicemesh, s)) {
        // DSN removed the die
        detach(s.object);
        continue;
      }
      s.mixer.update(dt);
      if (!running) {
        for (const a of s.actions.values()) {
          if (a?.isRunning()) {
            running = true;
            break;
          }
        }
      }
      for (const o of s.offsets) {
        const tex = o.material[o.map];
        if (!tex || (o.offset.x === 0 && o.offset.y === 0 && !o.copy)) continue;
        if (o.copy !== tex) {
          o.copy = tex.clone();
          o.material[o.map] = o.copy;
        }
        o.copy.offset.copy(o.offset);
      }
    }
    if (state.settled && !running) {
      state.ticking = false;
      return false;
    }
    return true;
  });
}
