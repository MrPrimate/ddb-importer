/**
 * The monsters of the munch in progress, by name. A monster that summons another is often parsed
 * before the creature it calls has reached the compendium; a munched monster's compendium id is
 * built from its name and D&D Beyond id, so knowing the batch is enough to link it ahead of time.
 * Leaf module: the monster factory writes it and the summon linker reads it.
 */

interface IBatchMonster {
  id: number;
  name: string;
  isLegacy: boolean;
}

const batch = new Map<string, IBatchMonster[]>();
const batchById = new Map<number, IBatchMonster>();

/** D&D Beyond prints some names with a curly apostrophe ("Death’s Head") and the text with a straight one. */
export function monsterNameKey(name: string): string {
  return name.replace(/[’‘]/g, "'").toLowerCase();
}

export function setMonsterBatch(monsters: { id: number; name: string; isLegacy?: boolean }[]): void {
  batch.clear();
  batchById.clear();
  for (const monster of monsters) {
    batchById.set(Number(monster.id), { id: monster.id, name: monster.name, isLegacy: Boolean(monster.isLegacy) });
    const key = monsterNameKey(`${monster.name ?? ""}`);
    if (!key) continue;
    const entries = batch.get(key) ?? [];
    entries.push({ id: monster.id, name: monster.name, isLegacy: Boolean(monster.isLegacy) });
    batch.set(key, entries);
  }
}

/**
 * The batch's monster of this name, preferring the printing that matches the summoner's rules;
 * `ownRulesOnly` refuses the other printing instead of falling back to it.
 */
export function findInMonsterBatch(name: string, is2024: boolean, { ownRulesOnly = false } = {}): IBatchMonster | null {
  const entries = batch.get(monsterNameKey(name)) ?? [];
  const own = entries.find((entry) => entry.isLegacy !== is2024) ?? null;
  return own ?? (ownRulesOnly ? null : entries[0] ?? null);
}

/** The batch's monster with this D&D Beyond id, for a creature the text links to directly. */
export function findInMonsterBatchById(id: number): IBatchMonster | null {
  return batchById.get(Number(id)) ?? null;
}
