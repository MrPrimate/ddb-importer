// Generic collider derivation: one DDB die model in, one Dice So Nice collider out, with no
// per-set build step. Pure maths, no I/O: runs in Node (the prototype's collider tool) and in the
// browser (when a set is downloaded or first loaded).
//
// Why this works: every DDB die checked is the template die (the .gltf set
// every pack started from) in the template's orientation once node transforms are baked, within
// 4 degrees, and carries the template's numbers on the same faces. So:
//
//   1. orientation: the model's flat faces are clustered and matched to the template's face
//      normals; the small rotation between them is fitted and applied to the mesh (not the
//      collider), so the template collider, values and rotation table stay exact. d10s also get
//      their face slope fitted (the trapezohedron's symmetry group does not depend on it, so the
//      rotation table still holds). Bodies with no flat faces (twig cages, creatures) keep the
//      template orientation.
//   2. size and centre: each template face plane goes where the body ends along its normal; the
//      solid is centred by least squares and every plane set to the mean distance.
//   3. d4: corner caps at the model's real tip extent carry the values (DSN reads a custom d4 from
//      the top), as the template die's do.
//
// Input `parts`: [{ material, positions: Float32Array (xyz, node transforms and skinning baked),
// indices: Uint32Array | null }]. Which parts form the body is chosen here (bodyParts) from the
// manifest's hidden materials and the hints (derive/hints.json).
//
// Output (per die): { meshRotation [x,y,z,w], meshOffset [x,y,z], vertices, faces, faceValues,
// rotationCombinations, faceInfo, stats }. The runtime bakes the model, then rotates it by
// meshRotation, then translates it by meshOffset (model-prep.mjs), all in DDB model units.

import * as M from "./math.mjs";

export const DIE_FACES = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20, d100: 10 };
// Vertex count and sorted face sizes of each collider (d4: tetrahedron with corner caps).
const TOPOLOGY = {
  d4: { verts: 12, faces: "33336666" }, d6: { verts: 8, faces: "444444" }, d8: { verts: 6, faces: "33333333" },
  d10: { verts: 12, faces: "4444444444" }, d12: { verts: 20, faces: "555555555555" },
  d20: { verts: 12, faces: "33333333333333333333" }, d100: { verts: 12, faces: "4444444444" },
};
const deg = (r) => (r * 180) / Math.PI;
const rad = (d) => (d * Math.PI) / 180;
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, M.dot(M.norm(a), M.norm(b)))));

// Parts whose triangles and vertices define the die body.
//   hidden: glTF material names the manifest hides (effect meshes; dieInfo().hiddenMaterials)
//   hint.body: only these materials; hint.exclude: never these
export function bodyParts(parts, { hidden = [], hint = {} } = {}) {
  let body = parts.filter((p) => !hidden.includes(p.material));
  if (hint.body) body = parts.filter((p) => hint.body.includes(p.material));
  if (hint.exclude) body = body.filter((p) => !hint.exclude.includes(p.material));
  return body.length ? body : parts;
}

// Materials the collider ignores, from the manifest entry of one die: names that refer to shared
// definitions (Rime's icicles) and crit-only node materials are effect meshes. (Transparency is
// not a sign of an effect: glass bodies are transparent. Glow shells are hints.)
export function colliderHidden(entry) {
  return Object.entries(entry?.materials ?? {})
    .filter(([n, m]) => !m || typeof m !== "object" || (m.nodeJson && (/crit/i).test(n)))
    .map(([n]) => n);
}

// The glTF clip that sets a die's resting look: DDB starts a looping clip on rollBegin (an "idle"
// with no animation file of its own), and its first frame is how the die looks all through the
// roll. Dawn Incarnates' idle scales its glow sphere and light beams to 0 until the die is removed.
export function restClip(entry, resources = {}) {
  const flat = (entry?.animations ?? []).flat(2);
  const x = flat.find((a) => a?.triggerStart === "rollBegin" && a.loop && typeof a.definition === "string"
    && !resources.animations?.[a.definition] && !resources.animationClones?.[a.definition]);
  return x?.definition ?? null;
}

// ---------- template ----------

// The d10 trapezohedron axis: the outstanding eigenvector of sum n n^T (power iteration).
function trapezohedronAxis(normals) {
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const n of normals) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r][c] += n[r] * n[c];
  let a = M.norm(normals[0]);
  for (let i = 0; i < 200; i++) a = M.norm(M.matVec(S, a));
  return a;
}

// Template normals for a d10 with face elevation `e` (radians) about the template's own axis.
function withElevation(normals, axis, e) {
  return normals.map((n) => {
    const s = Math.sign(M.dot(n, axis));
    const h = M.norm(M.sub(n, M.scale(axis, M.dot(n, axis))));
    return M.add(M.scale(h, Math.cos(e)), M.scale(axis, s * Math.sin(e)));
  });
}

// ---------- 1. orientation ----------

// Planar clusters of the body's triangles (area-weighted normals, turned away from the centre:
// some meshes are wound inside-out).
function clusters(parts) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const { positions: p } of parts) {
    for (let i = 0; i < p.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], p[i + k]);
        hi[k] = Math.max(hi[k], p[i + k]);
      }
    }
  }
  const mid = M.scale(M.add(lo, hi), 0.5);
  const out = [];
  parts.forEach(({ positions: p, indices }, part) => {
    const count = indices ? indices.length : p.length / 3;
    const V = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
    for (let t = 0; t + 2 < count; t += 3) {
      const [a, b, c] = indices ? [indices[t], indices[t + 1], indices[t + 2]] : [t, t + 1, t + 2];
      const A = V(a), cr = M.cross(M.sub(V(b), A), M.sub(V(c), A));
      const area = M.len(cr) / 2;
      if (area < 1e-12) continue;
      const cen = M.scale(M.add(M.add(A, V(b)), V(c)), 1 / 3);
      let n = M.norm(cr);
      if (M.dot(n, M.sub(cen, mid)) < 0) n = M.scale(n, -1);
      let cl = out.find((q) => M.dot(q.n, n) > 0.985);
      if (!cl) out.push((cl = { nSum: [0, 0, 0], n, area: 0, byPart: new Map() }));
      cl.nSum = M.add(cl.nSum, M.scale(n, area));
      cl.n = M.norm(cl.nSum);
      cl.area += area;
      cl.byPart.set(part, (cl.byPart.get(part) ?? 0) + area);
    }
  });
  const total = out.reduce((s, c) => s + c.area, 0);
  return out.map((c) => ({ n: c.n, frac: c.area / total, byPart: c.byPart })).sort((a, b) => b.frac - a.frac);
}

// For each template normal, the biggest cluster within `tolDeg`. Null unless every template face
// has one and they are all real faces (no slivers next to big faces).
function matchFaces(cl, normals, tolDeg) {
  const picked = normals.map(
    (n) => cl.filter((c) => deg(angle(c.n, n)) < tolDeg).sort((a, b) => b.frac - a.frac)[0] ?? null,
  );
  if (picked.some((c) => !c) || new Set(picked).size !== picked.length) return null;
  const fracs = picked.map((c) => c.frac).sort((a, b) => a - b);
  const median = fracs[fracs.length >> 1];
  if (fracs[0] < 0.25 * median || fracs.reduce((s, f) => s + f, 0) < 0.3) return null;
  return picked;
}

// ---------- the collider ----------

/**
 * die: "d4".."d100"; parts: see the header; template: derive/template.json; options:
 *   hidden: manifest-hidden materials; hint: derive/hints.json entry for this die
 */
export function deriveCollider(die, parts, template, { hidden = [], hint = {} } = {}) {
  const T = template.dice[die];
  if (!T) throw new Error(`no template for ${die}`);
  const N = DIE_FACES[die];
  const body = bodyParts(parts, { hidden, hint });
  let core = body; // the parts that set the size (narrowed below when faces are found)
  const isD10 = die === "d10" || die === "d100";
  const axis = isD10 ? trapezohedronAxis(T.normals) : null;

  // 1. Orientation: R maps template space onto the model; the mesh is turned by R^T.
  let R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], elevation = T.elevationDeg ?? null, method = "template";
  let normals = T.normals, fitDeg = null, tiltDeg = 0;
  if (hint.orientation !== "template") {
    const cl = clusters(body);
    let picked = matchFaces(cl, normals, hint.matchDeg ?? 10);
    if (picked) {
      method = "faces";
      // The core: the parts that own the die's flat faces. Raised numbers, decorations (Yule's
      // antlers) and effect meshes (glow spheres) do not set the collider's size.
      // Grouped by material (one material can be split over several meshes: Vecna, Themberchaud).
      if (!hint.body) {
        const byMat = new Map();
        body.forEach((p, i) =>
          byMat.set(p.material, (byMat.get(p.material) ?? 0) + picked.reduce((s, c) => s + (c.byPart.get(i) ?? 0), 0)),
        );
        const top = Math.max(...byMat.values());
        core = body.filter((p) => byMat.get(p.material) >= 0.2 * top);
      }
      let model = picked.map((c) => c.n);
      for (let pass = 0; pass < 3; pass++) {
        R = M.bestRotation(normals, model);
        if (!isD10 || hint.elevation === "template") break;
        // Face slope: mean |axis . n| of the model normals taken back to template space.
        const Rt = M.transpose(R);
        const s = model.reduce((acc, n) => acc + Math.abs(M.dot(M.matVec(Rt, n), axis)), 0) / N;
        elevation = deg(Math.asin(Math.min(1, s)));
        normals = withElevation(T.normals, axis, rad(elevation));
        picked = matchFaces(cl, normals.map((n) => M.matVec(R, n)), hint.matchDeg ?? 10);
        if (picked) model = picked.map((c) => c.n);
      }
      fitDeg = Math.max(...normals.map((n, i) => deg(angle(M.matVec(R, n), model[i]))));
      tiltDeg = deg(Math.acos(Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2))));
    }
  }
  const Rt = M.transpose(R);
  const toTemplate = (p, i) => M.matVec(Rt, [p[i], p[i + 1], p[i + 2]]);

  // 2. Planes: where the body ends along each template normal, then centred. Other parts count
  // when they wrap the core closely, reaching past it on (nearly) every face (Archmage's rims,
  // Elder Heart's vines, Vecna's ornament); parts that stick out on a few faces (logos) or far
  // out (Yule's antlers) do not.
  const extentOf = (list) => {
    const e = normals.map(() => -Infinity);
    for (const { positions: p } of list) {
      for (let i = 0; i < p.length; i += 3) {
        const v = toTemplate(p, i);
        for (let f = 0; f < N; f++) e[f] = Math.max(e[f], M.dot(normals[f], v));
      }
    }
    return e;
  };
  const coreExt = extentOf(core);
  const coreSize = coreExt.reduce((s, x) => s + x, 0) / N;
  const shells = [];
  if (!hint.body) {
    for (const mat of new Set(body.filter((p) => !core.includes(p)).map((p) => p.material))) {
      const e = extentOf(body.filter((p) => p.material === mat && !core.includes(p)));
      const past = e.filter((x, f) => x > coreExt[f] + 0.01 * coreSize).length;
      // ...and hugs it: cages sit within ~15% (Elder Heart); Yule's holly-and-antler d4 wreath is 2x.
      const size = e.reduce((s, x) => s + x, 0) / N;
      if (past >= N - Math.floor(N / 8) && size <= 1.3 * coreSize) shells.push(mat); // d4: all 4 faces
    }
  }
  if (shells.length) core = [...core, ...body.filter((p) => shells.includes(p.material) && !core.includes(p))];
  const ext = shells.length ? extentOf(core) : coreExt;
  const dMean0 = ext.reduce((s, d) => s + d, 0) / N;
  const AtA = [0, 1, 2].map((r) => [0, 1, 2].map((c) => normals.reduce((s, n) => s + n[r] * n[c], 0)));
  const Atb = [0, 1, 2].map((r) => normals.reduce((s, n, i) => s + n[r] * (ext[i] - dMean0), 0));
  const centre = M.solve3(AtA[0], AtA[1], AtA[2], Atb) ?? [0, 0, 0];
  const d = ext.map((e, i) => e - M.dot(normals[i], centre));
  const dMean = d.reduce((s, x) => s + x, 0) / N;
  const planes = normals.map((n) => ({ n, d: dMean }));
  const faceValues = [...T.values];

  // 3. d4 corner caps (values on the caps, 0 on the main faces).
  let capStats = null;
  if (die === "d4") {
    const caps = normals.map((n) => {
      const m = M.scale(n, -1);
      let e = -Infinity;
      for (const { positions: p } of core) {
        for (let i = 0; i < p.length; i += 3) e = Math.max(e, M.dot(m, M.sub(toTemplate(p, i), centre)));
      }
      return { n: m, d: Math.min(e, 0.95 * 3 * dMean), tip: e };
    });
    capStats = caps.map((c) => +(c.tip / dMean).toFixed(3));
    planes.push(...caps.map(({ n, d }) => ({ n, d })));
    faceValues.splice(0, N, ...Array(N).fill(0), ...T.values);
  }

  const poly = polyhedron(planes);
  // Same topology as the template solid, or DSN reads wrong faces.
  const want = TOPOLOGY[die];
  const got = { verts: poly.verts.length, faces: poly.faces.map((f) => f.length).sort().join("") };
  if (got.verts !== want.verts || got.faces !== want.faces) throw new Error(`${die}: collider topology ${got.verts}/${got.faces}, expected ${want.verts}/${want.faces}`);
  const q = M.matToQuat(Rt);
  const r6 = (x) => +x.toFixed(6);
  return {
    derived: true,
    baked: true,
    meshRotation: q.map(r6),
    meshOffset: M.scale(centre, -1).map(r6),
    vertices: poly.verts.map((v) => v.map(r6)),
    faces: poly.faces,
    faceValues,
    rotationCombinations: T.rotationCombinations,
    faceInfo: normals.map((n, i) => ({ value: T.values[i], label: T.labels[i], normal: n.map(r6) })),
    stats: {
      method, tiltDeg: +tiltDeg.toFixed(3), fitDeg: fitDeg === null ? null : +fitDeg.toFixed(3),
      elevationDeg: elevation === null ? null : +elevation.toFixed(3),
      planeDistance: r6(dMean), planeSpread: r6(Math.max(...d.map((x) => Math.abs(x - dMean))) / dMean),
      body: core.map((p) => p.material), ...(capStats && { capTips: capStats }),
    },
  };
}

// Convex polyhedron from planes {n, d} (n . x <= d): vertices and faces, face i on plane i,
// vertices counter-clockwise seen from outside. Tolerances scale with the solid: the template
// normals are stored rounded, so the five planes at a d20 corner miss each other by ~1e-6, and
// absolute tolerances split that corner into several vertices (broken faces, wrong reads).
export function polyhedron(planesIn) {
  const planes = planesIn.map(({ n, d }) => {
    const l = M.len(n);
    return { n: M.scale(n, 1 / l), d: d / l };
  });
  const size = Math.max(...planes.map((p) => Math.abs(p.d)));
  const eps = 1e-4 * size;
  const verts = [];
  for (let a = 0; a < planes.length; a++) {
    for (let b = a + 1; b < planes.length; b++) {
      for (let c = b + 1; c < planes.length; c++) {
        const x = M.solve3(planes[a].n, planes[b].n, planes[c].n, [planes[a].d, planes[b].d, planes[c].d]);
        if (!x || planes.some((p) => M.dot(p.n, x) > p.d + eps)) continue;
        if (!verts.some((v) => M.len(M.sub(v, x)) < 10 * eps)) verts.push(x);
      }
    }
  }
  const faces = planes.map((p) => {
    const on = verts.map((_, i) => i).filter((i) => Math.abs(M.dot(p.n, verts[i]) - p.d) < 10 * eps);
    const cen = M.scale(on.reduce((s, i) => M.add(s, verts[i]), [0, 0, 0]), 1 / on.length);
    const u = M.norm(M.sub(verts[on[0]], cen)), v = M.cross(p.n, u);
    const angles = on.map((i) => {
      const r = M.sub(verts[i], cen);
      return { i, a: Math.atan2(M.dot(r, v), M.dot(r, u)) };
    });
    return angles.sort((x, y) => x.a - y.a).map((x) => x.i);
  });
  return { verts, faces };
}
