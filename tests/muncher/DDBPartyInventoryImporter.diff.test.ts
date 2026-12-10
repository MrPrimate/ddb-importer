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

  it("skips an item a re-munch gave another type", () => {
    const actor = { items: [partyItem("a1", 11, "consumable")] };
    const { updates, creates, deleteIds, skipped } = DDBPartyInventoryImporter.diffExistingItems(actor, [payload(11, "loot")]);
    expect(updates).toEqual([]);
    expect(creates).toEqual([]);
    expect(deleteIds).toEqual([]);
    expect(skipped).toEqual([expect.objectContaining({ id: "a1" })]);
  });

  it("keeps a typed item's type when its compendium lookup missed and the payload is a loot stub", () => {
    const actor = { items: [partyItem("a1", 11, "weapon")] };
    const stub = payload(11, "loot");
    stub.flags.ddbimporter = { ...stub.flags.ddbimporter, fallback: true } as any;
    const { updates, skipped } = DDBPartyInventoryImporter.diffExistingItems(actor, [stub]);
    expect(skipped).toEqual([]);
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
  const resolveItem = DDBPartyInventoryImporter.resolveItem;

  beforeAll(() => {
    // every item resolves to a loot compendium document, as after a re-munch
    DDBPartyInventoryImporter.resolveItem = async (ddbItem: any) => ({
      name: ddbItem.definition.name, type: "loot", system: { quantity: 1 }, effects: [], flags: {},
    }) as any;
  });

  afterAll(() => {
    DDBPartyInventoryImporter.resolveItem = resolveItem;
  });

  /** A group actor that records and applies its writes to `items`. */
  function stubActor(items: any[]) {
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
        return changes.map((change) => ({ id: change._id }));
      },
      update: async (...args: any[]) => calls.push(["actor", ...args]),
    };
    return actor;
  }

  const inventory = (...ids: number[]) => ({
    partyItems: ids.map((id) => ({ id, quantity: 1, definition: { id: id * 10, name: `Item ${id}` } })),
  }) as any;

  it("leaves a type-changed item alone and updates the rest", async () => {
    const actor = stubActor([partyItem("a1", 11, "consumable"), partyItem("b2", 12, "loot")]);
    const result = await DDBPartyInventoryImporter.applyToActor(actor, inventory(11, 12), { syncCurrency: false });
    const updates = actor.calls.filter(([kind]) => kind === "update");
    expect(updates).toEqual([["update", [expect.objectContaining({ _id: "b2" })]]]);
    expect(result).toEqual({ creates: 0, updates: 1, deletes: 0 });
  });

  it("counts the removals Foundry made, and none when missing items are kept", async () => {
    const kept = stubActor([partyItem("a1", 11, "loot")]);
    expect((await DDBPartyInventoryImporter.applyToActor(kept, inventory(), { syncCurrency: false, removeMissing: false })).deletes).toBe(0);
    expect(kept.calls.some(([kind]) => kind === "delete")).toBe(false);
    const removed = stubActor([partyItem("a1", 11, "loot")]);
    expect((await DDBPartyInventoryImporter.applyToActor(removed, inventory(), { syncCurrency: false })).deletes).toBe(1);
  });
});

describe("DDBPartyInventoryImporter.resolveItem", () => {
  const loadItemLookup = DDBPartyInventoryImporter.loadItemLookup;

  afterAll(() => {
    DDBPartyInventoryImporter.loadItemLookup = loadItemLookup;
  });

  it("loads the compendium lookup once per shared cache", async () => {
    let loads = 0;
    const compendium = { getDocument: async (id: string) => ({ toObject: () => ({ _id: id, name: `Doc ${id}` }) }) };
    DDBPartyInventoryImporter.loadItemLookup = async () => {
      loads++;
      return { compendium, idByDDBId: new Map<unknown, string>([[110, "doc110"]]) } as any;
    };
    const cache = {};
    const found = await DDBPartyInventoryImporter.resolveItem({ id: 1, definition: { id: 110 } } as any, cache);
    const missed = await DDBPartyInventoryImporter.resolveItem({ id: 2, definition: { id: 120 } } as any, cache);
    expect(found).toEqual({ _id: "doc110", name: "Doc doc110" });
    expect(missed).toBeNull();
    expect(loads).toBe(1);
  });
});
