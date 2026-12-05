// DDB particle effects: Babylon ParticleSystem JSON (manifest particleSystems) run on the CPU and
// drawn as camera-facing quads in DSN's scene.
//
// Every DDB system seen uses a sphere emitter and billboards, so that is what is implemented, with
// Babylon's update rules: everything advances in "age units" (updateSpeed per 60 Hz frame), emitRate
// is particles per age unit, colour runs from a random color1..color2 mix to colorDead over the
// particle's life (or follows colorGradients), sizes follow sizeGradients, gravity adds to the
// direction, sprite sheets step through their cells over the life. A `customShader` (Mythic's
// nebula warp) runs DDB's fragment source through custom-shader.mjs. Particles are in DDB
// units: local systems (isLocal) ride with the die, others stay where they were emitted.
//
// Where DDB's three.js tray (its particle shader and emitter set-up)
// departs from Babylon, the tray is followed: its clock (updateSpeed / 0.01 x 0.65 age units a
// second), emitRateGradients only without an emitRate, read against age / 2 at half the rate (Icy
// Throne's fogs: about 130 particles, not 290), and its colour: texture x colour, with alpha =
// colour alpha x a fade in over the first 10% of the life and out over the last 20% x the
// texture's alpha (or its brightness, for black-backed textures), textureMask ignored. Both
// additive modes (0 and 2) weight by that alpha, as three's AdditiveBlending: Babylon's ONEONE
// ignores it, which drew Icy Throne's faint fogs as solid white clouds.
//
// three classes come from objects DSN hands us (it does not export three); the quad material is a
// copy of the die's material class with its whole shader replaced.

import { compileCustomShader } from "./custom-shader.mjs";
import { DDB_TO_DSN_SCALE } from "./layouts.mjs";
import { addTick, markBusy, detach, LOOP_SECONDS } from "./ticker.mjs";
import { TUNING } from "./material.mjs";
import { log } from "./log.mjs";

const MAX_PARTICLES = 1500;  // per system (DDB's capacities are 10000; the tray never gets close)
const json = new Map();      // url -> Promise<system params>
const shaderSrc = new Map(); // url -> Promise<string>

const loadSystem = (url) => {
  if (!json.has(url)) {
    json.set(
      url,
      fetch(url)
        .then((r) => r.json())
        .then((j) => (j.systems ?? [j])[0])
        .catch(() => null),
    );
  }
  return json.get(url);
};
const loadText = (url) => {
  if (!shaderSrc.has(url)) shaderSrc.set(url, fetch(url).then((r) => (r.ok ? r.text() : null)).catch(() => null));
  return shaderSrc.get(url);
};
const parse = (v, d) => {
  if (typeof v !== "string") return v ?? d;
  try {
    return JSON.parse(v);
  } catch {
    return d;
  }
};
const rand = (a, b) => a + Math.random() * (b - a);
// GLSL's smoothstep (edges may run downwards, as the tray's fade out does).
const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// Gradient value at t in [0, 1]: [{ gradient, factor1, factor2? } | { gradient, color1, color2? }].
function gradient(list, t, pick, r) {
  const value = (g) => {
    const a = g[`${pick}1`], b = g[`${pick}2`] ?? a;
    return Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * r) : a + (b - a) * r;
  };
  if (t <= list[0].gradient) return value(list[0]);
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i].gradient) {
      const g0 = list[i - 1], g1 = list[i], f = (t - g0.gradient) / Math.max(1e-6, g1.gradient - g0.gradient);
      const a = value(g0), b = value(g1);
      return Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * f) : a + (b - a) * f;
    }
  }
  return value(list.at(-1));
}

const VERTEX = /* glsl */ `
attribute vec2 pCorner;
attribute vec4 pColor;
attribute vec4 pData;
uniform float uScale;
uniform vec2 uCells;
uniform vec3 uOrigin;
varying vec2 vDdbUv;
varying vec4 vColor;
varying vec4 vWorldPos;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec2 c = pCorner - 0.5;
  float s = sin(pData.z), k = cos(pData.z);
  mv.xy += vec2(c.x * k - c.y * s, c.x * s + c.y * k) * pData.xy * uScale;
  gl_Position = projectionMatrix * mv;
  vec2 tuv = vec2(pCorner.x, 1.0 - pCorner.y);
  if (uCells.x > 0.0) {
    float col = mod(pData.w, uCells.x), row = floor(pData.w / uCells.x);
    tuv = (vec2(col, row) + tuv) / uCells;
  }
  vDdbUv = tuv;
  vColor = pColor;
  vWorldPos = vec4(uOrigin + position, 1.0);
}`;

const FRAGMENT = (custom) => /* glsl */ `
uniform sampler2D uTex;
uniform float uHasTex;
varying vec2 vDdbUv;
varying vec4 vColor;
varying vec4 vWorldPos;
${custom ? `${custom.uniforms.map((u) => `uniform ${u.type} ${u.glslName};`).join("\n")}\n${custom.code}` : ""}
void main() {
${custom ? `  vec4 c = vec4(1.0);
  ddbPMain(c, vec3(0.0), vec3(0.0));
  gl_FragColor = c;` : `  // DDB's tray: black-backed textures (no alpha) show by their brightness. vColor.a carries the
  // life fade (Emitter.write).
  vec4 tex = uHasTex > 0.5 ? texture2D(uTex, vDdbUv) : vec4(1.0);
  float seen = tex.a != 1.0 ? tex.a : max(max(tex.r, tex.g), tex.b);
  float alpha = vColor.a * seen;
  if (alpha < 0.01) discard; // the tray's alphaTest
  gl_FragColor = vec4(tex.rgb * vColor.rgb, alpha);`}
}`;

// The quad material: the class's own shader replaced by ours (and a DDB custom fragment). Only
// what decides the program is set here, so a material made ahead with the same custom shader and
// key compiles to the program a running system uses (Polyhedron's prepareDice).
function particleMaterial(Material, uniforms, custom, key) {
  const material = new Material();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX;
    shader.fragmentShader = FRAGMENT(custom);
  };
  material.customProgramCacheKey = () => key;
  material.transparent = true;
  material.depthWrite = false;
  // Emitters often sit inside the die (Mythic's nebula: a 0.7 sphere in a die about 1.1 across,
  // yet DDB shows the cloud round the die), so particles are drawn over their own die.
  material.depthTest = !TUNING.particlesOverDice;
  material.side = 2;
  material.toneMapped = false;
  return material;
}
const programKey = (entry, custom) => `ddbParticle:${custom ? entry.url : "plain"}`;
const baseUniforms = () => ({
  uTex: { value: null }, uHasTex: { value: 0 },
  uScale: { value: 1 }, uCells: { value: [0, 0] }, uOrigin: { value: [0, 0, 0] },
});

class Emitter {
  // time: the clock uniform for custom shaders (DSN's when not given).
  constructor(dicemesh, p, entry, bank, three, custom, unit = DDB_TO_DSN_SCALE, time = null) {
    this.die = dicemesh;
    this.ddbUnit = unit; // die model units per DDB unit
    this.p = p;
    this.entry = entry;
    this.local = p.isLocal !== false;
    this.emitter = parse(p.particleEmitterType, {}) ?? {};
    this.gravity = parse(p.gravity, [0, 0, 0]);
    this.color1 = parse(p.color1, [1, 1, 1, 1]);
    this.color2 = parse(p.color2, this.color1);
    this.colorDead = parse(p.colorDead, [0, 0, 0, 0]);
    this.speed = ((p.updateSpeed ?? 0.01) / 0.01) * 0.65; // age units per second (DDB's tray)
    this.parts = [];
    this.excess = 0;
    this.frame = 0; // system age, for targetStopDuration and emitRate gradients
    this.seconds = 0;
    this.emitting = true;
    this.done = false;

    const { Mesh, BufferGeometry, BufferAttribute, Material } = three;
    const geometry = new BufferGeometry();
    const n = MAX_PARTICLES;
    this.attr = {
      position: new BufferAttribute(new Float32Array(n * 12), 3),
      pCorner: new BufferAttribute(new Float32Array(n * 8), 2),
      pColor: new BufferAttribute(new Float32Array(n * 16), 4),
      pData: new BufferAttribute(new Float32Array(n * 16), 4),
    };
    for (let i = 0; i < n; i++) this.attr.pCorner.array.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    const index = [];
    for (let i = 0; i < n; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    for (const [k, a] of Object.entries(this.attr)) {
      a.setUsage?.(35048); // DynamicDrawUsage
      geometry.setAttribute(k, a);
    }
    geometry.setIndex(index); // three picks the index type
    geometry.setDrawRange(0, 0);

    const sheet = p.isAnimationSheetEnabled && p.spriteCellWidth > 0;
    this.uniforms = baseUniforms();
    if (custom) {
      for (const u of custom.uniforms) {
        if (u.name === "time") this.uniforms[u.glslName] = time ?? game.dice3d?.uniforms?.time ?? { value: 0 };
        else if (u.name === "origin") this.uniforms[u.glslName] = this.uniforms.uOrigin;
        else if (u.name === "diffuseSampler") this.uniforms[u.glslName] = this.uniforms.uTex;
        else this.uniforms[u.glslName] = { value: null };
        const url = entry.uniforms?.[u.name];
        // a texture that fails to load leaves the sampler empty; the particles still run
        if (u.type === "sampler2D" && url) {
          bank
            .get(url)
            .then((t) => (this.uniforms[u.glslName].value = t))
            .catch(() => undefined);
        }
      }
    }
    if (entry.texture) {
      bank.get(entry.texture, { srgb: false }).then((t) => {
        this.uniforms.uTex.value = t;
        this.uniforms.uHasTex.value = 1;
        if (sheet && t.image) {
          this.uniforms.uCells.value = [
            Math.max(1, Math.round(t.image.width / p.spriteCellWidth)),
            Math.max(1, Math.round(t.image.height / p.spriteCellHeight)),
          ];
        }
      }).catch(() => undefined); // uHasTex stays 0: the particles draw untextured
    }
    // Plain arrays work as vec2/vec3/vec4 uniform values in three.
    const material = particleMaterial(Material, this.uniforms, custom, programKey(entry, custom));
    // Blend modes as DDB's tray maps Babylon's: 0 (ONEONE) and 2 (ADD) both add colour x alpha
    // (three's AdditiveBlending), the rest (1 STANDARD, 3 MULTIPLY, 4 MULTIPLYADD) blend normally.
    // Additive modes leave the canvas alpha alone: DSN's canvas is transparent over Foundry, and
    // adding alpha would show a black square round each sprite. (three: CustomBlending 5,
    // ZeroFactor 200, OneFactor 201, SrcAlphaFactor 204, AddEquation 100.)
    if (p.blendMode === 0 || p.blendMode === 2) {
      Object.assign(material, {
        blending: 5,
        blendEquation: 100,
        blendSrc: 204,
        blendDst: 201,
        blendEquationAlpha: 100,
        blendSrcAlpha: 200,
        blendDstAlpha: 201,
      });
    } else material.blending = 1; // Normal

    this.mesh = new Mesh(geometry, material);
    this.mesh.name = `ddbParticles:${entry.name}`;
    this.mesh.userData.ddbEmitter = this;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    // Local systems ride in the die's frame (DDB units = model units x ddbUnit). Others
    // live in the scene, scaled to the die's DDB unit, and stay where they were emitted.
    if (this.local) {
      this.mesh.scale.setScalar(unit);
      dicemesh.add(this.mesh);
    } else {
      dicemesh.updateWorldMatrix(true, false);
      const e = dicemesh.matrixWorld.elements;
      this.mesh.scale.setScalar(Math.hypot(e[0], e[1], e[2]) * unit);
      let scene = dicemesh;
      while (scene.parent) scene = scene.parent;
      scene.add(this.mesh);
    }

    for (let i = 0; i < (p.preWarmCycles ?? 0); i++) this.step((p.updateSpeed ?? 0.01) * (p.preWarmStepOffset ?? 1));
  }

  stop() {
    this.emitting = false;
  }

  // Emitter position in the particles' frame, DDB units.
  origin() {
    if (this.local) return [0, 0, 0];
    return this.dieWorld();
  }

  // The die's world position in this system's DDB units (scene frame).
  dieWorld() {
    const e = this.die.matrixWorld.elements, k = this.local ? this.unit() : this.mesh.scale.x;
    return [e[12] / k, e[13] / k, e[14] / k];
  }

  unit() {
    const e = this.die.matrixWorld.elements;
    return Math.hypot(e[0], e[1], e[2]) * this.ddbUnit;
  }

  emit(count) {
    const p = this.p, e = this.emitter, o = this.origin();
    for (let i = 0; i < count && this.parts.length < MAX_PARTICLES; i++) {
      const radius = (e.radius ?? 1) - rand(0, (e.radius ?? 1) * (e.radiusRange ?? 0));
      const phi = rand(0, Math.PI * 2), theta = Math.acos(rand(-1, 1));
      const pos = [
        radius * Math.cos(phi) * Math.sin(theta),
        radius * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
      ];
      let dir = pos.map((x) => x + rand(0, e.directionRandomizer ?? 0));
      const len = Math.hypot(...dir) || 1;
      const power = rand(p.minEmitPower ?? 1, p.maxEmitPower ?? 1);
      dir = dir.map((x) => (x / len) * power);
      const life = rand(p.minLifeTime ?? 1, p.maxLifeTime ?? 1);
      const r = Math.random();
      const color = this.color1.map((x, j) => x + (this.color2[j] - x) * r);
      const size = rand(p.minSize ?? 1, p.maxSize ?? 1);
      const cells = (p.endSpriteCellID ?? 0) - (p.startSpriteCellID ?? 0);
      this.parts.push({
        pos: [pos[0] + o[0], pos[1] + o[1], pos[2] + o[2]],
        dir, life, age: 0, r, color,
        step: color.map((x, j) => (this.colorDead[j] - x) / life),
        size, sx: rand(p.minScaleX ?? 1, p.maxScaleX ?? 1), sy: rand(p.minScaleY ?? 1, p.maxScaleY ?? 1),
        angle: rand(p.minInitialRotation ?? 0, p.maxInitialRotation ?? 0),
        spin: rand(p.minAngularSpeed ?? 0, p.maxAngularSpeed ?? 0),
        cell0: (p.startSpriteCellID ?? 0) + (p.spriteRandomStartCell ? Math.floor(Math.random() * (cells + 1)) : 0),
      });
    }
  }

  // One step of `s` age units.
  step(s) {
    const p = this.p;
    this.frame += s;
    if (this.emitting) {
      const tsd = p.targetStopDuration || 0;
      let rate = p.emitRate ?? 10;
      // DDB's tray: a rate gradient only counts without an emitRate, and is read at age / 2 with
      // half the rate (capped at its last value).
      const rg = p.emitRateGradients;
      if (!p.emitRate && rg?.length) rate = Math.min(gradient(rg, this.frame / 2, "factor", 0), rg.at(-1).factor1) / 2;
      const want = rate * s + this.excess;
      const n = Math.floor(want);
      this.excess = want - n;
      this.emit(n);
      if (tsd && this.frame >= tsd) this.emitting = false;
    }
    const g = this.gravity;
    this.parts = this.parts.filter((q) => {
      q.age += s;
      if (q.age >= q.life) return false;
      q.dir[0] += g[0] * s;
      q.dir[1] += g[1] * s;
      q.dir[2] += g[2] * s;
      q.pos[0] += q.dir[0] * s;
      q.pos[1] += q.dir[1] * s;
      q.pos[2] += q.dir[2] * s;
      q.angle += q.spin * s;
      if (!p.colorGradients?.length) for (let j = 0; j < 4; j++) q.color[j] += q.step[j] * s;
      return true;
    });
  }

  update(delta) {
    if (!this.die.parent) {
      this.dispose();
      return false;
    }
    delta = Math.min(delta, 0.1); // DSN's first frame after a pause can report seconds
    this.seconds += delta;
    if (this.seconds > LOOP_SECONDS) this.emitting = false;
    this.step(delta * this.speed);
    this.write();
    if (!this.emitting && !this.parts.length) {
      this.dispose();
      return false;
    }
    return true;
  }

  write() {
    const p = this.p, a = this.attr;
    const pos = a.position.array, col = a.pColor.array, dat = a.pData.array;
    this.parts.forEach((q, i) => {
      const t = q.age / q.life;
      const color = p.colorGradients?.length ? gradient(p.colorGradients, t, "color", q.r) : q.color;
      const f = p.sizeGradients?.length ? gradient(p.sizeGradients, t, "factor", q.r) : 1;
      const cells = (p.endSpriteCellID ?? 0) - q.cell0;
      const cell = p.isAnimationSheetEnabled
        ? q.cell0 + Math.min(cells, Math.floor(t * (cells + 1) * (p.spriteCellChangeSpeed ?? 1)))
        : 0;
      // DDB's tray fades every particle in over its first 10% of life and out over its last 20%.
      const shown = [color[0], color[1], color[2], color[3] * smoothstep(0, 0.1, t) * smoothstep(1, 0.8, t)];
      for (let v = 0; v < 4; v++) {
        pos.set(q.pos, (i * 4 + v) * 3);
        col.set(shown, (i * 4 + v) * 4);
        dat.set([q.size * q.sx * f, q.size * q.sy * f, q.angle, cell], (i * 4 + v) * 4);
      }
    });
    for (const x of Object.values(a)) x.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, this.parts.length * 6);
    // View-space quad size: DDB units -> world, through the die's world scale. A new system's
    // mesh has not been rendered yet, so its world matrix is brought up to date first: identity
    // would draw the first frame's sprites at 1 / (die scale) times their size, across the screen.
    this.mesh.updateWorldMatrix(true, false);
    const e = this.mesh.matrixWorld.elements;
    this.uniforms.uScale.value = Math.hypot(e[0], e[1], e[2]) * TUNING.particleSize;
    // vWorldPos (DDB units) for custom shaders: local particles are relative to the die.
    this.uniforms.uOrigin.value = this.local ? this.dieWorld() : [0, 0, 0];
  }

  dispose() {
    if (this.done) return;
    this.done = true;
    const mesh = this.mesh;
    detach(mesh, () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
  }
}

// three classes from the die: Mesh, BufferGeometry, BufferAttribute; the material class of one of
// its meshes, for an unlit quad material with a replaced shader.
// Float32BufferAttribute comes from BufferGeometry.setFromPoints, which creates one (DDB models'
// own attributes are often interleaved).
function threeFrom(dicemesh) {
  let mesh = null;
  dicemesh.traverse((o) => {
    if (!mesh && o.isMesh && o.geometry && o.material) mesh = o;
  });
  if (!mesh) return null;
  const BufferGeometry = mesh.geometry.constructor;
  const probe = new BufferGeometry().setFromPoints([{ x: 0, y: 0, z: 0 }]);
  const BufferAttribute = probe.attributes.position.constructor;
  probe.dispose();
  return { Mesh: mesh.constructor, BufferGeometry, BufferAttribute, Material: mesh.material.constructor };
}

/** A system's DDB custom fragment shader, compiled (custom-shader.mjs), or null. */
async function customShader(info, p) {
  const name = parse(p.customShader, null)?.shaderPath?.fragmentElement;
  if (!name || !info.shaderUrls?.[name]) return null;
  const src = await loadText(info.shaderUrls[name]);
  const c = src && compileCustomShader(src, "ddbP");
  return c && !c.error ? c : null;
}

/**
 * Materials compiling to each particle program a die's systems use, for compiling ahead (they
 * draw nothing). three: { Material } (the class running systems are given).
 */
export async function particleProbes(info, three) {
  const out = new Map();
  for (const entry of info.particles ?? []) {
    const p = await loadSystem(entry.url);
    if (!p) continue;
    const custom = await customShader(info, p);
    const key = programKey(entry, custom);
    if (out.has(key)) continue;
    const uniforms = baseUniforms();
    for (const u of custom?.uniforms ?? []) uniforms[u.glslName] = { value: null };
    out.set(key, particleMaterial(three.Material, uniforms, custom, key));
  }
  return [...out.values()];
}

/**
 * Starts the die's particle systems for the given triggers, and stops running ones whose stop
 * triggers are among them. info = dieInfo(), bank = the set's TextureBank. unit: die model units
 * per DDB unit (another set's die, or DSN's own, playing this set's effects as a special effect).
 * time: the clock for custom shaders; three: the classes to build with (else the die's own).
 */
export async function playParticles(
  dicemesh,
  info,
  bank,
  triggers,
  value,
  { unit, time = null, three: given = null } = {},
) {
  const running = (dicemesh.userData.ddbParticles ??= []);
  for (const em of running) if (em.entry.stop.some((t) => triggers.includes(t))) em.stop();
  for (const entry of info.particles ?? []) {
    if (!triggers.includes(entry.trigger) || (entry.value !== undefined && entry.value !== value)) continue;
    if (running.some((em) => em.entry === entry && !em.done && em.emitting)) continue;
    try {
      const p = await loadSystem(entry.url);
      if (!p) continue;
      const custom = await customShader(info, p);
      const three = given ?? threeFrom(dicemesh);
      if (!three) continue;
      // The die may have left while the system loaded.
      if (!dicemesh.parent) continue;
      const em = new Emitter(dicemesh, p, entry, bank, three, custom, unit, time);
      if (!entry.loop && !(p.targetStopDuration > 0)) {
        em.p = { ...p, targetStopDuration: Math.max(p.maxLifeTime ?? 1, 1) };
      }
      // A burst that ends (removal fog and sparkles): DSN's hide waits for its last particle.
      if (em.p.targetStopDuration > 0) {
        markBusy(dicemesh, (em.p.targetStopDuration + (em.p.maxLifeTime ?? 1)) / em.speed);
      }
      running.push(em);
      addTick(dicemesh, (delta) => em.update(delta));
    } catch (err) {
      log.warn(`particles ${entry.name}`, err);
    }
  }
}

/**
 * The die is being removed: its particle systems stop. World-space ones live in the scene, not
 * under the die, and are ticked through the die, so they go now (or they would stay on the table
 * after Dice So Nice clears the dice).
 */
export function stopParticles(dicemesh) {
  for (const em of dicemesh.userData.ddbParticles ?? []) {
    em.stop();
    if (!em.local) em.dispose();
  }
}

/** Removes particle meshes whose die is gone (safety net after Dice So Nice clears the scene). */
export function sweepParticles(scene) {
  const stale = [];
  scene?.traverse((o) => {
    if (o.name?.startsWith("ddbParticles:") && !o.userData.ddbEmitter?.die?.parent) stale.push(o);
  });
  for (const o of stale) o.userData.ddbEmitter?.dispose();
}
