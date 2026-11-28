import { describe, it, expect, afterEach } from "vitest";
import DDBItemImporter from "../../src/lib/DDBItemImporter";
import CompendiumHelper from "../../src/lib/CompendiumHelper";
import DDBEffectImporter from "../../src/lib/DDBEffectImporter";
import utils from "../../src/lib/Utils";

/**
 * Spells and some other documents carry deterministic ids. When the name and flag match against
 * the pack index misses (the index lost its match flags, or another item shares the id), the
 * create pass must not create over the id: Foundry 14.371+ rejects a keepId create over an
 * existing document, where earlier builds silently replaced it.
 */

const originals = {
  getCompendiumType: CompendiumHelper.getCompendiumType,
  getSetting: utils.getSetting,
  importStandaloneEffects: DDBEffectImporter.importStandaloneEffects,
  game: (globalThis as any).game,
  Hooks: (globalThis as any).Hooks,
};

afterEach(() => {
  CompendiumHelper.getCompendiumType = originals.getCompendiumType;
  utils.getSetting = originals.getSetting;
  DDBEffectImporter.importStandaloneEffects = originals.importStandaloneEffects;
  (globalThis as any).game = originals.game;
  (globalThis as any).Hooks = originals.Hooks;
});

const SPELL_ID = "ddbFireBolt00000";
const spell = (flags: Record<string, unknown> = { is2014: false, is2024: true }) => ({
  _id: SPELL_ID,
  name: "Fire Bolt",
  type: "spell",
  flags: { ddbimporter: { ...flags } },
});

/**
 * Build an importer over a pack holding `held` under SPELL_ID, indexed without its flags the way
 * a narrower getIndex call leaves it, so the name and flag match never finds it.
 */
function makeImporter(held: any | null) {
  const updated: any[] = [];
  const document = held
    ? {
      ...held,
      update: async (data: any) => {
        updated.push(data);
        return document;
      },
    }
    : null;
  const index = new Map<string, any>(held ? [[SPELL_ID, { _id: SPELL_ID, name: held.name }]] : []);
  const compendium = {
    metadata: { id: "test.spells" },
    configure: () => undefined,
    index,
    getDocument: async (id: string) => (id === SPELL_ID ? document : null),
  };
  CompendiumHelper.getCompendiumType = (() => compendium) as unknown as typeof CompendiumHelper.getCompendiumType;
  utils.getSetting = (() => false) as unknown as typeof utils.getSetting;
  DDBEffectImporter.importStandaloneEffects = async () => undefined;
  (globalThis as any).game = { ...(originals.game ?? {}), user: { isGM: true } };
  (globalThis as any).Hooks = { callAll: () => true };

  const importer = new DDBItemImporter<any>("spells", [spell()], {
    useCompendiumFolders: false,
    matchFlags: ["is2014", "is2024"],
  });
  importer.compendiumIndex = { filter: (fn: (i: any) => boolean) => [...index.values()].filter(fn) } as any;
  importer.getFilteredItemDocuments = async () => [];
  importer.purgeEmbeddedDocuments = async () => undefined;
  const created: any[] = [];
  importer.createCompendiumItem = async function (item: any) {
    this.currentDocumentCount++;
    created.push(foundry.utils.deepClone(item));
    return item;
  };
  return { importer, created, updated };
}

describe("DDBItemImporter create pass over a taken id", () => {

  it("creates under the item's own id when the id is free", async () => {
    const { importer, created, updated } = makeImporter(null);

    await importer.updateCompendium(true);

    expect(created.map((i) => i._id)).toEqual([SPELL_ID]);
    expect(updated).toEqual([]);
  });

  it("updates the same item in place when updates are on", async () => {
    const { importer, created, updated } = makeImporter(spell());

    await importer.updateCompendium(true);

    expect(created).toEqual([]);
    expect(updated.map((i) => i._id)).toEqual([SPELL_ID]);
  });

  it("leaves the same item alone when updates are off", async () => {
    const { importer, created, updated } = makeImporter(spell());

    await importer.updateCompendium(false);

    expect(created).toEqual([]);
    expect(updated).toEqual([]);
  });

  it("creates a different item sharing the id under a new id", async () => {
    // the 2014 printing holds the id the 2024 item would be created under
    const { importer, created, updated } = makeImporter(spell({ is2014: true, is2024: false }));

    await importer.updateCompendium(true);

    expect(updated).toEqual([]);
    expect(created).toHaveLength(1);
    expect(created[0].name).toBe("Fire Bolt");
    expect(created[0]._id).toBeUndefined();
  });
});
