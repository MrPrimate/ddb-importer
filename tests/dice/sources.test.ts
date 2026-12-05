// The picker's proxy downloads (vendor/dice-ddb-nice/picker/sources.mjs): which files Foundry will
// store as they are, failed uploads, and registry.json staying whole when downloads overlap.
import { ProxySource, renameReferences, storedPath, uploadable } from "../../vendor/dice-ddb-nice/picker/sources.mjs";

// game.modules as Foundry's Collection: get(id) -> the module, or undefined.
const modules = (entries: Record<string, object>) => ({ get: (id: string) => entries[id] });
import { deriveSet } from "../../vendor/dice-ddb-nice/derive/from-model.mjs";

vi.mock("../../vendor/dice-ddb-nice/derive/from-model.mjs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../vendor/dice-ddb-nice/derive/from-model.mjs")>()),
  deriveSet: vi.fn(async () => ({ dice: { d20: { faces: [] } }, failed: {} })),
}));

const PROXY = "https://proxy.test";
const UPLOADABLE = { glb: "model/gltf-binary", json: "application/json", jpg: "image/jpeg", txt: "text/plain" };

interface ISetFiles {
  manifestPath: string;
  files: string[];
  manifest: Record<string, unknown>;
}

const SETS: Record<string, ISetFiles> = {
  "00101": {
    manifestPath: "bundles/rime/manifest.json",
    files: ["bundles/rime/d20.glb", "bundles/rime/shaders/emissive.frag", "shaders/default.vert"],
    manifest: {
      setName: "Rime",
      resources: {
        models: { d20: "d20.glb" },
        shaders: { emissive: { fragmentShader: "shaders/emissive.frag", vertexShader: "/shaders/default.vert" } },
      },
    },
  },
  "00102": {
    manifestPath: "bundles/basic/manifest.json",
    // As many files as 00101, so overlapping downloads reach the registry at the same moment.
    files: ["bundles/basic/d20.glb", "bundles/basic/d4.glb", "bundles/basic/d6.glb"],
    manifest: { setName: "Basic", resources: { models: { d20: "d20.glb" } } },
  },
};

const set = (id: string) => {
  const { manifestPath } = SETS[id];
  const i = manifestPath.lastIndexOf("/");
  return { id, name: id, fullName: `Set ${id}`, familyName: "Test", avatarUrl: "", bundlePath: manifestPath.slice(8, i), manifest: manifestPath.slice(i + 1) };
};

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }));
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
// The shared mock from tests/_setup, kept before foundry is stubbed per test below.
const { Semaphore } = foundry.utils;

describe("dice proxy downloads", () => {
  let store: Map<string, File>;
  let refuse: (path: string) => boolean;

  beforeEach(() => {
    store = new Map();
    refuse = () => false;
    vi.stubGlobal("CONST", { UPLOADABLE_FILE_EXTENSIONS: UPLOADABLE });
    vi.stubGlobal("game", { dice3d: { DiceFactory: { loaderGLTF: {} } }, modules: modules({ "dice-so-nice": { active: true } }) });
    vi.stubGlobal("foundry", {
      utils: { Semaphore },
      applications: {
        apps: {
          FilePicker: {
            implementation: {
              createDirectory: vi.fn(async () => ({})),
              upload: vi.fn(async (_source: string, dir: string, file: File) => {
                // Real uploads are network round trips: let overlapping downloads interleave.
                await tick();
                const path = `${dir}/${file.name}`;
                if (refuse(path)) return false;
                store.set(path, file);
                return { path };
              }),
            },
          },
        },
      },
    });
    vi.stubGlobal("fetch", vi.fn(async (input: string, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith(PROXY)) {
        const body = JSON.parse(String(init?.body ?? "{}"));
        if (url.endsWith("/proxy/dice/manifest")) {
          const { manifestPath, files } = SETS[body.setId];
          return ok({ manifestPath, files });
        }
        if (url.endsWith("/proxy/dice/overrides")) return ok({});
        if (url.endsWith("/proxy/dice/file")) {
          const entry = Object.values(SETS).find((s) => s.manifestPath === body.path);
          return new Response(entry ? JSON.stringify(entry.manifest) : `file ${body.path}`);
        }
        if (url.endsWith("/proxy/dice/catalog")) {
          return ok({ sets: Object.entries(SETS).map(([id, s]) => ({ id, manifestUrl: `/${s.manifestPath}`, owned: true })) });
        }
      }
      if (url.includes("derive/")) return new Response(JSON.stringify({ sets: {} }));
      if (init?.method === "HEAD") return new Response(null, { status: 200 });
      const stored = store.get(url);
      return stored ? new Response(await stored.text()) : new Response(null, { status: 404 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const source = () => new ProxySource({ proxyUrl: PROXY, credentials: () => ({ cobalt: "c", betaKey: "k" }) });
  const registry = async () => JSON.parse(await store.get("ddb-dice/registry.json")!.text()) as { sets: { id: string }[] };

  it("knows which files Foundry stores as they are", () => {
    expect(uploadable("bundles/rime/d20.glb")).toBe(true);
    expect(uploadable("bundles/rime/manifest.json")).toBe(true);
    expect(uploadable("bundles/rime/shaders/emissive.frag")).toBe(false);
    expect(uploadable("shaders/default.vert")).toBe(false);
    expect(storedPath("shaders/default.vert")).toBe("shaders/default.vert.txt");
    expect(storedPath("bundles/rime/d20.glb")).toBe("bundles/rime/d20.glb");
  });

  it("points manifest references at renamed files, relative or root-relative", () => {
    const out = renameReferences(SETS["00101"].manifest, new Set(["emissive.frag", "default.vert"])) as typeof SETS["00101"]["manifest"];
    expect(out).toEqual({
      setName: "Rime",
      resources: {
        models: { d20: "d20.glb" },
        shaders: { emissive: { fragmentShader: "shaders/emissive.frag.txt", vertexShader: "/shaders/default.vert.txt" } },
      },
    });
  });

  it("stores shaders as .txt and rewrites the stored manifest to match", async () => {
    await source().downloadSet(set("00101"));
    expect(store.has("ddb-dice/bundles/rime/shaders/emissive.frag.txt")).toBe(true);
    expect(store.has("ddb-dice/shaders/default.vert.txt")).toBe(true);
    expect(store.get("ddb-dice/shaders/default.vert.txt")!.type).toBe("text/plain");
    const manifest = JSON.parse(await store.get("ddb-dice/bundles/rime/manifest.json")!.text());
    expect(manifest.resources.shaders.emissive.fragmentShader).toBe("shaders/emissive.frag.txt");
    expect((await registry()).sets.map((s) => s.id)).toEqual(["00101"]);
  });

  it("fails the download, and registers nothing, when Foundry refuses a file", async () => {
    refuse = (path) => path.endsWith("d20.glb");
    await expect(source().downloadSet(set("00102"))).rejects.toThrow("Foundry did not store ddb-dice/bundles/basic/d20.glb");
    expect(store.has("ddb-dice/registry.json")).toBe(false);
    expect(store.has("ddb-dice/bundles/basic/manifest.json")).toBe(false);
  });

  it("fails the download, and registers nothing, when no die gets a collider", async () => {
    vi.mocked(deriveSet).mockResolvedValueOnce({ dice: {}, failed: { d20: "no body" } });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(source().downloadSet(set("00102"))).rejects.toThrow("no collider could be derived");
    warn.mockRestore();
    expect(store.has("ddb-dice/registry.json")).toBe(false);
  });

  it("reads the collider rules from the asset folder it was given, not the running copy's", async () => {
    const s = new ProxySource({
      proxyUrl: PROXY, credentials: () => ({ cobalt: "c", betaKey: "k" }), assetRoot: "modules/ddb-importer/vendor/dice-ddb-nice/",
    });
    await s.downloadSet(set("00102"));
    const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url)).filter((url) => url.includes("derive/"));
    expect(urls.sort()).toEqual([
      "modules/ddb-importer/vendor/dice-ddb-nice/derive/hints.json",
      "modules/ddb-importer/vendor/dice-ddb-nice/derive/template.json",
    ]);
  });

  it("names the step and file a failed download stopped at", async () => {
    refuse = (path) => path.endsWith("d20.glb");
    await expect(source().downloadSet(set("00102"))).rejects.toThrow(
      "downloading files: bundles/basic/d20.glb: Foundry did not store ddb-dice/bundles/basic/d20.glb",
    );
  });

  it("loads the models with Polyhedron's loader when Dice So Nice is off", async () => {
    const loader = {};
    const loaders = vi.fn(async () => ({ loader }));
    vi.stubGlobal("game", { dice3d: { DiceFactory: { systems: {} } }, modules: modules({ "polyhedron-3d-dice": { active: true, API: { loaders } } }) });
    await source().downloadSet(set("00102"));
    expect(loaders).toHaveBeenCalled();
    expect((await registry()).sets.map((s) => s.id)).toEqual(["00102"]);
  });

  it("fails the collider step, naming why, with neither Dice So Nice nor Polyhedron", async () => {
    vi.stubGlobal("game", { modules: modules({}) });
    await expect(source().downloadSet(set("00102"))).rejects.toThrow("deriving colliders: loading the dice models needs Dice So Nice or Polyhedron active");
  });

  it("keeps both sets in the registry when two downloads overlap", async () => {
    const s = source();
    await Promise.all([s.downloadSet(set("00101")), s.downloadSet(set("00102"))]);
    expect((await registry()).sets.map((x) => x.id)).toEqual(["00101", "00102"]);
  });

  it("counts a set as downloaded once it is in the registry", async () => {
    const s = source();
    await s.downloadSet(set("00102"));
    const listed = await s.listSets();
    expect(listed.find((x: { id: string }) => x.id === "00102")?.downloaded).toBe(true);
    expect(listed.find((x: { id: string }) => x.id === "00101")?.downloaded).toBe(false);
  });
});
