// Prepares a loaded DDB model (GLTFLoader result scene) so DSN can use it as a die, matching the
// collider derived for it (derive/). Used by the module (diceSoNiceModelLoaded) and the
// offline preview harness, so the two cannot drift.
//
// - DSN uses scene.children[0] as the die. Some DDB scenes have several roots (Mists of Ravenloft:
//   marble shell + die; Arcane Mastery: font, runes, base, marble; Gift-Wrapped: a light and a
//   camera first): they are gathered under one group.
// - Skinned meshes (Mythic, Modron, the Treasure Hoard mimic...) become plain meshes with their
//   rest-pose skinning applied to the vertices, per the glTF spec (some only get their real size
//   from the joints). DSN rotates and scales the die itself; DDB's rig animations play on an
//   animated copy of the model (`rig` below, die-clips.mjs).
// - Colliders marked `baked` (every glb, every multi-part model) have all node transforms baked
//   into the geometry (DSN overwrites the die's rotation and scales a container). The .gltf
//   template (not baked) only has its node translation dropped (D8 has [0.03, 0, 0]).
// - Then the geometry is centred like the collider (meshOffset) and scaled to DSN model units.

// Result poses: some dice show their result with a rig animation (Dice of Vecna's eye d20 turns up
// with the rolled number in its pupil, one glTF clip per value, `rollComplete` with a `value`).
// Rigs are baked here, so each such clip's end pose is baked too, into its own geometry, and
// swapped in when the die settles (applyResultPose). Kept by source geometry, which DSN's per-die
// clones share (Object3D.clone would JSON-copy userData).
const POSES = new WeakMap(); // geometry -> Map value -> posed geometry

/** Swaps every posed mesh of a settled die to the given value's pose (if the model has one). */
export function applyResultPose(dicemesh, value) {
  dicemesh.traverse((o) => {
    if (!o.isMesh) return;
    const base = o.userData.ddbPoseBase ?? o.geometry;
    const poses = POSES.get(base);
    if (!poses) return;
    o.userData.ddbPoseBase = base;
    o.geometry = poses.get(value) ?? base;
  });
}

// Value of a three KeyframeTrack at keyframe k. glTF CUBICSPLINE tracks keep [in-tangent, value,
// out-tangent] per keyframe (three's GLTFLoader leaves them so), so the value is the middle one.
function keyValue(t, k, n) {
  const stride = t.values.length === t.times.length * 3 * n ? 3 * n : n;
  const at = k * stride + (stride === n ? 0 : n);
  return Array.from(t.values.slice(at, at + n));
}

// One keyframe (first or last) of each node track in a three AnimationClip:
// nodeName -> { position, quaternion, scale }.
function clipPose(clip, which) {
  const pose = new Map();
  for (const t of clip.tracks) {
    const m = (/^(.*)\.(position|quaternion|scale)$/).exec(t.name);
    if (!m) continue;
    const n = m[2] === "quaternion" ? 4 : 3;
    if (!pose.has(m[1])) pose.set(m[1], {});
    pose.get(m[1])[m[2]] = keyValue(t, which === "first" ? 0 : t.times.length - 1, n);
  }
  return pose;
}
const clipEndPose = (clip) => clipPose(clip, "last");

// `hidden`: glTF material names whose meshes are effect geometry, not shown (dieInfo().hiddenMaterials).
// `resultClips`: Map value -> three AnimationClip whose end pose shows that value (see above).
const clipStartPose = (clip) => clipPose(clip, "first");

// three's SkeletonUtils.clone: a scene copy whose skinned meshes use the copy's bones.
export function cloneScene(source) {
  const clone = source.clone();
  const toClone = new Map();
  const walk = (a, b) => {
    toClone.set(a, b);
    for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]);
  };
  walk(source, clone);
  source.traverse((src) => {
    if (!src.isSkinnedMesh) return;
    const copy = toClone.get(src);
    copy.skeleton = src.skeleton.clone();
    copy.bindMatrix.copy(src.bindMatrix);
    copy.skeleton.bones = src.skeleton.bones.map((b) => toClone.get(b) ?? b);
    copy.bind(copy.skeleton, copy.bindMatrix);
  });
  return clone;
}

// `restPose`: a three AnimationClip whose first frame is the die's resting look (dieInfo().restClip).
// `rig`: also keep an animated copy of the model for the die's own glTF clips (die-clips.mjs):
// the scene as loaded, rest pose applied, with its own geometry. Its meshes and the die's carry
// the same `userData.ddbPart` (glTF mesh order). Skinned meshes are bound as the glTF spec has it
// (the skinned node's own transform ignored, as baked below). Returned as `rig`, with `frame`
// (Matrix4 array): the die's model frame (turn, centring, scale) to put the copy in.
export function prepareModel(
  scene,
  shape,
  scale,
  hidden = [],
  resultClips = null,
  restPose = null,
  { rig: keepRig = false } = {},
) {
  if (restPose) {
    for (const [name, t] of clipStartPose(restPose)) {
      const o = scene.getObjectByName(name);
      if (!o) continue;
      if (t.position) o.position.fromArray(t.position);
      if (t.quaternion) o.quaternion.fromArray(t.quaternion);
      if (t.scale) o.scale.fromArray(t.scale);
    }
    scene.updateMatrixWorld(true);
  }
  let rig = null;
  if (keepRig) {
    let part = 0;
    scene.traverse((o) => {
      if (o.isMesh) o.userData.ddbPart = part++;
    });
    rig = cloneScene(scene);
    const extras = [];
    rig.traverse((o) => {
      if (o.isLight || o.isCamera) extras.push(o);
    }); // Gift-Wrapped's
    for (const o of extras) o.removeFromParent();
    rig.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry = o.geometry.clone(); // the die's are baked in place below
      if (o.isSkinnedMesh) {
        o.bindMatrix.identity();
        o.bindMatrixInverse.identity();
      }
    });
  }
  // three classes from the objects we have (DSN does not export three).
  const Object3D = Object.getPrototypeOf(scene.constructor.prototype).constructor;
  if (scene.children.length > 1) {
    const group = new Object3D();
    group.name = "ddbRoot";
    for (const child of [...scene.children]) group.add(child);
    scene.add(group);
  }
  const root = scene.children[0];

  const skinned = [];
  root.traverse((o) => o.isSkinnedMesh && skinned.push(o));
  if (skinned.length) scene.updateMatrixWorld(true);
  // Skinned geometry baked for the current bone pose, in the mesh's parent space.
  const bakeSkin = (s) => {
    const geometry = s.geometry.clone();
    const pos = geometry.attributes.position,
      nrm = geometry.attributes.normal;
    const si = geometry.attributes.skinIndex,
      sw = geometry.attributes.skinWeight;
    const Matrix4 = s.matrixWorld.constructor,
      Vector3 = s.position.constructor;
    const { bones, boneInverses } = s.skeleton;
    const boneMats = bones.map((b, i) => new Matrix4().multiplyMatrices(b.matrixWorld, boneInverses[i]));
    const toParent = new Matrix4().copy(s.parent.matrixWorld).invert();
    const m = new Matrix4(),
      acc = new Matrix4(),
      p = new Vector3(),
      q = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      acc.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (!w) continue;
        const e = boneMats[si.getComponent(i, k)].elements;
        for (let j = 0; j < 16; j++) acc.elements[j] += w * e[j];
      }
      m.multiplyMatrices(toParent, acc);
      p.fromBufferAttribute(pos, i).applyMatrix4(m);
      pos.setXYZ(i, p.x, p.y, p.z);
      if (nrm) {
        q.fromBufferAttribute(nrm, i).transformDirection(m);
        nrm.setXYZ(i, q.x, q.y, q.z);
      }
    }
    geometry.deleteAttribute("skinIndex");
    geometry.deleteAttribute("skinWeight");
    return geometry;
  };

  // Result poses first (bones moved to each clip's end, then put back).
  const posed = new Map(); // skinned mesh -> Map value -> geometry
  if (resultClips?.size && skinned.length) {
    const bones = new Map();
    for (const s of skinned) for (const b of s.skeleton.bones) bones.set(b.name, b);
    const rest = new Map([...bones].map(([n, b]) => [n, [b.position.clone(), b.quaternion.clone(), b.scale.clone()]]));
    for (const [value, clip] of resultClips) {
      for (const [name, t] of clipEndPose(clip)) {
        const b = bones.get(name);
        if (!b) continue;
        if (t.position) b.position.fromArray(t.position);
        if (t.quaternion) b.quaternion.fromArray(t.quaternion);
        if (t.scale) b.scale.fromArray(t.scale);
      }
      scene.updateMatrixWorld(true);
      for (const s of skinned) {
        if (!posed.has(s)) posed.set(s, new Map());
        posed.get(s).set(value, bakeSkin(s));
      }
      for (const [n, [p, q, sc]] of rest) {
        const b = bones.get(n);
        b.position.copy(p);
        b.quaternion.copy(q);
        b.scale.copy(sc);
      }
    }
    scene.updateMatrixWorld(true);
  }

  for (const s of skinned) {
    const Mesh = Object.getPrototypeOf(s.constructor.prototype).constructor;
    // Rest pose per the glTF spec (as DDB's engine draws it): world = sum_j w_j (bone_j world *
    // inverse bind_j) * v, the mesh node's own transform ignored. three's own skinning keeps that
    // transform (Modron's is x0.01), so it is done here, then expressed in the parent's space.
    const geometry = bakeSkin(s);
    const mesh = new Mesh(geometry, s.material);
    if (posed.has(s)) mesh.userData.ddbPoses = posed.get(s); // finished below, then moved to POSES
    mesh.name = s.name;
    if (s.userData.ddbPart !== undefined) mesh.userData.ddbPart = s.userData.ddbPart;
    // Already in the parent's space: identity transform.
    mesh.castShadow = s.castShadow;
    mesh.layers.mask = s.layers.mask;
    s.parent.add(mesh);
    s.parent.remove(s);
  }

  const meshes = [];
  const seen = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (seen.has(o.geometry)) o.geometry = o.geometry.clone(); // one glTF mesh on two nodes: bake each
    seen.add(o.geometry);
    if (hidden.includes(o.material?.name)) o.visible = false;
    meshes.push(o);
  });
  // Every geometry of a mesh (its own and its result poses) gets the same transforms.
  const geomsOf = (m) => [m.geometry, ...(m.userData.ddbPoses?.values() ?? [])];
  // Each geometry keeps what was baked into it (node transform, turn, centring, scale) as
  // userData.ddbBake: DDB's hand-written shaders work on the glTF's own vertex positions
  // (material.mjs, Sanguine's pumping core, Rime's mist).
  const bakes = new Map(meshes.map((m) => [m, m.matrixWorld.clone().identity()]));
  if (shape?.baked) {
    root.updateMatrixWorld(true); // scene is identity, so matrixWorld = transform under the scene
    for (const m of meshes) for (const g of geomsOf(m)) g.applyMatrix4(m.matrixWorld);
    for (const m of meshes) bakes.get(m).copy(m.matrixWorld);
    root.traverse((o) => {
      o.position.set(0, 0, 0);
      o.quaternion.identity();
      o.scale.set(1, 1, 1);
    });
  } else root.position.set(0, 0, 0);
  // Derived colliders: the small turn from the model onto the template's orientation, then centre.
  const turn = shape?.meshRotation && root.quaternion.clone().set(...shape.meshRotation);
  const frame = root.matrix.clone().identity(),
    step = frame.clone();
  if (turn) frame.premultiply(step.makeRotationFromQuaternion(turn));
  if (shape?.meshOffset) frame.premultiply(step.makeTranslation(...shape.meshOffset));
  frame.premultiply(step.makeScale(scale, scale, scale));
  for (const m of meshes) {
    const bake = bakes.get(m),
      step = bake.clone();
    if (turn) bake.premultiply(step.makeRotationFromQuaternion(turn));
    if (shape?.meshOffset) bake.premultiply(step.makeTranslation(...shape.meshOffset));
    bake.premultiply(step.makeScale(scale, scale, scale));
    for (const g of geomsOf(m)) {
      if (turn) g.applyQuaternion(turn);
      if (shape?.meshOffset) g.translate(...shape.meshOffset);
      g.scale(scale, scale, scale);
      g.computeBoundingSphere();
      g.userData.ddbBake = bake.toArray();
      if (turn) g.userData.ddbTurn = turn.toArray();
    }
    if (m.userData.ddbPoses) {
      POSES.set(m.geometry, m.userData.ddbPoses);
      delete m.userData.ddbPoses;
    }
  }
  return { root, meshes, rig, frame: frame.toArray() };
}
