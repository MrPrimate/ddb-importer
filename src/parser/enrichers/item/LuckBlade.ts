import DDBEnricherData from "../data/DDBEnricherData";
import { itemCastSpellName, itemFeature, itemUses } from "./_ItemActivities";

/**
 * Luck Blades (every weapon record, 2014 and 2024, and the generic parent): wish spends one of the
 * sword's charges as well as its own once-per-dawn use, and the sword loses the property with no
 * charges left. The charges are rolled when the DM hands the sword out (1d4 - 1 in 2014, 1d3 in
 * 2024), never regained, so the pool is set at the roll's maximum, 3, for the DM to lower.
 * Luck is a free reroll once per dawn (2014: an attack roll, ability check or saving throw; 2024: a
 * failed D20 Test), its own use. On the generic parent record it replaces the parser's bare utility.
 */
export default class LuckBlade extends DDBEnricherData {

  /** The generic parent record, which has no weapon form and so no attack. */
  get isParent(): boolean {
    return (/^Luck Blade(?:\s*\(Legacy\))?$/).test(this.ddbParser?.originalName ?? this.name);
  }

  override get stopDefaultActivity(): boolean {
    return this.isParent;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = this.is2014
      ? "No action required, while the sword is on your person: reroll one attack roll, ability check or saving throw you dislike; you must use the second roll"
      : "No action required, while the weapon is on your person and you don't have the Incapacitated condition: reroll one failed D20 Test; you must use the second roll";
    return [itemFeature("Luck", { condition, period: "dawn" })];
  }

  override get override(): IDDBOverrideData {
    // Luck's own dawn use keeps its spent count across a re-import
    return { ...itemUses(this, "3", []), retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values((this.data.system as { activities?: Record<string, I5eActivity> }).activities ?? {})) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== "Wish") continue;
      const targets = (activity.consumption?.targets ?? []).filter((target) => target.type !== "itemUses");
      foundry.utils.setProperty(activity, "consumption.targets", [
        ...targets,
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
      ]);
    }
  }

}
