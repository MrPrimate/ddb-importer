// DDB custom shaders, plain GLSL run inside the three material's fragment shader:
// - shader materials (manifest `shader` + `uniforms`, Archmage's Favor's faces), written for DDB's
//   shared vertex shader (vUv, vNormal, vViewPosition);
// - procedural textures (a texture resource { shader, uniforms } with a `pixelShader`, Everlasting
//   Rime's emissive), which only read vUV: called per fragment instead of sampling a texture.
//
// The source's `main` becomes a function writing to an output colour. Its uniforms are renamed so
// they cannot clash with three's, and its varyings map to ours: vUv/vUV -> the first UV set,
// vNormal -> three's view-space normal, vViewPosition -> view-space position in DDB units. The
// callers (material.mjs) set the uniforms DDB's code drives (time, die type and value, the
// last roll event).

const TYPES = new Set(["float", "int", "vec2", "vec3", "vec4", "sampler2D", "bool"]);

/**
 * Returns { code, uniforms: [{ name, type, glslName }] } or { error }. `prefix` keeps several
 * shaders in one material apart: uniforms become <prefix>_<name>, main becomes <prefix>Main.
 */
export function compileCustomShader(source, prefix = "ddbS") {
  const uniforms = [];
  let code = String(source)
    .replace(/^\s*precision\s+\w+\s+\w+\s*;\s*$/gm, "")
    .replace(/^\s*uniform\s+(\w+)\s+(\w+)\s*;\s*$/gm, (_, type, name) => {
      uniforms.push({ name, type, glslName: `${prefix}_${name}` });
      return "";
    })
    .replace(/^\s*varying\s+\w+\s+\w+\s*;\s*$/gm, "");
  if (uniforms.some((u) => !TYPES.has(u.type))) return { error: `uniform type ${uniforms.find((u) => !TYPES.has(u.type)).type}` };
  if (!(/void\s+main\s*\(\s*(void)?\s*\)/).test(code)) return { error: "no main" };
  for (const u of uniforms) code = code.replace(new RegExp(`\\b${u.name}\\b`, "g"), u.glslName);
  code = code
    .replace(/\bv(Uv|UV)\b/g, "vDdbUv")
    .replace(/\bvNormal\b/g, "ddbSNormal")
    .replace(/\bvViewPosition\b/g, "ddbSViewPosition")
    .replace(/\bgl_FragColor\b/g, "ddbSOut")
    .replace(/void\s+main\s*\(\s*(void)?\s*\)/, `void ${prefix}Main(inout vec4 ddbSOut, vec3 ddbSNormal, vec3 ddbSViewPosition)`);
  return { code, uniforms };
}
