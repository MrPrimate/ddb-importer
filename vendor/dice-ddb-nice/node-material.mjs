// Babylon NodeMaterial graphs (manifest `nodeJson`: Mythic and Enlightenment nebulas, the Healing
// and Heroism potion liquid, Sanguine's pumping core, Enlightenment's spinning flare) compiled to
// GLSL for three.
//
// A node graph is a list of blocks wired output -> input. Every graph DDB ships is unlit: the
// FragmentOutput colour goes straight to the screen, so the compiled colour replaces three's
// final colour (after tone mapping and colour space conversion, as Babylon writes it raw).
//
// Positions are kept in DDB units so the graphs' constants work: `position` is the model-space
// vertex in DDB units, `World` maps it to a DDB-unit world (three world / (DSN scale x DDB scale)),
// and the camera is brought into the same space. DSN is y-up like Babylon. Inputs DDB's code sets
// at runtime have stand-ins: ObjectPosition is the die's world position (the potion liquid stays
// level in world space), Time runs at Babylon's rate (0.01 per 60 Hz frame).
//
// The vertex graph is honoured only for the model-space position fed into the World transform
// (Sanguine's core pumps between its shape and a sphere). Graphs needing anything else return
// `unsupported` and the mesh keeps its plain material.

const ATTRIBUTES = { position: ["vec3", "ddbNodeP"], normal: ["vec3", "ddbNodeN"], uv: ["vec2", "ddbNodeUv"] };
const TYPES = { 1: "float", 2: "float", 4: "vec2", 8: "vec3", 16: "vec4", 32: "vec3", 64: "vec4", 128: "mat4" };
const SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4 };
const TRIG = [
  "cos",
  "sin",
  "abs",
  "exp",
  "exp2",
  "round",
  "floor",
  "ceil",
  "sqrt",
  "log",
  "tan",
  "atan",
  "acos",
  "asin",
  "fract",
  "sign",
  "radians",
  "degrees",
];

const num = (v) => {
  const s = Number(v).toPrecision(8);
  return s.includes(".") || s.includes("e") ? s : s + ".0";
};
const literal = (type, v) => {
  if (type === "float") return num(v);
  const a = [].concat(v ?? 0);
  const n = SIZE[type];
  return `${type}(${Array.from({ length: n }, (_, i) => num(a[i] ?? 0)).join(", ")})`;
};
// Pads or cuts an expression to a type.
function cast(expr, from, to) {
  if (from === to) return expr;
  if (from === "float") return `${to}(${expr})`;
  const n = SIZE[to], m = SIZE[from];
  if (to === "float") return `(${expr}).x`;
  if (n < m) return `(${expr}).${"xyzw".slice(0, n)}`;
  return `${to}(${expr}${", 0.0".repeat(n - m - (to === "vec4" && n - m >= 1 ? 1 : 0))}${to === "vec4" ? ", 1.0" : ""})`;
}
const wider = (a, b) => (a === "mat4" || b === "mat4" ? "mat4" : SIZE[a] >= SIZE[b] ? a : b);

/** Compiles a Babylon NodeMaterial JSON. Returns { fragment, vertex, textures, alpha, unsupported }. */
export function compileNodeMaterial(json) {
  const blocks = new Map((json.blocks ?? []).map((b) => [b.id, b]));
  const kind = (b) => b.customType.replace(/^BABYLON\./, "").replace(/Block$/, "");
  const unsupported = new Set();
  const textures = [];

  function makeStage(stage) {
    const lines = [];
    const memo = new Map();
    const tmp = () => `ddbN${stage[0]}${memo.size}_${lines.length}`;
    const emit = (type, expr) => {
      const v = tmp();
      lines.push(`${type} ${v} = ${expr};`);
      return { type, expr: v };
    };

    const input = (b, name) => b.inputs?.find((i) => i.name === name || i.name.trim() === name);
    const inp = (b, name, fallback = null) => {
      const i = input(b, name);
      if (!i || i.targetBlockId === undefined) return fallback;
      return out(blocks.get(i.targetBlockId), i.targetConnectionName);
    };
    const need = (b, name) => inp(b, name) ?? (unsupported.add(`${kind(b)}.${name} unconnected`), { type: "float", expr: "0.0" });

    function out(b, port) {
      const key = `${b.id}.${port}`;
      if (!memo.has(key)) memo.set(key, build(b, port));
      return memo.get(key);
    }

    function build(b, port) {
      const k = kind(b);
      switch (k) {
        case "Input": {
          const type = TYPES[b.type] ?? "float";
          if (b.mode === 1) {
            const a = ATTRIBUTES[b.name];
            if (!a) {
              unsupported.add(`attribute ${b.name}`);
              return { type, expr: literal(type, 0) };
            }
            return { type: a[0], expr: a[1] };
          }
          if (b.systemValue === 1) return { type: "mat4", expr: "ddbNodeWorld" };
          if (b.systemValue === 7) return { type: "vec3", expr: "ddbNodeCamera" };
          if (b.systemValue !== undefined && b.systemValue !== null) {
            unsupported.add(`system value ${b.systemValue}`);
            return { type, expr: literal(type, 0) };
          }
          if (b.animationType === 1) return { type: "float", expr: "ddbNodeTime" };
          if (b.name === "ObjectPosition") return { type: "vec3", expr: "ddbNodeWorld[3].xyz" };
          if (type === "mat4") {
            unsupported.add(`matrix input ${b.name}`);
            return { type, expr: "mat4(1.0)" };
          }
          return { type, expr: literal(type, b.value) };
        }
        case "Bones":
        case "Instances":
          return inp(b, "world") ?? { type: "mat4", expr: "ddbNodeWorld" };
        case "Transform": {
          const v = need(b, "vector"),
            m = need(b, "transform");
          const w = v.type === "vec4" ? v.expr : `vec4(${cast(v.expr, v.type, "vec3")}, ${num(b.complementW ?? 1)})`;
          const r = emit("vec4", `${m.expr} * ${w}`);
          return port === "xyz" ? { type: "vec3", expr: `${r.expr}.xyz` } : r;
        }
        case "Add":
        case "Subtract":
        case "Multiply":
        case "Divide":
        case "Min":
        case "Max": {
          const l = need(b, "left"),
            r = need(b, "right"),
            t = wider(l.type, r.type);
          const le = l.type === "float" ? l.expr : cast(l.expr, l.type, t),
            re = r.type === "float" ? r.expr : cast(r.expr, r.type, t);
          if (k === "Min" || k === "Max") {
            return emit(t, `${k.toLowerCase()}(${cast(l.expr, l.type, t)}, ${cast(r.expr, r.type, t)})`);
          }
          return emit(t, `${le} ${{ Add: "+", Subtract: "-", Multiply: "*", Divide: "/" }[k]} ${re}`);
        }
        case "Scale": {
          const i = need(b, "input"),
            f = need(b, "factor");
          return emit(i.type, `${i.expr} * ${cast(f.expr, f.type, "float")}`);
        }
        case "OneMinus": {
          const i = need(b, "input");
          return emit(i.type, `1.0 - ${i.expr}`);
        }
        case "Negate": {
          const i = need(b, "value");
          return emit(i.type, `-${i.expr}`);
        }
        case "Normalize": {
          const i = need(b, "input");
          return emit(i.type, `normalize(${i.expr})`);
        }
        case "Trigonometry": {
          const i = need(b, "input"),
            op = TRIG[b.operation ?? 0];
          if (!op) unsupported.add(`trigonometry ${b.operation}`);
          return emit(i.type, `${op ?? ""}(${i.expr})`);
        }
        case "Step": {
          const v = need(b, "value"),
            e = need(b, "edge");
          return emit("float", `step(${cast(e.expr, e.type, "float")}, ${cast(v.expr, v.type, "float")})`);
        }
        case "Lerp": {
          const l = need(b, "left"),
            r = need(b, "right"),
            g = need(b, "gradient"),
            t = wider(l.type, r.type);
          return emit(
            t,
            `mix(${cast(l.expr, l.type, t)}, ${cast(r.expr, r.type, t)}, ${g.type === "float" ? g.expr : cast(g.expr, g.type, t)})`,
          );
        }
        // Inverted against three's gl_FrontFacing: DDB's glTF meshes go through a handedness flip in
        // Babylon, and the potion graphs only look right this way (the "top colour" is what you see
        // looking down into the liquid).
        case "FrontFacing":
          return stage === "fragment"
            ? { type: "float", expr: "(gl_FrontFacing ? 0.0 : 1.0)" }
            : { type: "float", expr: "1.0" };
        case "SimplexPerlin3D": {
          const s = need(b, "seed");
          return emit("float", `ddbSimplex(${cast(s.expr, s.type, "vec3")})`);
        }
        case "ViewDirection": {
          const p = need(b, "worldPosition"),
            c = need(b, "cameraPosition");
          return emit("vec3", `normalize(${cast(c.expr, c.type, "vec3")} - ${cast(p.expr, p.type, "vec3")})`);
        }
        case "Fresnel": {
          // Babylon: clamp(1 - pow(bias + |dot(view, normal)|, power), 0, 1).
          const n = need(b, "worldNormal"),
            v = need(b, "viewDirection"),
            bias = need(b, "bias"),
            pw = need(b, "power");
          return emit(
            "float",
            `clamp(1.0 - pow(max(${cast(bias.expr, bias.type, "float")} + abs(dot(${cast(v.expr, v.type, "vec3")}, ${cast(n.expr, n.type, "vec3")})), 0.0), ${cast(pw.expr, pw.type, "float")}), 0.0, 1.0)`,
          );
        }
        case "VectorMerger": {
          const c = ["x", "y", "z", "w"].map((n) => inp(b, n));
          const whole = inp(b, "xyzw") ?? inp(b, "xyz") ?? inp(b, "xy");
          const base = whole ? cast(whole.expr, whole.type, "vec4") : "vec4(0.0)";
          const v = emit("vec4", base);
          c.forEach((x, i) => {
            if (x) lines.push(`${v.expr}.${"xyzw"[i]} = ${cast(x.expr, x.type, "float")};`);
          });
          const t = { xyzw: "vec4", xyz: "vec3", xy: "vec2", zw: "vec2" }[port] ?? "vec4";
          return { type: t, expr: port === "xyzw" ? v.expr : `${v.expr}.${port}` };
        }
        case "VectorSplitter": {
          const i = inp(b, "xyzw") ?? inp(b, "xyz") ?? inp(b, "xy") ?? need(b, "xyzw");
          const v = i.type === "vec4" ? i : emit("vec4", cast(i.expr, i.type, "vec4"));
          const t =
            { x: "float", y: "float", z: "float", w: "float", xy: "vec2", zw: "vec2", xyz: "vec3" }[port] ?? "float";
          return { type: t, expr: `${v.expr}.${port}` };
        }
        case "Texture": {
          const uv = need(b, "uv");
          let idx = textures.findIndex((t) => t.block === b.id);
          if (idx < 0) {
            const src = b.texture?.url || b.texture?.name || "";
            // Embedded images are stored as data:octet/stream; give them a real image type.
            const data = src.replace(/^data:[^;,]*;base64,/, "");
            const mime = data.startsWith("iVBOR") ? "image/png" : data.startsWith("/9j/") ? "image/jpeg" : null;
            if (!mime) unsupported.add("texture source");
            textures.push({
              block: b.id,
              uniform: `ddbNodeTex${textures.length}`,
              url: mime ? `data:${mime};base64,${data}` : null,
            });
            idx = textures.length - 1;
          }
          const s = emit("vec4", `texture2D(${textures[idx].uniform}, ${cast(uv.expr, uv.type, "vec2")})`);
          const t = { rgba: "vec4", rgb: "vec3", r: "float", g: "float", b: "float", a: "float" }[port] ?? "vec4";
          return { type: t, expr: port === "rgba" ? s.expr : `${s.expr}.${port}` };
        }
        default:
          unsupported.add(k);
          return { type: "float", expr: "0.0" };
      }
    }
    return { lines, out, inp, kind };
  }

  const list = [...blocks.values()];
  const frag = makeStage("fragment");
  const fragOut = list.find((b) => kind(b) === "FragmentOutput");
  const discards = list.filter((b) => kind(b) === "Discard");
  let alpha = false;
  if (fragOut) {
    const rgba = frag.inp(fragOut, "rgba"), rgb = frag.inp(fragOut, "rgb"), a = frag.inp(fragOut, "a");
    for (const d of discards) {
      const v = frag.inp(d, "value"), c = frag.inp(d, "cutoff");
      if (v && c) frag.lines.push(`if (${cast(v.expr, v.type, "float")} < ${cast(c.expr, c.type, "float")}) discard;`);
    }
    const color = rgba ? cast(rgba.expr, rgba.type, "vec4") : `vec4(${rgb ? cast(rgb.expr, rgb.type, "vec3") : "vec3(1.0)"}, ${a ? cast(a.expr, a.type, "float") : "1.0"})`;
    alpha = !!(a || (rgba && json.alphaMode !== 0));
    frag.lines.push(`ddbNodeColor = ${color};`);
  } else unsupported.add("no FragmentOutput");

  // Vertex: the model-space position the graph feeds into its World transform, if not `position`.
  let vertex = null;
  const vertOut = list.find((b) => kind(b) === "VertexOutput");
  const vert = makeStage("vertex");
  const viaWorld = (b) => {
    if (!b || kind(b) !== "Transform") return null;
    const v = b.inputs?.find((i) => i.name === "vector"), m = b.inputs?.find((i) => i.name === "transform");
    const mb = blocks.get(m?.targetBlockId);
    const isWorld =
      mb && ((kind(mb) === "Input" && mb.systemValue === 1) || kind(mb) === "Bones" || kind(mb) === "Instances");
    return isWorld ? blocks.get(v?.targetBlockId) && v : null;
  };
  if (vertOut) {
    const vp = blocks.get(vertOut.inputs?.find((i) => i.name === "vector")?.targetBlockId);
    const worldIn = viaWorld(blocks.get(vp?.inputs?.find((i) => i.name === "vector")?.targetBlockId));
    const src = worldIn && blocks.get(worldIn.targetBlockId);
    if (!worldIn) unsupported.add("vertex graph");
    else if (!(kind(src) === "Input" && src.name === "position")) {
      const p = vert.out(src, worldIn.targetConnectionName);
      vert.lines.push(`ddbNodeVertex = ${cast(p.expr, p.type, "vec3")};`);
      vertex = vert.lines.join("\n  ");
    }
  }

  return {
    fragment: frag.lines.join("\n  "),
    vertex,
    textures: textures.map(({ block, uniform, url }) => ({ block, uniform, url })),
    alpha,
    unsupported: [...unsupported],
  };
}

// Simplex noise (Ashima / Stefan Gustavson, MIT), in [-1, 1] like Babylon's SimplexPerlin3D.
export const SIMPLEX_GLSL = /* glsl */ `
vec4 ddbPermute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float ddbSimplex(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = ddbPermute(ddbPermute(ddbPermute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = 0.142857142857 * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = inversesqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;
