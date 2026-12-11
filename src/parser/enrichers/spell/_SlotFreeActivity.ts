import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, durationPatch } from "../data/ActivityShapes";

/**
 * A follow-up activity on a leveled spell that is used while the spell lasts without spending a
 * slot: no consumption, an instantaneous duration (so it starts no second concentration), and the
 * given activation. Leveled-spell activities still scale from the slot picked at use, spent or
 * not, so damage parts that read the slot level keep working.
 */
export function slotFreeActivity({
  name,
  type,
  activation,
  target = { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
  build = {},
  overrides = {},
}: {
  name: string;
  type: IDDBActivityType;
  activation: I5eActivityActivation;
  target?: I5eActivityTarget | null;
  build?: IDDBActivityBuild;
  overrides?: IDDBActivityData;
}): IDDBAdditionalActivity {
  return {
    init: { name, type },
    build: {
      generateConsumption: false,
      noSpellslot: true,
      generateDuration: true,
      durationOverride: durationPatch({ units: "inst", concentration: false }),
      generateActivation: true,
      activationOverride: activation,
      generateTarget: target !== null,
      ...(target !== null ? { targetOverride: target } : {}),
      ...build,
    },
    overrides: {
      noConsumeTargets: true,
      noSpellslot: true,
      ...overrides,
    },
  };
}

/** A self target and self range for a slot-free activity that affects only the caster. */
export const SELF_TARGET: I5eActivityTarget = { override: true, affects: { type: "self" }, template: {} };

export const SELF_RANGE: I5eActivityRange = { override: true, units: "self" };

/**
 * The slot-free save a creature repeats to end a spell's effect on itself, at the end of each of its
 * turns or when the spell says. It applies nothing: a success ends the effect by hand, or through
 * the midi OverTime the effect carries. It sorts last (10) unless `sort` is null, which keeps the
 * order the activities are listed in.
 */
export function repeatSave(ability: string, condition: string, name = "Repeat Save", sort: number | null = 10): IDDBAdditionalActivity {
  return slotFreeActivity({
    name,
    type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
    activation: activityActivation({ type: "special", value: 1, condition }),
    build: {
      noeffect: true,
      generateSave: true,
      saveOverride: activitySave({ ability: [ability], calculation: "spellcasting" }),
      generateDamage: false,
    },
    overrides: sort === null ? {} : { data: { sort } },
  });
}
