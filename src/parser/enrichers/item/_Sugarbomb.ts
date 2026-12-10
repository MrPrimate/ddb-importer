import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/** The name of the shared Upset Stomach save and its Poisoned effect. */
export const UPSET_STOMACH = "Upset Stomach";

/**
 * The sugarbombs' Upset Stomach: eating one while under another sugarbomb with this property ends the
 * first and forces a DC 13 Constitution save, Poisoned for 1 minute on a failure.
 */
export function upsetStomachSave(): IDDBAdditionalActivity {
  return itemProperty(UPSET_STOMACH, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
    condition: "You eat a sugarbomb while under the effects of another one with this property: the first one's effects end and are replaced by the new one's. Apply Poisoned only on a failure",
    save: { ability: ["con"], formula: "13" },
    selfTarget: true,
    data: { duration: instantDuration() },
  });
}

/** The Poisoned effect of a failed Upset Stomach save. */
export function upsetStomachEffect(item: string): IDDBEffectHint {
  return {
    name: `${item}: Poisoned`,
    activityMatch: UPSET_STOMACH,
    statuses: ["Poisoned"],
    options: { transfer: false, durationSeconds: 60, description: "Poisoned for 1 minute by the rapid change of sugarbombs." },
  };
}
