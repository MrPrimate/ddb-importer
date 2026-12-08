/**
 * A cast activity's duration override reaches the cast spell's own `system.duration` (dnd5e's
 * `getSpellChanges`), but an effect the spell gives with a counted duration of its own keeps it: the
 * Masque Charm's 6-hour disguise self still gave a one-hour Disguised effect. As an importer item's
 * cast caches its spell copy, the copy's effects that last exactly as long as the spell take the cast's
 * duration instead. Effects with another duration (a shorter rider) are left alone. The copy stays
 * cached, so a copy cached before this keeps the spell's durations until it is deleted.
 */
export function fixCastDuration() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    applyCastDuration(document);
  });
}

interface ICachedEffect {
  _id?: string;
  duration?: { value?: number | null; units?: string | null };
}

/** The slice of a cached spell the hook reads and changes. */
interface ICachedSpell {
  parent?: { items?: { get(id: string): ICastSource | undefined } } | null;
  _source?: {
    flags?: { dnd5e?: { cachedFor?: string } };
    system?: { duration?: { value?: string | number | null; units?: string | null } };
    effects?: ICachedEffect[];
  };
  updateSource(changes: Record<string, unknown>): unknown;
}

interface ICastSource {
  flags?: { ddbimporter?: unknown };
  system?: { activities?: { get(id: string): { duration?: { override?: boolean; value?: string | number | null; units?: string | null } } | undefined } };
}

/** dnd5e's counted duration units, as Foundry 14 effect units and their length in seconds. */
const UNITS: Record<string, { effect: string; seconds: number }> = {
  turn: { effect: "turns", seconds: 6 },
  round: { effect: "rounds", seconds: 6 },
  minute: { effect: "minutes", seconds: 60 },
  hour: { effect: "hours", seconds: 3600 },
  day: { effect: "days", seconds: 86400 },
};

const EFFECT_SECONDS: Record<string, number> = {
  seconds: 1, turns: 6, rounds: 6, minutes: 60, hours: 3600, days: 86400,
};

/** A dnd5e duration's length in seconds, or null when it is not a plain count of a counted unit. */
function dnd5eSeconds(duration?: { value?: string | number | null; units?: string | null }): number | null {
  const unit = UNITS[duration?.units ?? ""];
  const value = Number(duration?.value);
  if (!unit || !Number.isInteger(value) || value <= 0 || `${duration?.value}`.trim() === "") return null;
  return value * unit.seconds;
}

/** Gives a cached spell's effects that last as long as the spell its importer cast's duration. */
export function applyCastDuration(document: unknown): void {
  const spell = document as ICachedSpell;
  const cachedFor = spell._source?.flags?.dnd5e?.cachedFor;
  const match = cachedFor?.match(/^\.Item\.([^.]+)\.Activity\.([^.]+)$/);
  if (!match) return;
  const item = spell.parent?.items?.get(match[1]);
  if (!item?.flags?.ddbimporter) return;
  const duration = item.system?.activities?.get(match[2])?.duration;
  if (!duration?.override) return;
  const castSeconds = dnd5eSeconds(duration);
  const spellSeconds = dnd5eSeconds(spell._source?.system?.duration);
  if (castSeconds === null || spellSeconds === null || castSeconds === spellSeconds) return;

  const value = Number(duration.value);
  const units = UNITS[duration.units ?? ""].effect;
  const effects = (spell._source?.effects ?? []).map((effect) => {
    const seconds = (effect.duration?.value ?? 0) * (EFFECT_SECONDS[effect.duration?.units ?? ""] ?? 0);
    return seconds === spellSeconds ? { ...effect, duration: { ...effect.duration, value, units } } : effect;
  });
  if (effects.some((effect, i) => effect !== spell._source?.effects?.[i])) spell.updateSource({ effects });
}
