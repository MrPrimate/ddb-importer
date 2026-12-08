import { importerCastFor, onCastSpellRefresh } from "./_castCachedSpell";

/**
 * A cast activity's duration override reaches the cast spell's own `system.duration` (dnd5e's
 * `getSpellChanges`), but an effect the spell gives with a counted duration of its own keeps it: the
 * Masque Charm's 6-hour disguise self still gave a one-hour Disguised effect. As an importer item's
 * cast caches its spell copy, the copy's effects that last exactly as long as the spell take the cast's
 * duration instead, and follow the cast when it later changes. Effects with another duration (a shorter
 * rider) are left alone. A changed effect keeps its own duration (`flags.ddbimporter.castDuration`) to
 * put back when the cast no longer overrides it.
 */
export function fixCastDuration() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    applyCastDuration(document);
  });
  onCastSpellRefresh((spell) => {
    const updates = castDurationUpdates(spell);
    if (updates.length > 0) spell.updateEmbeddedDocuments("ActiveEffect", updates);
  });
}

type TCachedSpell = Parameters<typeof importerCastFor>[0];

interface IEffectDuration {
  value?: number | null;
  units?: string | null;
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

/** An effect duration's length in seconds. */
function effectSeconds(duration?: IEffectDuration | null): number {
  return (duration?.value ?? 0) * (EFFECT_SECONDS[duration?.units ?? ""] ?? 0);
}

/**
 * The effect updates that give a cached spell's effects lasting as long as the spell its importer cast's
 * duration, or put back an effect's own duration when the cast no longer overrides it.
 */
export function castDurationUpdates(document: unknown): Record<string, unknown>[] {
  const spell = document as TCachedSpell;
  const cast = importerCastFor(spell);
  if (!cast) return [];
  const duration = cast.duration;
  const castSeconds = duration?.override ? dnd5eSeconds(duration) : null;
  const spellSeconds = dnd5eSeconds(spell._source?.system?.duration);
  const target = castSeconds !== null && spellSeconds !== null && castSeconds !== spellSeconds
    ? { value: Number(duration.value), units: UNITS[duration.units].effect }
    : null;

  const updates: Record<string, unknown>[] = [];
  for (const effect of spell._source?.effects ?? []) {
    if (!effect._id) continue;
    const own = effect.flags?.ddbimporter?.castDuration as IEffectDuration | null | undefined;
    const current = effect.duration as IEffectDuration | undefined;
    if (target && effectSeconds(own ?? current) === spellSeconds) {
      if (current?.value === target.value && current?.units === target.units) continue;
      updates.push({
        _id: effect._id,
        duration: { ...current, ...target },
        "flags.ddbimporter.castDuration": own ?? { value: current?.value ?? null, units: current?.units ?? null },
      });
    } else if (own) {
      updates.push({
        _id: effect._id,
        duration: { ...current, value: own.value ?? null, units: own.units ?? null },
        "flags.ddbimporter.castDuration": null,
      });
    }
  }
  return updates;
}

/** Gives a cached spell being created its importer cast's duration on effects that last as long as the spell. */
export function applyCastDuration(document: unknown): void {
  const updates = castDurationUpdates(document);
  if (updates.length === 0) return;
  const spell = document as TCachedSpell & { updateSource(changes: Record<string, unknown>): unknown };
  const effects = (spell._source?.effects ?? []).map((effect) => {
    const update = updates.find((entry) => entry._id === effect._id);
    if (!update) return effect;
    const castDuration = update["flags.ddbimporter.castDuration"];
    const flags = effect.flags ?? {};
    return { ...effect, duration: update.duration, flags: { ...flags, ddbimporter: { ...flags.ddbimporter, castDuration } } };
  });
  spell.updateSource({ effects });
}
