import { applyCoating, coatingUsed, markCoatedCard, settleCoating } from "../../src/hooks/init/coatingEnchantment";

const COATING = {
  flags: { ddbimporter: { coating: { weapon: { maxQuantity: 1, damageTypes: ["piercing", "slashing"] }, consumable: { maxQuantity: 3 } } } },
};
const COAT_FLAGS = { ddbimporter: { coating: {} } };

/** An item with the enchantments it carries, its attacks' damage types, and a record of the effects it deletes. */
function item(type: string, { quantity = 1, types = ["slashing"], attackTypes = [] as string[], effects = [] as Record<string, any>[], failDelete = false, dependentOn = "" } = {}) {
  const deleted: string[][] = [];
  const updates: [object, object][] = [];
  const doc: Record<string, any> = {
    flags: dependentOn ? { dnd5e: { dependentOn } } : {},
    update: async (data: object, options: object) => updates.push([data, options]),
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
  return { doc, deleted, updates };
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
  });

  const coats = () => [
    { id: "oldCoat", type: "enchantment", flags: COAT_FLAGS, _stats: { createdTime: 1 } },
    { id: "newCoat", type: "enchantment", flags: COAT_FLAGS, _stats: { createdTime: 2 } },
    { id: "laterCoat", type: "enchantment", flags: COAT_FLAGS, _stats: { createdTime: 3 } },
    { id: "oil", type: "enchantment", flags: {}, _stats: { createdTime: 0 } },
  ];
  const created = { id: "newCoat", flags: COAT_FLAGS, _stats: { createdTime: 2 } };

  it("removes the item's coatings created before the new one, leaving a later use's coat", async () => {
    const { doc, deleted, updates } = item("weapon", { effects: coats() });
    await settleCoating(doc, created);
    expect(deleted).toEqual([["oldCoat"]]);
    expect(updates).toEqual([]);
  });

  it("moves a compendium copy's dependency to the new coating before removing the old one", async () => {
    const { doc, deleted, updates } = item("weapon", { effects: coats(), dependentOn: ".ActiveEffect.oldCoat" });
    await settleCoating(doc, created);
    expect(updates).toEqual([[{ "flags.dnd5e.dependentOn": ".ActiveEffect.newCoat" }, { ddbimporter: { previousDependentOn: ".ActiveEffect.oldCoat" } }]]);
    expect(deleted).toEqual([["oldCoat"]]);
  });

  it("does nothing when dnd5e failed to create the coating", async () => {
    const { doc, deleted } = item("weapon", { effects: coats() });
    await settleCoating(doc, null);
    expect(deleted).toEqual([]);
  });

  it("survives a refused delete", async () => {
    const { doc } = item("weapon", { effects: coats(), failDelete: true });
    await expect(settleCoating(doc, created)).resolves.toBeUndefined();
  });
});

describe("markCoatedCard", () => {
  let cardMessage: ReturnType<typeof card>;
  beforeAll(() => {
    (globalThis as any).fromUuidSync = () => cardMessage.message;
  });
  const coat = { type: "enchantment", flags: COAT_FLAGS, system: { origin: { message: "ChatMessage.a" } } };
  const users = (activeGM: string | null, me: string) => {
    (globalThis as any).game = { user: { id: me }, users: { activeGM: activeGM ? { id: activeGM } : null } };
  };

  it("is written by the active GM alone, whoever applied the coat or wrote the card", async () => {
    cardMessage = card({ isAuthor: false });
    users("gm", "player");
    await markCoatedCard(coat, "player");
    expect(cardMessage.updates).toEqual([]);
    users("gm", "gm");
    await markCoatedCard(coat, "player");
    expect(cardMessage.updates).toEqual([{ "flags.ddbimporter.coated": true }]);
  });

  it("is written by the applying author when no GM is active", async () => {
    users(null, "player");
    cardMessage = card({ isAuthor: true });
    await markCoatedCard(coat, "player");
    expect(cardMessage.updates).toEqual([{ "flags.ddbimporter.coated": true }]);
    cardMessage = card({ isAuthor: false });
    await markCoatedCard(coat, "player");
    expect(cardMessage.updates).toEqual([]);
  });

  it("leaves other enchantments and marked cards alone", async () => {
    users("gm", "gm");
    cardMessage = card({ coated: true });
    await markCoatedCard(coat, "gm");
    cardMessage = card();
    await markCoatedCard({ ...coat, flags: {} }, "gm");
    expect(cardMessage.updates).toEqual([]);
  });
});
