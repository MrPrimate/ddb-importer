// Result labels: dice with no numbers on their faces (Spelljammer's Dice) show the rolled value on
// a floating, camera-facing plane above the die once it settles: sibling nodes `numbersPlane<Die>`
// with a number atlas (albedo + alpha) that DDB's code scrolls to the result (the animation's
// UV offset keys are empty in the manifest; the offset is computed at runtime).
//
// The plane's model gives its size and height above the die; the atlas is a 5 x 4 grid of cells
// (the plane's own UVs are one cell) holding 0..19 row by row, except that the first row squeezes
// 0..5 into six columns and 20 takes the last cell; the d100 atlas holds 10..90, 00. The label
// floats above the die (world up) facing the screen. Shown fully at once (DDB fades it in).

import { DDB_TO_DSN_SCALE } from "./layouts.mjs";
import { addTick, detach } from "./ticker.mjs";
import { TUNING } from "./material.mjs";

const planes = new Map(); // model URL -> Promise<{ width, height, lift, uv: [u0, v0, u1, v1] } | null>

// Plane quad from the sibling glTF (one node, one quad): size and height in DDB units, and its UVs.
function loadPlane(url) {
  if (!planes.has(url)) {
    planes.set(url, fetch(url).then((r) => r.json()).then((j) => {
      // The quad's bounds after its node transform (some planes are modelled flat at y = h, others
      // in their XY plane turned flat by the node): size from the two horizontal extents, height
      // from y (glTF is y-up).
      const node = j.nodes[0], acc = j.accessors[j.meshes[node.mesh].primitives[0].attributes.POSITION];
      const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
      const sc = node.scale ?? [1, 1, 1], tr = node.translation ?? [0, 0, 0];
      const rot = (v) => { // quaternion rotate
        const [x, y, z] = v,
          ix = qw * x + qy * z - qz * y,
          iy = qw * y + qz * x - qx * z,
          iz = qw * z + qx * y - qy * x,
          iw = -qx * x - qy * y - qz * z;
        return [
          ix * qw + iw * -qx + iy * -qz - iz * -qy,
          iy * qw + iw * -qy + iz * -qx - ix * -qz,
          iz * qw + iw * -qz + ix * -qy - iy * -qx,
        ];
      };
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const cx of [acc.min[0], acc.max[0]]) {
        for (const cy of [acc.min[1], acc.max[1]]) {
          for (const cz of [acc.min[2], acc.max[2]]) {
            const p = rot([cx * sc[0], cy * sc[1], cz * sc[2]]).map((v, i) => v + tr[i]);
            for (let i = 0; i < 3; i++) {
              lo[i] = Math.min(lo[i], p[i]);
              hi[i] = Math.max(hi[i], p[i]);
            }
          }
        }
      }
      return { width: hi[0] - lo[0], height: hi[2] - lo[2], lift: (lo[1] + hi[1]) / 2 };
    }).catch(() => null));
  }
  return planes.get(url);
}

// Atlas window for a value: [u0, v0] (top-left in glTF UVs, v down) and the cell size.
function cell(value, d100) {
  const w = 0.2, h = 0.25;
  if (d100) {
    const i = value === 100 ? 9 : value / 10 - 1;
    return [(i % 5) * w, Math.floor(i / 5) * h, w, h];
  }
  if (value <= 5) return [(value + 0.5) / 6 - w / 2, 0, w, h]; // first row: 0..5 in six columns
  const i = value - 1;
  return [(i % 5) * w, Math.floor(i / 5) * h, w, h];
}

const VERTEX = /* glsl */ `
attribute vec2 pCorner;
uniform vec2 uSize;
uniform vec4 uWindow;
varying vec2 vDdbUv;
void main() {
  // Screen-aligned: DSN's camera looks straight down, where Babylon's upright (Y) billboard would
  // be edge-on.
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += (pCorner - 0.5) * uSize;
  gl_Position = projectionMatrix * mv;
  vDdbUv = uWindow.xy + vec2(pCorner.x, 1.0 - pCorner.y) * uWindow.zw;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uColor;
uniform sampler2D uAlpha;
uniform float uOpacity;
varying vec2 vDdbUv;
void main() {
  vec4 c = texture2D(uColor, vDdbUv);
  // Babylon opacityTexture: its alpha channel (getAlphaFromRGB off).
  float a = texture2D(uAlpha, vDdbUv).a * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(c.rgb, a);
}`;

/** Shows the result label on a settled die if its set has one. info = dieInfo(), bank = TextureBank. */
export async function showResultLabel(dicemesh, info, bank, value) {
  const spec = info.resultLabel;
  if (!spec || !value) return;
  const plane = await loadPlane(spec.modelUrl);
  if (!plane || !dicemesh.parent) return;
  let mesh = null;
  dicemesh.traverse((o) => {
    if (!mesh && o.isMesh && o.geometry && o.material) mesh = o;
  });
  if (!mesh) return;
  removeResultLabel(dicemesh);

  const BufferGeometry = mesh.geometry.constructor;
  const geometry = new BufferGeometry().setFromPoints([
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
  ]);
  const Attr = geometry.attributes.position.constructor;
  geometry.setAttribute("pCorner", new Attr(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const [u, v, w, h] = cell(value, spec.d100);
  const uniforms = {
    uColor: { value: null }, uAlpha: { value: null }, uOpacity: { value: 0 },
    uSize: { value: [0, 0] }, uWindow: { value: [u, v, w, h] },
  };
  const material = new mesh.material.constructor();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = VERTEX;
    shader.fragmentShader = FRAGMENT;
  };
  material.customProgramCacheKey = () => "ddbResultLabel";
  Object.assign(material, { transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
  const label = new mesh.constructor(geometry, material);
  label.name = "ddbResultLabel";
  label.frustumCulled = false;
  label.renderOrder = 20;
  let scene = dicemesh;
  while (scene.parent) scene = scene.parent;
  scene.add(label);
  dicemesh.userData.ddbResultLabel = label;
  let ready = false;
  Promise.all([bank.get(spec.color, { srgb: false }), bank.get(spec.alpha)]).then(([c, a]) => {
    uniforms.uColor.value = c;
    uniforms.uAlpha.value = a;
    ready = true;
  }).catch(() => {
    ready = true;
  });

  // Follow the die (world position, world up).
  const Vector3 = dicemesh.position.constructor;
  const p = new Vector3();
  let t = 0;
  addTick(dicemesh, (delta) => {
    if (!dicemesh.parent || dicemesh.userData.ddbResultLabel !== label) {
      detach(label);
      return false;
    }
    // DDB fades the label in over 20 frames; DSN may stop rendering a settled roll before that,
    // so it is shown at once and kept for a few frames.
    t += Math.min(delta, 0.1);
    uniforms.uOpacity.value = 1;
    dicemesh.updateWorldMatrix(true, false);
    const e = dicemesh.matrixWorld.elements;
    const unit = Math.hypot(e[0], e[1], e[2]) * DDB_TO_DSN_SCALE; // world units per DDB unit
    dicemesh.getWorldPosition(p);
    label.position.set(p.x, p.y + plane.lift * unit, p.z);
    uniforms.uSize.value = [plane.width * unit * TUNING.resultLabelSize, plane.height * unit * TUNING.resultLabelSize];
    if (!ready) t = 0;
    return t < 0.5; // settled dice do not move: a few frames once the atlas is in
  });
}

export function removeResultLabel(dicemesh) {
  const old = dicemesh.userData.ddbResultLabel;
  if (old) {
    old.removeFromParent();
    old.geometry.dispose();
    old.material.dispose();
  }
  delete dicemesh.userData.ddbResultLabel;
}
