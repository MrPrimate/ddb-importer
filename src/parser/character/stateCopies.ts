import utils from "../../lib/Utils";

/**
 * Items DDB ships as one copy per state or mode, which import as a single item (the GalvanizedClaw,
 * Hoopak and Nightbringer enrichers, the item/_TrickWeapon.ts weapons and Precipit's states). Each
 * list is in order of preference.
 * A character holding several states keeps one: the first attuned copy, or the first copy held
 * when none is attuned. The Transformed copy of a trick weapon comes last, as the Transformed state
 * is then assumed not to be active. Copies sharing the kept copy's name are separate items (two
 * plain Hoopaks), so only the other states are dropped. A nicknamed copy takes DDB's name back
 * (restoreStateCopyNames), so its `originalName` and identifier name the state; the document keeps the nickname, which
 * DDBItem reads from the character's custom values.
 */
const STATE_COPIES = [
  ["Galvanized Claw (Untransformed)", "Galvanized Claw", "Galvanized Claw (Transformed)"],
  ["Hoopak", "Hoopak (Ranged)"],
  ["Forcebreaker Hoopak", "Forcebreaker Hoopak (Ranged)"],
  ["Hoopak of Throne's Command", "Hoopak of Throne's Command (Ranged)"],
  ["Dream Executioner (Scythe)", "Dream Executioner", "Dream Executioner (Maul)"],
  ["Orphan's Cradle (Morningstar)", "Orphan's Cradle", "Orphan's Cradle (Transformed)"],
  ["Ravenous Gazer (Glaive)", "Ravenous Gazer", "Ravenous Gazer (Transformed)"],
  ["Revelations (Cleaver)", "Revelations", "Revelations (Whip)"],
  ["Shard of Moonlight (Longsword)", "Shard of Moonlight", "Shard of Moonlight (Greatsword)"],
  ["Unstable Crumbler (Cannon)", "Unstable Crumbler", "Unstable Crumbler (Maul)"],
  ["Dawn and Dusk (Mace)", "Dawn and Dusk", "Dawn and Dusk (Sickle)"],
  // the Blunderbuss copy is in both states, so it reads as Untransformed
  ["Meat Hookshot (Sickle)", "Meat Hookshot", "Meat Hookshot (Blunderbuss)", "Meat Hookshot (Battleaxe)"],
  // the base item is in no state, so a state copy is kept over it only when attuned
  ["Precipit, the Formless", "Precipit, the Formless (Gas)", "Precipit, the Formless (Liquid)", "Precipit, the Formless (Solid)"],
  // the Nightbringer enricher builds the evil-only properties into both records
  ["Nightbringer", "Nightbringer (Evil Alignment)"],
  // the TordalfrsRebuttal enricher builds every level into each record, gated by character level
  [
    "Tordalfr's Rebuttal", "Tordalfr's Rebuttal (Lv. 1)", "Tordalfr's Rebuttal (Lv. 5)",
    "Tordalfr's Rebuttal (Lv. 9)", "Tordalfr's Rebuttal (Lv. 13)", "Tordalfr's Rebuttal (Lv. 17)",
  ],
];

/** DDB's own name for an inventory item, which a nickname override keeps in `definition.ddbName`. */
function ddbName(item: Pick<IDDBInventoryItem, "definition">): string {
  return utils.nameString(item.definition.ddbName ?? item.definition.name);
}

/**
 * The copies of each state family the character holds more than once, by DDB inventory id and DDB's
 * own name. The import keeps one, so the equipment sync treats the other states as on the actor too.
 */
export function stateCopyGroups(inventory: Pick<IDDBInventoryItem, "id" | "definition">[]): { id: number; name: string }[][] {
  return STATE_COPIES
    .map((copies) => inventory
      .filter((item) => copies.includes(ddbName(item)))
      .map((item) => ({ id: item.id, name: ddbName(item) })))
    .filter((held) => held.length > 1);
}

/**
 * DDB inventory ids of the state copies a character import should not keep. Copies are matched by
 * DDB's own name, which `definition.name` holds once restoreStateCopyNames has run.
 */
export function droppedStateCopyIds(inventory: Pick<IDDBInventoryItem, "id" | "isAttuned" | "definition">[]): Set<number> {
  const dropped = new Set<number>();
  for (const copies of STATE_COPIES) {
    const held = copies.flatMap((name) => inventory.filter((i) => ddbName(i) === name));
    if (held.length < 2) continue;
    const keep = held.find((i) => i.isAttuned) ?? held[0];
    const keptName = ddbName(keep);
    for (const item of held) {
      if (ddbName(item) !== keptName) dropped.add(item.id);
    }
  }
  return dropped;
}

/** Puts DDB's own name back on nicknamed state copies, so each still reaches its family's enricher. */
export function restoreStateCopyNames(inventory: Pick<IDDBInventoryItem, "definition">[]): void {
  const names = new Set(STATE_COPIES.flat());
  for (const item of inventory) {
    const ownName = item.definition.ddbName;
    if (ownName && names.has(utils.nameString(ownName))) item.definition.name = ownName;
  }
}
