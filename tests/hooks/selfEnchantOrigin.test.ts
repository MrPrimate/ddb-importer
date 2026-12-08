import { selfEnchantRebases } from "../../src/hooks/init/selfEnchantOrigin";

const NEW = "Actor.b.Item.newItem";
const OLD = "Actor.a.Item.oldItem";

/** An importer item with a self enchant activity `ignite`, another item's enchant `infuse`, and the effects given. */
function item(effects: Record<string, any>[], { importer = true } = {}) {
  const activities = new Map<string, any>([
    ["ignite", { uuid: `${NEW}.Activity.ignite`, type: "enchant", enchant: { self: true } }],
    ["infuse", { uuid: `${NEW}.Activity.infuse`, type: "enchant", enchant: { self: false } }],
    ["attack", { uuid: `${NEW}.Activity.attack`, type: "attack" }],
  ]);
  return { uuid: NEW, flags: importer ? { ddbimporter: {} } : {}, system: { activities }, effects };
}

const applied = (id: string, origin: string | null, activity?: string) =>
  ({ id, type: "enchantment", transfer: true, origin, system: { origin: { activity: activity ?? origin } } });

describe("selfEnchantRebases", () => {
  it("points a moved self enchantment at the new item's activity", () => {
    expect(selfEnchantRebases(item([applied("ablaze", `${OLD}.Activity.ignite`)]))).toEqual([
      { _id: "ablaze", origin: `${NEW}.Activity.ignite`, previousOrigin: `${OLD}.Activity.ignite` },
    ]);
  });

  it("reads the system origin when the effect's own is empty", () => {
    expect(selfEnchantRebases(item([applied("ablaze", null, `${OLD}.Activity.ignite`)])).map((rebase) => rebase.origin))
      .toEqual([`${NEW}.Activity.ignite`]);
  });

  it("leaves an origin already on the item, another item's enchantment, a profile and other effects alone", () => {
    expect(selfEnchantRebases(item([
      applied("current", `${NEW}.Activity.ignite`),
      applied("infused", `${OLD}.Activity.infuse`),
      applied("foreign", "Actor.a.Item.other.Activity.unknown"),
      { id: "profile", type: "enchantment", transfer: false, origin: `${OLD}.Activity.ignite` },
      { id: "plain", type: "base", transfer: true, origin: `${OLD}.Activity.ignite` },
    ]))).toEqual([]);
  });

  it("leaves items the importer did not make alone", () => {
    expect(selfEnchantRebases(item([applied("ablaze", `${OLD}.Activity.ignite`)], { importer: false }))).toEqual([]);
  });
});
