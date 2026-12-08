/**
 * dnd5e gives a cast activity's fixed save DC (`spell.challenge`) to the cast spell's save and summon
 * activities only, so a check the spell asks for against the caster's spell save DC (disguise self's
 * Study check) uses the actor's own DC. As an importer item's cast caches its spell copy, the copy's
 * spellcasting-DC checks take the cast's fixed DC too. The copy stays cached, so a copy cached before
 * this keeps the actor's DC until it is deleted.
 */
export function fixCastCheckDC() {
  Hooks.on<"preCreateItem">("preCreateItem", (document) => {
    applyCastCheckDC(document);
  });
}

interface ICachedCheck {
  type?: string;
  check?: { dc?: { calculation?: string; formula?: string } };
}

/** The slice of a cached spell the hook reads and changes. */
interface ICachedSpell {
  parent?: { items?: { get(id: string): ICastSource | undefined } } | null;
  _source?: {
    flags?: { dnd5e?: { cachedFor?: string } };
    system?: { activities?: Record<string, ICachedCheck> };
  };
  updateSource(changes: Record<string, unknown>): unknown;
}

interface ICastSource {
  flags?: { ddbimporter?: unknown };
  system?: { activities?: { get(id: string): { spell?: { challenge?: { override?: boolean; save?: string | number | null } } } | undefined } };
}

/** Gives a cached spell's spellcasting-DC check activities its importer cast's fixed save DC. */
export function applyCastCheckDC(document: unknown): void {
  const spell = document as ICachedSpell;
  const cachedFor = spell._source?.flags?.dnd5e?.cachedFor;
  const match = cachedFor?.match(/^\.Item\.([^.]+)\.Activity\.([^.]+)$/);
  if (!match) return;
  const item = spell.parent?.items?.get(match[1]);
  if (!item?.flags?.ddbimporter) return;
  const challenge = item.system?.activities?.get(match[2])?.spell?.challenge;
  const dc = `${challenge?.save ?? ""}`.trim();
  if (!challenge?.override || dc === "") return;

  const changes: Record<string, unknown> = {};
  for (const [id, activity] of Object.entries(spell._source?.system?.activities ?? {})) {
    if (activity.type !== "check" || activity.check?.dc?.calculation !== "spellcasting") continue;
    changes[`system.activities.${id}.check.dc.calculation`] = "";
    changes[`system.activities.${id}.check.dc.formula`] = dc;
  }
  if (Object.keys(changes).length > 0) spell.updateSource(changes);
}
