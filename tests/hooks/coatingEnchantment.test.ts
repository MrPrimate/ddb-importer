import { applyCoating } from "../../src/hooks/init/coatingEnchantment";

const COATING = {
  flags: { ddbimporter: { coating: { weapon: { maxQuantity: 1, damageTypes: ["piercing", "slashing"] }, consumable: { maxQuantity: 3 } } } },
};

/** An item on an actor, with the enchantments it carries and a record of the effects it deletes. */
function owned(type: string, { quantity = 1, types = ["slashing"], effects = [] as Record<string, any>[], others = [] as Record<string, any>[] } = {}) {
  const deleted: string[][] = [];
  const item: Record<string, any> = {
    type,
    system: { quantity, damage: { base: { types: new Set(types) } } },
    effects,
    deleteEmbeddedDocuments: async (_type: string, ids: string[]) => deleted.push(ids),
  };
  item.actor = { items: [item, ...others] };
  return { item, deleted };
}

describe("applyCoating", () => {
  beforeAll(() => {
    (globalThis as any).ui = { notifications: { warn: () => null } };
  });

  it("leaves enchantments that are not coatings alone", () => {
    const { item } = owned("weapon", { quantity: 5, types: ["bludgeoning"] });
    expect(applyCoating(item, { flags: {} }, "Message.a")).toBeUndefined();
  });

  it("coats one weapon of a coated damage type, or up to three pieces of ammunition", () => {
    expect(applyCoating(owned("weapon").item, COATING, "Message.a")).toBeUndefined();
    expect(applyCoating(owned("weapon", { types: ["bludgeoning"] }).item, COATING, "Message.a")).toBe(false);
    expect(applyCoating(owned("weapon", { quantity: 2 }).item, COATING, "Message.a")).toBe(false);
    expect(applyCoating(owned("consumable", { quantity: 3, types: [] }).item, COATING, "Message.a")).toBeUndefined();
    expect(applyCoating(owned("consumable", { quantity: 20, types: [] }).item, COATING, "Message.a")).toBe(false);
  });

  it("refuses a second item for the same use", () => {
    const sword = { effects: [{ id: "coat", type: "enchantment", system: { origin: { message: "Message.a" } } }] };
    expect(applyCoating(owned("weapon", { others: [sword] }).item, COATING, "Message.a")).toBe(false);
    expect(applyCoating(owned("weapon", { others: [sword] }).item, COATING, "Message.b")).toBeUndefined();
  });

  it("replaces a coating the item already carries", () => {
    const { item, deleted } = owned("weapon", { effects: [
      { id: "oldCoat", type: "enchantment", flags: { ddbimporter: { coating: {} } }, system: { origin: { message: "Message.a" } } },
      { id: "oil", type: "enchantment", flags: {}, system: { origin: {} } },
    ] });
    expect(applyCoating(item, COATING, "Message.b")).toBeUndefined();
    expect(deleted).toEqual([["oldCoat"]]);
  });
});
