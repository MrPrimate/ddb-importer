// Rest-pose skinning baked into a glTF's geometry, as plain data (no three.js): the export to
// Polyhedron (polyhedron-format.mjs) uses it, since Polyhedron draws a model static and bakes
// skins its own way, which leaves some of DDB's skinned parts at their bind size. The Dice of
// Planar Summoning d20 carries six crit creatures shrunk to nothing by their root joints; baked
// by Polyhedron, the Astral Dreadnought and the summoning portal stood on every roll at full size.
//
// Per the glTF spec a skinned vertex lands at sum_j w_j * (joint_j world * inverse bind_j) * v,
// the skinned node's own transform ignored (model-prep.mjs bakes Dice So Nice's dice the same
// way). The result is written back in the node's own space, so the node keeps its transform and
// becomes a plain mesh node. Matrices are glTF's: 16 numbers, column major.

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
// componentType -> [DataView getter, bytes, largest value (for normalized integers)]
const READERS = {
  5121: ["getUint8", 1, 255],
  5123: ["getUint16", 2, 65535],
  5125: ["getUint32", 4, 1],
  5126: ["getFloat32", 4, 1],
};

function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

/** The inverse of a 4x4 matrix, or null when it has none (a zero scale). */
export function invert(m) {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det || !Number.isFinite(det)) return null;
  const k = 1 / det;
  return [
    (a11 * b11 - a12 * b10 + a13 * b09) * k,
    (a02 * b10 - a01 * b11 - a03 * b09) * k,
    (a31 * b05 - a32 * b04 + a33 * b03) * k,
    (a22 * b04 - a21 * b05 - a23 * b03) * k,
    (a12 * b08 - a10 * b11 - a13 * b07) * k,
    (a00 * b11 - a02 * b08 + a03 * b07) * k,
    (a32 * b02 - a30 * b05 - a33 * b01) * k,
    (a20 * b05 - a22 * b02 + a23 * b01) * k,
    (a10 * b10 - a11 * b08 + a13 * b06) * k,
    (a01 * b08 - a00 * b10 - a03 * b06) * k,
    (a30 * b04 - a31 * b02 + a33 * b00) * k,
    (a21 * b02 - a20 * b04 - a23 * b00) * k,
    (a11 * b07 - a10 * b09 - a12 * b06) * k,
    (a00 * b09 - a01 * b07 + a02 * b06) * k,
    (a31 * b01 - a30 * b03 - a32 * b00) * k,
    (a20 * b03 - a21 * b01 + a22 * b00) * k,
  ];
}

/** A glTF node's local matrix: its `matrix`, or translation x rotation x scale. */
export function nodeMatrix(node) {
  if (Array.isArray(node?.matrix) && node.matrix.length === 16) return [...node.matrix];
  const [tx, ty, tz] = node?.translation ?? [0, 0, 0];
  const [x, y, z, w] = node?.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node?.scale ?? [1, 1, 1];
  const xx = x * x, yy = y * y, zz = z * z, xy = x * y, xz = x * z, yz = y * z, wx = w * x, wy = w * y, wz = w * z;
  return [
    (1 - 2 * (yy + zz)) * sx, 2 * (xy + wz) * sx, 2 * (xz - wy) * sx, 0,
    2 * (xy - wz) * sy, (1 - 2 * (xx + zz)) * sy, 2 * (yz + wx) * sy, 0,
    2 * (xz + wy) * sz, 2 * (yz - wx) * sz, (1 - 2 * (xx + yy)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

/** Every node's world matrix (parents first), by node index. */
function worldMatrices(json) {
  const nodes = json.nodes ?? [];
  const parent = new Array(nodes.length).fill(-1);
  nodes.forEach((n, i) => {
    for (const c of n.children ?? []) parent[c] = i;
  });
  const world = new Array(nodes.length);
  const resolve = (i) => {
    if (world[i]) return world[i];
    const local = nodeMatrix(nodes[i]);
    world[i] = parent[i] < 0 ? local : multiply(resolve(parent[i]), local);
    return world[i];
  };
  nodes.forEach((_, i) => resolve(i));
  return world;
}

/** An accessor's values as arrays of numbers (normalized integers as 0..1), or null if unreadable. */
function readAccessor(json, bin, index) {
  const acc = json.accessors?.[index];
  const view = json.bufferViews?.[acc?.bufferView];
  const reader = READERS[acc?.componentType];
  const n = COMPONENTS[acc?.type];
  if (!acc || !view || !reader || !n || acc.sparse || (view.buffer ?? 0) !== 0 || !bin) return null;
  const [get, bytes, max] = reader;
  const data = new DataView(bin);
  const stride = view.byteStride || bytes * n;
  const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const scale = acc.normalized ? 1 / max : 1;
  const out = new Array(acc.count);
  for (let i = 0; i < acc.count; i++) {
    const v = new Array(n);
    for (let k = 0; k < n; k++) v[k] = data[get](start + i * stride + k * bytes, true) * scale;
    out[i] = v;
  }
  return out;
}

const transformPoint = (m, [x, y, z]) => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
// A direction through the matrix's 3x3 part, normalized (three's transformDirection).
function transformDirection(m, [x, y, z]) {
  const v = [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
  const len = Math.hypot(...v) || 1;
  return v.map((c) => c / len);
}

/**
 * A copy of json and bin with every skinned node's geometry baked at the rest pose (see the
 * header): POSITION and NORMAL (and TANGENT's direction) rewritten in new float accessors
 * appended to bin, the joint and weight attributes, the nodes' skins and the skins removed.
 * Nodes whose data cannot be read (sparse accessors, external buffers, a node transform with no
 * inverse) are left as they were. Returns { json, bin, baked (number of nodes baked) }.
 */
export function bakeSkins(json, bin) {
  if (!json.skins?.length || !bin) return { json, bin, baked: 0 };
  const out = structuredClone(json);
  const world = worldMatrices(out);
  const chunks = [];
  let length = bin.byteLength;
  // Appends floats to the binary chunk; returns the new accessor's index.
  const addAccessor = (values, type, withBounds) => {
    const n = COMPONENTS[type];
    const pad = (4 - (length % 4)) % 4;
    if (pad) chunks.push(new Uint8Array(pad));
    length += pad;
    const floats = new Float32Array(values.length * n);
    values.forEach((v, i) => floats.set(v, i * n));
    chunks.push(new Uint8Array(floats.buffer));
    out.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: floats.byteLength, target: 34962 });
    length += floats.byteLength;
    const accessor = { bufferView: out.bufferViews.length - 1, componentType: 5126, count: values.length, type };
    // The bounds of the stored (single precision) values, as the spec wants them.
    if (withBounds) {
      accessor.min = [Infinity, Infinity, Infinity];
      accessor.max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < floats.length; i++) {
        const k = i % n;
        if (k > 2) continue;
        accessor.min[k] = Math.min(accessor.min[k], floats[i]);
        accessor.max[k] = Math.max(accessor.max[k], floats[i]);
      }
    }
    out.accessors.push(accessor);
    return out.accessors.length - 1;
  };

  // Meshes drawn by more than one node: each skinned node bakes its own copy.
  const uses = new Map();
  for (const n of out.nodes) if (n.mesh !== undefined) uses.set(n.mesh, (uses.get(n.mesh) ?? 0) + 1);
  let baked = 0;
  for (const [index, node] of out.nodes.entries()) {
    const skin = out.skins[node.skin];
    if (node.mesh === undefined || !skin) continue;
    const toNode = invert(world[index]);
    const ibms = skin.inverseBindMatrices === undefined ? null : readAccessor(out, bin, skin.inverseBindMatrices);
    if (!toNode || (skin.inverseBindMatrices !== undefined && !ibms)) continue;
    const jointMats = skin.joints.map((j, i) => multiply(world[j], ibms?.[i] ?? IDENTITY));
    // Baked on a copy of the primitives, kept only if every one of them bakes.
    const primitives = structuredClone(out.meshes[node.mesh].primitives ?? []);
    const done = new Map(); // attribute and accessor -> baked accessor, for ones primitives share
    const bakePrimitive = (prim) => {
      const a = prim.attributes ?? {};
      const position = readAccessor(out, bin, a.POSITION);
      const joints = readAccessor(out, bin, a.JOINTS_0);
      const weights = readAccessor(out, bin, a.WEIGHTS_0);
      if (!position || !joints || !weights) return false;
      // Each vertex's matrix, then into the node's space.
      const vertexMats = position.map((_, i) => {
        const m = new Array(16).fill(0);
        for (let k = 0; k < 4; k++) {
          const w = weights[i][k];
          const jm = w && jointMats[joints[i][k]];
          if (!jm) continue;
          for (let e = 0; e < 16; e++) m[e] += w * jm[e];
        }
        return multiply(toNode, m);
      });
      const bakeAttribute = (key, fn, type, withBounds) => {
        if (a[key] === undefined) return true;
        // Two primitives can share an attribute but not their skinning.
        const cacheKey = `${key}:${a[key]}:${a.JOINTS_0}:${a.WEIGHTS_0}`;
        if (!done.has(cacheKey)) {
          const values = key === "POSITION" ? position : readAccessor(out, bin, a[key]);
          if (!values) return false;
          done.set(cacheKey, addAccessor(values.map((v, i) => fn(vertexMats[i], v)), type, withBounds));
        }
        a[key] = done.get(cacheKey);
        return true;
      };
      const baseOk = bakeAttribute("POSITION", transformPoint, "VEC3", true)
        && bakeAttribute("NORMAL", transformDirection, "VEC3", false)
        && bakeAttribute("TANGENT", (m, v) => [...transformDirection(m, v), v[3] ?? 1], "VEC4", false);
      if (!baseOk) return false;
      for (const key of Object.keys(a)) if ((/^(JOINTS|WEIGHTS)_\d+$/).test(key)) delete a[key];
      return true;
    };
    if (!primitives.every(bakePrimitive)) continue;
    if (uses.get(node.mesh) > 1) {
      uses.set(node.mesh, uses.get(node.mesh) - 1);
      out.meshes.push({ ...out.meshes[node.mesh], primitives });
      node.mesh = out.meshes.length - 1;
    } else {
      out.meshes[node.mesh].primitives = primitives;
    }
    delete node.skin;
    baked++;
  }
  if (!baked) return { json, bin, baked: 0 };
  if (out.nodes.every((n) => n.skin === undefined)) delete out.skins;
  const merged = new Uint8Array(length);
  merged.set(new Uint8Array(bin), 0);
  let at = bin.byteLength;
  for (const c of chunks) {
    merged.set(c, at);
    at += c.byteLength;
  }
  out.buffers[0] = { ...out.buffers[0], byteLength: length };
  return { json: out, bin: merged.buffer, baked };
}
