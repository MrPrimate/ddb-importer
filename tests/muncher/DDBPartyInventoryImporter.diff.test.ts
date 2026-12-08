import { afterAll, beforeAll, describe, expect, it } from "vitest";
import DDBPartyInventoryImporter from "../../src/muncher/DDBPartyInventoryImporter";

function partyItem(id: string, partyId: number | null, type: string, system: Record<string, unknown> = {}) {
  const flags = { ddbimporter: partyId === null ? {} : { partyItem: true, ddbPartyItemId: partyId } };
  return {
    id,
    name: `Old ${id}`,
    type,
    system,
    flags,
    toObject: () => ({ _id: id, name: `Old ${id}`, type, system, flags }),
  };
}

function payload(partyId: number, type: string, system: Record<string, unknown> = { quantity: 1 }) {
  return {
    name: `Item ${partyId}`,
    type,
    system,
    flags: { ddbimporter: { partyItem: true, ddbPartyItemId: partyId } },
  };
}

describe("DDBPartyInventoryImporter.diffExistingItems", () => {
  it("updates a matched item of the same type in place", () => {
    const actor = { items: [partyItem("a1", 11, "loot")] };
    const { updates, creates, deleteIds } = DDBPartyInventoryImporter.diffExistingItems(actor, [payload(11, "loot")]);
    expect(creates).toEqual([]);
    expect(deleteIds).toEqual([]);
    expect(updates).toHaveLength(1);
    expect(updates[0]._id).toBe("a1");
    expect(updates[0].system).toEqual({ quantity: 1 });
  });

  it("sets aside for replacement an item a re-munch gave another type", () => {
    const actor = { items: [partyItem("a1", 11, "consumable")] };
    const system = { quantity: 3, weight: { value: 0 } };
    const { updates, creates, deleteIds, replacements } = DDBPartyInventoryImporter.diffExistingItems(actor, [payload(11, "loot", system)]);
    expect(updates).toEqual([]);
    expect(creates).toEqual([]);
    expect(deleteIds).toEqual([]);
    expect(replacements).toHaveLength(1);
    expect(replacements[0]).toMatchObject({ _id: "a1", type: "loot", system });
  });

  it("keeps a typed item's type when its compendium lookup missed and the payload is a loot stub", () => {
    const actor = { items: [partyItem("a1", 11, "weapon")] };
    const stub = payload(11, "loot");
    stub.flags.ddbimporter = { ...stub.flags.ddbimporter, fallback: true } as any;
    const { updates, replacements } = DDBPartyInventoryImporter.diffExistingItems(actor, [stub]);
    expect(replacements).toEqual([]);
    expect(updates).toEqual([expect.objectContaining({ _id: "a1", type: "weapon" })]);
  });

  it("creates unmatched payloads and deletes party items DDB no longer lists", () => {
    const actor = { items: [partyItem("a1", 11, "loot")] };
    const { updates, creates, deleteIds } = DDBPartyInventoryImporter.diffExistingItems(actor, [payload(12, "loot")]);
    expect(updates).toEqual([]);
    expect(creates).toHaveLength(1);
    expect(deleteIds).toEqual(["a1"]);
  });
});

describe("DDBPartyInventoryImporter.applyToActor", () => {
  class ForcedReplacement {
    constructor(public value: unknown) {}

    static create(value: unknown) {
      return new ForcedReplacement(value);
    }
  }

  const data = (globalThis as any).foundry.data;
  const resolveItem = DDBPartyInventoryImporter.resolveItem;
  let previous: unknown;

  beforeAll(() => {
    previous = data.operators;
    data.operators = { ForcedReplacement };
    // every item resolves to a loot compendium document, as after a re-munch
    DDBPartyInventoryImporter.resolveItem = async (ddbItem: any) => ({
      name: ddbItem.definition.name, type: "loot", system: { quantity: 1 }, effects: [], flags: {},
    }) as any;
  });

  afterAll(() => {
    data.operators = previous;
    DDBPartyInventoryImporter.resolveItem = resolveItem;
  });

  /** A group actor that applies its writes to `items`; `veto` makes a preUpdate hook refuse those ids. */
  function stubActor(items: any[], { veto = [] as string[] } = {}) {
    const calls: [string, ...any[]][] = [];
    const actor = {
      calls,
      name: "Party",
      type: "group",
      items,
      deleteEmbeddedDocuments: async (_type: string, ids: string[]) => {
        calls.push(["delete", ids]);
        actor.items = actor.items.filter((item) => !ids.includes(item.id));
        return ids.map((id) => ({ id }));
      },
      createEmbeddedDocuments: async (_type: string, docs: any[]) => {
        calls.push(["create", docs]);
        return docs.map((doc) => ({ id: doc._id ?? "new" }));
      },
      updateEmbeddedDocuments: async (_type: string, changes: any[]) => {
        calls.push(["update", changes]);
        const applied = changes.filter((change) => !veto.includes(change._id));
        for (const change of applied) {
          const item = actor.items.find((candidate) => candidate.id === change._id);
          if (!item) continue;
          if (change.type) item.type = change.type;
          if (change.system instanceof ForcedReplacement) item.system = change.system.value;
          if ("system.container" in change) item.system = { ...item.system, container: change["system.container"] };
        }
        return applied.map((change) => ({ id: change._id }));
      },
      update: async (...args: any[]) => calls.push(["actor", ...args]),
    };
    return actor;
  }

  const inventory = (...ids: number[]) => ({
    partyItems: ids.map((id) => ({ id, quantity: 1, definition: { id: id * 10, name: `Item ${id}` } })),
  }) as any;

  it("changes a type-changed item in place, replacing its system and effects", async () => {
    const actor = stubActor([partyItem("a1", 11, "consumable", { uses: { max: "3" } }), partyItem("b2", 12, "loot")]);
    const result = await DDBPartyInventoryImporter.applyToActor(actor, inventory(11, 12), { syncCurrency: false });
    const [replace, update] = actor.calls.filter(([kind]) => kind === "update");
    expect(replace[1]).toHaveLength(1);
    expect(replace[1][0]).toMatchObject({ _id: "a1", type: "loot" });
    expect(replace[1][0].system).toBeInstanceOf(ForcedReplacement);
    expect(replace[1][0].effects).toBeInstanceOf(ForcedReplacement);
    expect(update[1]).toEqual([expect.objectContaining({ _id: "b2" })]);
    expect(actor.items.find((item) => item.id === "a1")).toMatchObject({ type: "loot" });
    expect(actor.calls.some(([kind]) => kind === "delete")).toBe(false);
    expect(result).toEqual({ creates: 0, updates: 2, deletes: 0 });
  });

  it("leaves an item whose type change was refused as it was, and does not count it", async () => {
    const actor = stubActor([partyItem("a1", 11, "consumable")], { veto: ["a1"] });
    const result = await DDBPartyInventoryImporter.applyToActor(actor, inventory(11), { syncCurrency: false });
    expect(actor.items).toEqual([expect.objectContaining({ id: "a1", type: "consumable" })]);
    expect(result.updates).toBe(0);
  });

  it("names the new type before the forced system, and replaces the flags keeping only other modules' groups", async () => {
    const book = partyItem("a1", 11, "equipment");
    Object.assign(book.flags, { dnd5e: { riders: { activity: ["x"] } }, "other-module": { pinned: true } });
    const actor = stubActor([book]);
    await DDBPartyInventoryImporter.applyToActor(actor, inventory(11), { syncCurrency: false });
    const [replace] = actor.calls.filter(([kind]) => kind === "update");
    const change = replace[1][0];
    expect(Object.keys(change).indexOf("type")).toBeLessThan(Object.keys(change).indexOf("system"));
    expect(change.flags).toBeInstanceOf(ForcedReplacement);
    expect(change.flags.value).toEqual({
      "other-module": { pinned: true },
      ddbimporter: expect.objectContaining({ partyItem: true, ddbPartyItemId: 11 }),
    });
  });

  it("moves items out of a container that is no longer one, but not out of a container whose change was refused", async () => {
    const make = () => [partyItem("box", 11, "container"), partyItem("kid", null, "loot", { container: "box" })];
    const actor = stubActor(make());
    await DDBPartyInventoryImporter.applyToActor(actor, inventory(11), { syncCurrency: false, removeMissing: false });
    expect(actor.items.find((item) => item.id === "kid")?.system.container).toBeNull();

    const refused = stubActor(make(), { veto: ["box"] });
    await DDBPartyInventoryImporter.applyToActor(refused, inventory(11), { syncCurrency: false, removeMissing: false });
    expect(refused.items.find((item) => item.id === "kid")?.system.container).toBe("box");
  });

  it("counts the removals Foundry made, and none when missing items are kept", async () => {
    const kept = stubActor([partyItem("a1", 11, "loot")]);
    expect((await DDBPartyInventoryImporter.applyToActor(kept, inventory(), { syncCurrency: false, removeMissing: false })).deletes).toBe(0);
    expect(kept.calls.some(([kind]) => kind === "delete")).toBe(false);
    const removed = stubActor([partyItem("a1", 11, "loot")]);
    expect((await DDBPartyInventoryImporter.applyToActor(removed, inventory(), { syncCurrency: false })).deletes).toBe(1);
  });
});
