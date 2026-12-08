import { importerCastFor, onCastSpellRefresh } from "./_castCachedSpell";

/**
 * dnd5e gives a cast activity's fixed save DC (`spell.challenge`) to the cast spell's save and summon
 * activities only, so a check the spell asks for against the caster's spell save DC (disguise self's
 * Study check) uses the actor's own DC. As an importer item's cast caches its spell copy, the copy's
 * spellcasting-DC checks take the cast's fixed DC too, and follow the cast when it later changes: a new
 * DC, or the actor's DC again when the fixed DC is cleared. The checks changed are listed on the copy
 * (`flags.ddbimporter.castCheckDC`) with their own formulas, to put back.
 */
export function fixCastCheckDC() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    applyCastCheckDC(document);
  });
  onCastSpellRefresh((spell) => {
    const changes = castCheckDCChanges(spell);
    if (changes) spell.update(changes);
  });
}

type TCachedSpell = Parameters<typeof importerCastFor>[0];

interface ICastCheckMark {
  id: string;
  formula: string;
}

/**
 * The changes that give a cached spell's spellcasting-DC checks its importer cast's fixed save DC, or
 * put back the checks given an earlier DC when the cast has none now. Null when nothing changes.
 */
export function castCheckDCChanges(document: unknown): Record<string, unknown> | null {
  const spell = document as TCachedSpell;
  const cast = importerCastFor(spell);
  if (!cast) return null;
  const challenge = cast.spell?.challenge;
  const dc = challenge?.override ? `${challenge.save ?? ""}`.trim() : "";
  const marks = (spell._source?.flags?.ddbimporter?.castCheckDC ?? []) as ICastCheckMark[];

  const changes: Record<string, unknown> = {};
  const kept: ICastCheckMark[] = [];
  for (const [id, activity] of Object.entries(spell._source?.system?.activities ?? {}) as [string, Record<string, any>][]) {
    if (activity.type !== "check") continue;
    const mark = marks.find((entry) => entry.id === id);
    const current = activity.check?.dc ?? {};
    if (!mark && current.calculation !== "spellcasting") continue;
    if (dc !== "") {
      kept.push(mark ?? { id, formula: `${current.formula ?? ""}` });
      if (current.calculation === "" && `${current.formula ?? ""}` === dc) continue;
      changes[`system.activities.${id}.check.dc.calculation`] = "";
      changes[`system.activities.${id}.check.dc.formula`] = dc;
    } else if (mark) {
      changes[`system.activities.${id}.check.dc.calculation`] = "spellcasting";
      changes[`system.activities.${id}.check.dc.formula`] = mark.formula;
    }
  }
  if (kept.length !== marks.length || kept.some((mark, i) => mark.id !== marks[i]?.id)) {
    changes["flags.ddbimporter.castCheckDC"] = kept;
  }
  return Object.keys(changes).length > 0 ? changes : null;
}

/** Gives a cached spell being created its importer cast's fixed save DC on spellcasting-DC checks. */
export function applyCastCheckDC(document: unknown): void {
  const changes = castCheckDCChanges(document);
  if (changes) (document as { updateSource(changes: Record<string, unknown>): unknown }).updateSource(changes);
}
