// DSN bundles its own three.js and does not export it. Importing another copy would give
// textures and colours from a different three instance, so textures are loaded through DSN's own
// GLTFLoader (one in-memory glTF per DDB set listing every texture). They get glTF conventions
// for free (flipY false, repeat wrap, ImageBitmap decoding where supported). Other three classes
// are taken from objects DSN hands us (material.color.constructor and so on).

function parseGltf(loader, json, path = "") {
  return new Promise((resolve, reject) => loader.parse(JSON.stringify(json), path, resolve, reject));
}

// three r152+ colour space ids (plain strings, so no need for the constants).
const SRGB = "srgb";
const NO_COLOR_SPACE = "";

/**
 * Lazily loads textures for one DDB set through DSN's GLTFLoader (or the given loader, from
 * another renderer's three: Polyhedron's).
 * get(url, { srgb }) returns a Promise<Texture>; repeat calls share one load per (url, srgb).
 * peek(url, { srgb }) returns the texture once that load is done, else null.
 */
export class TextureBank {
  constructor(dice3d, urls, loader = null) {
    this.dice3d = dice3d;
    this.loader = loader;
    this.urls = [...new Set(urls)];
    this.cache = new Map();
    this.loaded = new Map();
    this.parserPromise = null;
  }

  parser() {
    this.parserPromise ??= parseGltf(this.loader ?? this.dice3d.DiceFactory.loaderGLTF, {
      asset: { version: "2.0" },
      images: this.urls.map((uri) => ({ uri })),
      samplers: [{}],
      textures: this.urls.map((_, i) => ({ source: i, sampler: 0 })),
    }).then((gltf) => gltf.parser);
    return this.parserPromise;
  }

  get(url, { srgb = false } = {}) {
    const key = `${srgb ? "s" : "l"}|${url}`;
    if (!this.cache.has(key)) {
      const index = this.urls.indexOf(url);
      if (index < 0) return Promise.reject(new Error(`texture not in bank: ${url}`));
      this.cache.set(key, (async () => {
        // The parser caches by index; clone so sRGB and linear uses do not fight over one object.
        const base = await (await this.parser()).getDependency("texture", index);
        if (!base) throw new Error(`texture failed to load: ${url}`);
        const tex = base.clone();
        tex.colorSpace = srgb ? SRGB : NO_COLOR_SPACE;
        tex.anisotropy = this.dice3d?.box?.anisotropy ?? 1;
        tex.needsUpdate = true;
        this.loaded.set(key, tex);
        return tex;
      })());
    }
    return this.cache.get(key);
  }

  peek(url, { srgb = false } = {}) {
    return this.loaded.get(`${srgb ? "s" : "l"}|${url}`) ?? null;
  }
}
