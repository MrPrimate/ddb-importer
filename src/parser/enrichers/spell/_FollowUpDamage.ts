import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activitySave, specialActivation } from "../data/ActivityShapes";

/**
 * A slot-free follow-up activity for a spell whose DDB damage list holds both the initial damage and
 * damage dealt later (a curse rider, a start-of-turn tick, a lingering area). It rolls the DDB
 * damage parts at `parts`, so the parsed upcast scaling stays with them. With `save` it is a saving
 * throw against the spell's DC; `onSave` defaults to half.
 */
export function followUpDamage({ name, parts, condition, save = null, onSave = "half", template = null }: {
  name: string;
  parts: number[];
  condition: string;
  save?: string | null;
  onSave?: string;
  template?: { type: TTemplate; size: string } | null;
}): IDDBAdditionalActivity {
  const targetOverride: I5eActivityTarget = template
    ? {
      override: true,
      affects: { type: "creature" },
      template: { contiguous: false, type: template.type, size: template.size, units: "ft" },
    }
    : { override: true, affects: { count: "1", type: "creature" } };
  return slotFreeActivity({
    name,
    type: save ? DDBEnricherData.ACTIVITY_TYPES.SAVE : DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
    activation: specialActivation(condition),
    target: targetOverride,
    build: {
      generateDamage: true,
      generateSave: save !== null,
      partialDamageParts: parts,
      ...(save
        ? { onSave, saveOverride: activitySave({ ability: [save], calculation: "spellcasting" }) }
        : {}),
    },
    overrides: {
      noeffect: true,
      noTemplate: template === null,
    },
  });
}
