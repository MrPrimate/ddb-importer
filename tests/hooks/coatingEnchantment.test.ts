import { applyCoating, coatingUsed, settleCoating } from "../../src/hooks/init/coatingEnchantment";

const COATING = {
  flags: { ddbimporter: { coating: { weapon: { maxQuantity: 1, damageTypes: ["piercing", "slashing"] }, consumable: { maxQuantity: 3 } } } },
};
const COAT_FLAGS = { ddbimporter: { coating: {} } };

/** An item with the enchantments it carries, its attacks' damage types, and a record of the effects it deletes. */
function item(type: string, { quantity = 1, types = ["slashing"], attackTypes = [] as string[], effects = [] as Record<string, any>[], failDelete = false } = {}) {
  const deleted: string[][] = [];
  const doc: Record<string, any> = {
    type,
    system: {
      quantity,
      damage: { base: { types: new Set(types) } },
      activities: [{ type: "attack", damage: { parts: [{ types: new Set(attackTypes) }] } }],
    },
    effects,
    deleteEmbeddedDocuments: async (_type: string, ids: string[]) => {
      if (failDelete) throw new Error("refused");
      deleted.push(ids);
    },
  };
  return { doc, deleted };
}

/** A usage card, recording the updates made to it. */
function card({ coated = false, isAuthor = true } = {}) {
  const updates: object[] = [];
  return {
    message: { uuid: "ChatMessage.a", isAuthor, flags: { ddbimporter: { coated } }, update: async (data: object) => updates.push(data) },
    updates,
  };
}

describe("applyCoating", () => {
  const warnings: string[] = [];
  beforeAll(() => {
    (globalThis as any).ui = { notifications: { warn: (text: string) => warnings.push(text) } };
    (globalThis as any).game = { user: { isGM: false } };
  });

  it("leaves enchantments that are not coatings alone", () => {
    expect(applyCoating(item("weapon", { quantity: 5, types: ["bludgeoning"] }).doc, { flags: {} }, { used: true })).toBeUndefined();
  });

  it("coats one weapon of a coated damage type, or one to three pieces of ammunition", () => {
    expect(applyCoating(item("weapon").doc, COATING)).toBeUndefined();
    expect(applyCoating(item("weapon", { types: ["bludgeoning"] }).doc, COATING)).toBe(false);
    expect(applyCoating(item("weapon", { quantity: 2 }).doc, COATING)).toBe(false);
    expect(applyCoating(item("weapon", { quantity: 0 }).doc, COATING)).toBe(false);
    expect(applyCoating(item("consumable", { quantity: 3, types: [] }).doc, COATING)).toBeUndefined();
    expect(applyCoating(item("consumable", { quantity: 20, types: [] }).doc, COATING)).toBe(false);
    expect(applyCoating(item("consumable", { quantity: 0, types: [] }).doc, COATING)).toBe(false);
  });

  it("reads a weapon's damage type from its attack when its base damage has none", () => {
    expect(applyCoating(item("weapon", { types: [], attackTypes: ["piercing"] }).doc, COATING)).toBeUndefined();
    expect(applyCoating(item("weapon", { types: [], attackTypes: [] }).doc, COATING)).toBe(false);
  });

  it("refuses a second item for the same use", () => {
    expect(applyCoating(item("weapon").doc, COATING, { used: true })).toBe(false);
  });
});

describe("coatingUsed", () => {
  let applied: Record<string, any>[] = [];
  beforeAll(() => {
    (globalThis as any).dnd5e = { registry: { enchantments: { applied: () => applied } } };
  });

  it("counts a card marked used", () => {
    applied = [];
    expect(coatingUsed({ uuid: "Activity.x" }, card({ coated: true }).message)).toBe(true);
    expect(coatingUsed({ uuid: "Activity.x" }, card().message)).toBe(false);
  });

  it("counts a coating the activity applied from the same card, on any item", () => {
    applied = [{ flags: COAT_FLAGS, system: { origin: { message: "ChatMessage.b" } } }];
    expect(coatingUsed({ uuid: "Activity.x" }, card().message)).toBe(false);
    applied.push({ flags: COAT_FLAGS, system: { origin: { message: "ChatMessage.a" } } });
    expect(coatingUsed({ uuid: "Activity.x" }, card().message)).toBe(true);
  });

  it("counts nothing without a card", () => {
    applied = [{ flags: COAT_FLAGS, system: { origin: { message: "ChatMessage.a" } } }];
    expect(coatingUsed({ uuid: "Activity.x" }, undefined)).toBe(false);
  });
});

describe("settleCoating", () => {
  beforeAll(() => {
    (globalThis as any).ui = { notifications: { warn: () => null } };
    (globalThis as any).game = { user: { isGM: false } };
  });

  const coats = () => [
    { id: "oldCoat", type: "enchantment", flags: COAT_FLAGS },
    { id: "newCoat", type: "enchantment", flags: COAT_FLAGS },
    { id: "oil", type: "enchantment", flags: {} },
  ];

  it("marks the card used and removes the item's earlier coating once the new one lands", async () => {
    const { doc, deleted } = item("weapon", { effects: coats() });
    const { message, updates } = card();
    await settleCoating(doc, { id: "newCoat", flags: COAT_FLAGS }, message);
    expect(updates).toEqual([{ "flags.ddbimporter.coated": true }]);
    expect(deleted).toEqual([["oldCoat"]]);
  });

  it("does nothing when dnd5e failed to create the coating", async () => {
    const { doc, deleted } = item("weapon", { effects: coats() });
    const { message, updates } = card();
    await settleCoating(doc, null, message);
    expect(updates).toEqual([]);
    expect(deleted).toEqual([]);
  });

  it("leaves a card it may not update alone, and survives a refused delete", async () => {
    const { doc } = item("weapon", { effects: coats(), failDelete: true });
    const { message, updates } = card({ isAuthor: false });
    await expect(settleCoating(doc, { id: "newCoat", flags: COAT_FLAGS }, message)).resolves.toBeUndefined();
    expect(updates).toEqual([]);
  });
});
