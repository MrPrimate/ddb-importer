import { describe, it, expect, beforeEach } from "vitest";
import DDBMunchRun from "../../src/lib/DDBMunchRun";

interface IFakeDoc {
  documentName: string;
  uuid: string;
  pack: string | null;
  parent: IFakeDoc | null;
}

const SPELLS = "world.ddb-test-spells";
const FEATURES = "world.ddb-test-features";

function doc(documentName: string, id: string, { pack = SPELLS as string | null, parent = null as IFakeDoc | null } = {}): IFakeDoc {
  const base = pack ? `Compendium.${pack}.${documentName}.${id}` : `${documentName}.${id}`;
  return { documentName, uuid: parent ? `${parent.uuid}.${documentName}.${id}` : base, pack: parent?.pack ?? pack, parent };
}

// the client backend's hook signatures: create/delete (doc, options, userId), update (doc, change, options, userId)
function create(d: IFakeDoc, userId = "testUser") {
  Hooks.callAll(`create${d.documentName}` as any, d, {}, userId);
}
function update(d: IFakeDoc, userId = "testUser") {
  Hooks.callAll(`update${d.documentName}` as any, d, {}, {}, userId);
}
function remove(d: IFakeDoc, userId = "testUser") {
  Hooks.callAll(`delete${d.documentName}` as any, d, {}, userId);
}

let emitted: IDDBMunchCompletePayload[] = [];

beforeEach(() => {
  emitted = [];
  Hooks.on<"ddb-importer.munchComplete">("ddb-importer.munchComplete", (payload) => {
    emitted.push(payload);
  });
});

describe("DDBMunchRun", () => {
  it("reports created and updated compendium documents once the run finishes", async () => {
    const created = doc("Item", "newSpell0000000");
    const existing = doc("Item", "oldSpell0000000");
    await DDBMunchRun.wrap("spells", async () => {
      create(created);
      update(existing);
      expect(emitted).toHaveLength(0);
    });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({
      type: "spells",
      compendium: SPELLS,
      created: [created.uuid],
      updated: [existing.uuid],
      success: true,
    });
  });

  it("treats a delete and recreate of the same document as an update", async () => {
    const spell = doc("Item", "replaced0000000");
    await DDBMunchRun.wrap("spells", async () => {
      remove(spell);
      create(spell);
    });
    expect(emitted[0].created).toEqual([]);
    expect(emitted[0].updated).toEqual([spell.uuid]);
  });

  it("keeps a document created this run as created when it is later updated", async () => {
    const monster = doc("Actor", "monster00000000", { pack: "world.ddb-test-monsters" });
    const embedded = doc("Item", "monsterItem0000", { parent: monster });
    await DDBMunchRun.wrap("monsters", async () => {
      create(monster);
      create(embedded);
      update(monster);
    });
    expect(emitted[0]).toMatchObject({ created: [monster.uuid], updated: [] });
  });

  it("attributes embedded writes to their top level document", async () => {
    const monster = doc("Actor", "monster00000000", { pack: "world.ddb-test-monsters" });
    const item = doc("Item", "monsterItem0000", { parent: monster });
    const effect = doc("ActiveEffect", "effect000000000", { parent: item });
    await DDBMunchRun.wrap("monsters", async () => {
      create(item);
      remove(effect);
    });
    expect(emitted[0]).toMatchObject({ compendium: "world.ddb-test-monsters", created: [], updated: [monster.uuid] });
  });

  it("ignores documents that are not Actors or Items, and other users' writes", async () => {
    const table = doc("RollTable", "table0000000000");
    const spell = doc("Item", "otherUser000000");
    await DDBMunchRun.wrap("spells", async () => {
      create(table);
      create(spell, "someoneElse");
    });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toMatchObject({ created: [], updated: [] });
  });

  it("emits once per compendium written, with a shared run id", async () => {
    const klass = doc("Item", "class0000000000", { pack: FEATURES });
    const spell = doc("Item", "spell0000000000");
    await DDBMunchRun.wrap("classes", async () => {
      create(klass);
      create(spell);
    });
    expect(emitted.map((p) => p.compendium).sort()).toEqual([SPELLS, FEATURES].sort());
    expect(new Set(emitted.map((p) => p.runId)).size).toBe(1);
    expect(emitted.every((p) => p.type === "classes")).toBe(true);
  });

  it("reports world documents with a null compendium, unless the run excludes them", async () => {
    const actor = doc("Actor", "worldActor00000", { pack: null });
    await DDBMunchRun.wrap("worldMonsters", async () => update(actor));
    expect(emitted).toEqual([expect.objectContaining({ compendium: null, updated: [actor.uuid] })]);

    emitted = [];
    const feature = doc("Item", "charFeature0000", { pack: FEATURES });
    await DDBMunchRun.wrap("character", async () => {
      update(actor);
      create(feature);
    }, { includeWorld: false });
    expect(emitted).toEqual([expect.objectContaining({ compendium: FEATURES, created: [feature.uuid] })]);
  });

  it("still reports a run that wrote nothing", async () => {
    await DDBMunchRun.wrap("frames", async () => undefined);
    expect(emitted).toEqual([expect.objectContaining({ type: "frames", compendium: null, created: [], updated: [], success: true })]);
  });

  it("nested runs join the outer run and only the outermost emits", async () => {
    const feat = doc("Item", "feat00000000000", { pack: FEATURES });
    await DDBMunchRun.wrap("feats", async () => {
      await DDBMunchRun.wrap("classes", async () => create(feat));
      expect(emitted).toHaveLength(0);
      expect(DDBMunchRun.active).toBe(true);
    });
    expect(DDBMunchRun.active).toBe(false);
    expect(emitted).toEqual([expect.objectContaining({ type: "feats", created: [feat.uuid] })]);
  });

  it("reports a failed run with success false and rethrows", async () => {
    const spell = doc("Item", "partial00000000");
    await expect(DDBMunchRun.wrap("spells", async () => {
      create(spell);
      throw new Error("munch broke");
    })).rejects.toThrow("munch broke");
    expect(emitted).toEqual([expect.objectContaining({ success: false, created: [spell.uuid] })]);
  });

  it("marks the outer run failed when a nested run fails", async () => {
    await DDBMunchRun.wrap("classes", async () => {
      await DDBMunchRun.wrap("classes", async () => {
        throw new Error("one class failed");
      }).catch(() => undefined);
    });
    expect(emitted).toEqual([expect.objectContaining({ success: false })]);
  });

  it("keeps the outer run successful when a failed nested run sits in an optional scope", async () => {
    const spell = doc("Item", "spell0000000000");
    const monster = doc("Actor", "monster00000000");
    await DDBMunchRun.wrap("spells", async () => {
      create(spell);
      await DDBMunchRun.optional(() => DDBMunchRun.wrap("monsters", async () => {
        create(monster);
        throw new Error("no proxy access");
      })).catch(() => undefined);
    });
    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual(expect.objectContaining({ success: true }));
    expect(emitted[0].created).toEqual(expect.arrayContaining([spell.uuid, monster.uuid]));
  });

  it("still fails the outermost run when it ends with an optional scope left open", async () => {
    let release: () => void = () => undefined;
    let pending: Promise<unknown> = Promise.resolve();
    await DDBMunchRun.wrap("spells", async () => {
      pending = DDBMunchRun.optional(() => new Promise<void>((resolve) => {
        release = resolve;
      }));
      return false;
    }, { isSuccess: (ok) => ok });
    release();
    await pending;
    expect(emitted).toEqual([expect.objectContaining({ success: false })]);
  });

  it("still fails a run started inside an optional scope with no run active", async () => {
    await DDBMunchRun.optional(() => DDBMunchRun.wrap("monsters", async () => {
      throw new Error("no proxy access");
    })).catch(() => undefined);
    expect(emitted).toEqual([expect.objectContaining({ type: "monsters", success: false })]);
  });

  it("uses isSuccess for munches that report failure through their result", async () => {
    const result = await DDBMunchRun.wrap("character", async () => false, { includeWorld: false, isSuccess: (r) => r });
    expect(result).toBe(false);
    expect(emitted).toEqual([expect.objectContaining({ type: "character", success: false })]);
  });

  it("stops listening once the run has ended", async () => {
    await DDBMunchRun.wrap("spells", async () => undefined);
    emitted = [];
    create(doc("Item", "afterRun0000000"));
    await DDBMunchRun.wrap("spells", async () => undefined);
    expect(emitted).toEqual([expect.objectContaining({ created: [] })]);
  });
});
