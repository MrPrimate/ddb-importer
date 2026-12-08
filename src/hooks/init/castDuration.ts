import { importerCastFor, onCastSpellRefresh } from "./_castCachedSpell";

/**
 * A cast activity's duration override reaches the cast spell's own `system.duration` (dnd5e's
 * `getSpellChanges`), but an effect the spell gives with a counted duration of its own keeps it: the
 * Masque Charm's 6-hour disguise self still gave a one-hour Disguised effect. As an importer item's
 * cast caches its spell copy, the copy's effects that last exactly as long as the spell take the cast's
 * duration instead, and follow the cast when it later changes. Effects with another duration (a shorter
 * rider, or a turn where the spell lasts a round, as Foundry counts the two apart) are left alone. A
 * changed effect keeps its own duration and the one given (`flags.ddbimporter.castDuration`) to put
 * back when the cast no longer overrides it; an effect whose duration was edited on the copy since is
 * marked edited and left as it is from then on.
 */
export function fixCastDuration() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    applyCastDuration(document);
  });
  onCastSpellRefresh((spell) => {
    const updates = castDurationUpdates(spell);
    return updates.length > 0 ? spell.updateEmbeddedDocuments("ActiveEffect", updates) : null;
  });
}

type TCachedSpell = Parameters<typeof importerCastFor>[0];

interface IEffectDuration {
  value?: number | null;
  units?: string | null;
}

interface ICastDurationFlag extends IEffectDuration {
  /** the duration the hook gave the effect */
  applied?: IEffectDuration;
  /** the duration was edited on the copy, so the hook leaves the effect alone */
  edited?: boolean;
}

/** dnd5e's counted duration units: Foundry 14's effect unit for each, and its length when it is clock time. */
const UNITS: Record<string, { effect: string; seconds?: number }> = {
  turn: { effect: "turns" },
  round: { effect: "rounds" },
  minute: { effect: "minutes", seconds: 60 },
  hour: { effect: "hours", seconds: 3600 },
  day: { effect: "days", seconds: 86400 },
  month: { effect: "months" },
  year: { effect: "years" },
};

/** Foundry 14 effect units of clock time with a fixed length in seconds. */
const EFFECT_SECONDS: Record<string, number> = { seconds: 1, minutes: 60, hours: 3600, days: 86400 };

/** A dnd5e duration as an effect duration, or null when it is not a plain count of a counted unit. */
function asEffectDuration(duration?: { value?: string | number | null; units?: string | null }): { value: number; units: string } | null {
  const unit = UNITS[duration?.units ?? ""];
  const value = Number(duration?.value);
  if (!unit || !Number.isInteger(value) || value <= 0 || `${duration?.value}`.trim() === "") return null;
  return { value, units: unit.effect };
}

/**
 * Whether two effect durations are the same length: clock time by its seconds (an hour is 3600
 * seconds), and turns, rounds, months and years only as the same count of the same unit.
 */
function sameLength(a?: IEffectDuration | null, b?: IEffectDuration | null): boolean {
  const aSeconds = EFFECT_SECONDS[a?.units ?? ""];
  const bSeconds = EFFECT_SECONDS[b?.units ?? ""];
  if (aSeconds && bSeconds) return (a?.value ?? 0) * aSeconds === (b?.value ?? 0) * bSeconds && (a?.value ?? 0) > 0;
  return !!a?.units && a.units === b?.units && (a.value ?? 0) > 0 && a.value === b?.value;
}

/**
 * The effect updates that give a cached spell's effects lasting as long as the spell its importer cast's
 * duration, or put back an effect's own duration when the cast no longer overrides it.
 */
export function castDurationUpdates(document: unknown): Record<string, unknown>[] {
  const spell = document as TCachedSpell;
  const cast = importerCastFor(spell);
  if (!cast) return [];
  const spellLength = asEffectDuration(spell._source?.system?.duration);
  const castLength = cast.duration?.override ? asEffectDuration(cast.duration) : null;
  const target = spellLength && castLength && !sameLength(castLength, spellLength) ? castLength : null;

  const updates: Record<string, unknown>[] = [];
  for (const effect of spell._source?.effects ?? []) {
    if (!effect._id) continue;
    const current = effect.duration as IEffectDuration | undefined;
    const flag = effect.flags?.ddbimporter?.castDuration as ICastDurationFlag | null | undefined;
    if (flag?.edited) continue;
    // an effect no longer holding the duration the hook gave, as written (360 minutes is not 6 hours), was
    // edited on the copy, and stays so even when the edit puts its own duration back
    if (flag?.applied && (current?.value !== flag.applied.value || current?.units !== flag.applied.units)) {
      updates.push({ _id: effect._id, "flags.ddbimporter.castDuration": { edited: true } });
      continue;
    }
    const own: IEffectDuration = flag ? { value: flag.value ?? null, units: flag.units ?? null } : { ...current };
    if (target && sameLength(own, spellLength)) {
      if (flag?.applied && current?.value === target.value && current?.units === target.units) continue;
      updates.push({
        _id: effect._id,
        duration: { ...current, ...target },
        "flags.ddbimporter.castDuration": { value: own.value ?? null, units: own.units ?? null, applied: target },
      });
    } else if (flag) {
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
    return {
      ...effect,
      duration: update.duration ?? effect.duration,
      flags: { ...flags, ddbimporter: { ...flags.ddbimporter, castDuration } },
    };
  });
  spell.updateSource({ effects });
}
