// @vitest-environment jsdom
/**
 * A character holding both of DDB's copies of a state or mode item keeps one: the secondary copy
 * only when it is attuned and the preferred one is not. The Galvanized Claw prefers its
 * Untransformed copy (the Transformed state is then assumed not to be active), the Hoopaks their
 * melee copy over "(Ranged)".
 */
// the lib barrel first, so the parser modules inventory.ts pulls in resolve in their usual order
import "../../../src/lib/_module";
import { removeLinkedItemSpells } from "../../../src/parser/character/inventory";
import { droppedStateCopyIds, restoreStateCopyNames, stateCopyGroups } from "../../../src/parser/character/stateCopies";

const item = (id: number, name: string, isAttuned = false) => ({ id, isAttuned, definition: { name } }) as any;
const TRANSFORMED = "Galvanized Claw (Transformed)";
const UNTRANSFORMED = "Galvanized Claw (Untransformed)";

describe("restoreStateCopyNames", () => {
  it("gives a nicknamed state copy DDB's name back and leaves other nicknames alone", () => {
    const claw = { id: 1, isAttuned: true, definition: { name: "Old Rusty", ddbName: UNTRANSFORMED } } as any;
    const hoopak = { id: 2, isAttuned: false, definition: { name: "Pointy", ddbName: "Hoopak (Ranged)" } } as any;
    const curly = { id: 3, isAttuned: false, definition: { name: "Cradle", ddbName: "Orphan’s Cradle (Morningstar)" } } as any;
    const sword = { id: 4, isAttuned: false, definition: { name: "Kingslayer", ddbName: "Longsword" } } as any;
    const plain = item(5, TRANSFORMED);
    restoreStateCopyNames([claw, hoopak, curly, sword, plain]);
    expect([claw, hoopak, curly, sword, plain].map((i) => i.definition.name))
      .toEqual([UNTRANSFORMED, "Hoopak (Ranged)", "Orphan’s Cradle (Morningstar)", "Kingslayer", TRANSFORMED]);
  });

  it("keeps a renamed pair's kept copy under DDB's name, which the enricher lookup reads", () => {
    const renamed = { id: 1, isAttuned: true, definition: { name: "Cradle", ddbName: "Orphan's Cradle (Morningstar)" } } as any;
    const inventory = [renamed, item(2, "Orphan's Cradle (Transformed)")];
    restoreStateCopyNames(inventory);
    expect([...droppedStateCopyIds(inventory)]).toEqual([2]);
    expect(renamed.definition.name).toBe("Orphan's Cradle (Morningstar)");
  });
});

describe("stateCopyGroups", () => {
  it("groups the copies of each state family held more than once, by DDB's own name", () => {
    const renamed = { id: 3, isAttuned: false, definition: { name: "Old Rusty", ddbName: TRANSFORMED } } as any;
    const inventory = [item(1, UNTRANSFORMED), item(2, "Hoopak"), renamed, item(4, "Longsword"), item(5, "Hoopak")];
    expect(stateCopyGroups(inventory)).toEqual([
      [{ id: 1, name: UNTRANSFORMED }, { id: 3, name: TRANSFORMED }],
      [{ id: 2, name: "Hoopak" }, { id: 5, name: "Hoopak" }],
    ]);
    expect(stateCopyGroups([item(1, UNTRANSFORMED), item(2, "Hoopak")])).toEqual([]);
  });
});

describe("droppedStateCopyIds", () => {
  it("keeps a lone copy whatever its attunement", () => {
    expect([...droppedStateCopyIds([item(1, TRANSFORMED)])]).toEqual([]);
    expect([...droppedStateCopyIds([item(2, UNTRANSFORMED, true), item(3, "Longsword")])]).toEqual([]);
  });

  it("drops the copy that is not attuned", () => {
    expect([...droppedStateCopyIds([item(1, TRANSFORMED, true), item(2, UNTRANSFORMED)])]).toEqual([2]);
    expect([...droppedStateCopyIds([item(1, TRANSFORMED), item(2, UNTRANSFORMED, true)])]).toEqual([1]);
  });

  it("matches a renamed copy by DDB's own name", () => {
    const renamed = { id: 2, isAttuned: false, definition: { name: "Old Rusty", ddbName: TRANSFORMED } } as any;
    expect([...droppedStateCopyIds([item(1, UNTRANSFORMED, true), renamed])]).toEqual([2]);
    const renamedKept = { id: 3, isAttuned: true, definition: { name: "Old Rusty", ddbName: TRANSFORMED } } as any;
    expect([...droppedStateCopyIds([item(1, UNTRANSFORMED), renamedKept])]).toEqual([1]);
  });

  it("drops the Transformed copy when neither or both are attuned", () => {
    expect([...droppedStateCopyIds([item(1, TRANSFORMED), item(2, UNTRANSFORMED)])]).toEqual([1]);
    expect([...droppedStateCopyIds([item(1, TRANSFORMED, true), item(2, UNTRANSFORMED, true)])]).toEqual([1]);
  });

  it("keeps one of a trick weapon's three copies: the first attuned, else the Untransformed one", () => {
    const base = item(1, "Shard of Moonlight");
    const longsword = item(2, "Shard of Moonlight (Longsword)");
    const greatsword = item(3, "Shard of Moonlight (Greatsword)", true);
    expect([...droppedStateCopyIds([base, longsword, greatsword])].sort()).toEqual([1, 2]);
    expect([...droppedStateCopyIds([base, item(2, "Shard of Moonlight (Longsword)")])]).toEqual([1]);
    // DDB's curly apostrophes match the straight ones in the table
    // with neither attuned the base copy wins over the Transformed one
    expect([...droppedStateCopyIds([item(4, "Orphan’s Cradle"), item(5, "Orphan’s Cradle (Transformed)")])]).toEqual([5]);
  });

  it("keeps one Meat Hookshot, preferring the Sickle and Blunderbuss over the Battleaxe", () => {
    const held = [item(1, "Meat Hookshot (Battleaxe)"), item(2, "Meat Hookshot (Blunderbuss)"), item(3, "Meat Hookshot (Sickle)")];
    expect([...droppedStateCopyIds(held)].sort()).toEqual([1, 2]);
    expect([...droppedStateCopyIds([item(1, "Meat Hookshot (Battleaxe)"), item(2, "Meat Hookshot (Blunderbuss)")])]).toEqual([1]);
  });

  it("keeps Precipit's attuned state copy, else the base staff", () => {
    expect([...droppedStateCopyIds([item(1, "Precipit, the Formless"), item(2, "Precipit, the Formless (Solid)", true)])]).toEqual([1]);
    expect([...droppedStateCopyIds([item(1, "Precipit, the Formless (Gas)"), item(2, "Precipit, the Formless")])]).toEqual([1]);
  });

  it("keeps one Nightbringer, the attuned record or else the plain mace", () => {
    expect([...droppedStateCopyIds([item(1, "Nightbringer"), item(2, "Nightbringer (Evil Alignment)")])]).toEqual([2]);
    expect([...droppedStateCopyIds([item(1, "Nightbringer"), item(2, "Nightbringer (Evil Alignment)", true)])]).toEqual([1]);
  });

  it("keeps one Tordalfr's Rebuttal of all the level records, the attuned one first", () => {
    // DDB writes the name with a curly apostrophe
    expect([...droppedStateCopyIds([item(1, "Tordalfr’s Rebuttal (Lv. 9)"), item(2, "Tordalfr’s Rebuttal (Lv. 13)")])]).toEqual([2]);
    expect([...droppedStateCopyIds([item(1, "Tordalfr’s Rebuttal"), item(2, "Tordalfr’s Rebuttal (Lv. 17)", true), item(3, "Tordalfr’s Rebuttal (Lv. 5)")])]).toEqual([1, 3]);
  });

  it("keeps a Hoopak's melee copy over its (Ranged) one", () => {
    expect([...droppedStateCopyIds([item(1, "Hoopak"), item(2, "Hoopak (Ranged)")])]).toEqual([2]);
    expect([...droppedStateCopyIds([item(1, "Forcebreaker Hoopak"), item(2, "Forcebreaker Hoopak (Ranged)", true)])]).toEqual([1]);
    expect([...droppedStateCopyIds([item(2, "Hoopak (Ranged)")])]).toEqual([]);
  });

  it("keeps every copy of one name, as they are separate items", () => {
    expect([...droppedStateCopyIds([item(1, "Hoopak"), item(2, "Hoopak")])]).toEqual([]);
    expect([...droppedStateCopyIds([item(1, "Hoopak"), item(2, "Hoopak (Ranged)"), item(3, "Hoopak")])]).toEqual([2]);
  });
});

describe("removeLinkedItemSpells", () => {
  const spell = (name: string, removeSpell?: boolean) => ({
    name,
    flags: { ddbimporter: { removeSpell, dndbeyond: { lookup: "item", lookupId: 1 } } },
  }) as any;

  it("drops the item spells an item linked as casts and keeps the unlinked ones", () => {
    const kept = removeLinkedItemSpells([spell("Fireball", true), spell("Fly", false), spell("Light")]);
    expect(kept.map((entry) => entry.name)).toEqual(["Fly", "Light"]);
  });
});
