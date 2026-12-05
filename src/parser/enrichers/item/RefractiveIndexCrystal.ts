import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName } from "./_ItemActivities";

/**
 * Refractive Index Crystal: its Light cantrip is cast a number of times equal to your Proficiency
 * Bonus per day, a printed limit the at-will cantrip default would drop. Colour Spray's once per day
 * is read from the description.
 */
export default class RefractiveIndexCrystal extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Light") continue;
      activity.uses = { spent: 0, max: "@prof", recovery: [{ period: "day", type: "recoverAll" }] };
      foundry.utils.setProperty(activity, "consumption.targets", [
        { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
  }

  // the cast's own uses are not DDB's, so a spent one is kept across re-imports
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
